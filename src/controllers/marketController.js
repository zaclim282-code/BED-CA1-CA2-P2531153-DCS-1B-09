import { db } from "../db/connection.js";
import { users, crops, playerInventory } from "../db/schema.js";
import { and, eq, gte, sql, asc, desc, lte } from "drizzle-orm";

// Get
export async function getShop(req, res) {
  try {
    const { maxCost} = req.query;

    if (maxCost !== undefined) {
      const limit = Number(maxCost);

      if (
        typeof maxCost !== "string" ||
        maxCost.trim() === "" ||
        !Number.isSafeInteger(limit) ||
        limit < 0
      ) {
        return res.status(400).json({
          error: "maxCost must be a nonnegative whole number",
        });
      }
    }

const { sort = 'asc' } = req.query;
const page = Number(req.query.page ?? '1');
const limit = 5;

if (sort !== 'asc' && sort !== 'desc') {
    return res.status(400).json({ error: 'sort must be asc or desc' });
}

if (!Number.isSafeInteger(page) || page < 1) {
    return res.status(400).json({ error: 'page must be a positive whole number' });
}

    // const rows = await db.select() and handles the filtering, sorting, and pagination.
    
    await db.transaction(async (tx) => {
      const now = Date.now();

      const dueCrops = await tx
        .select()
        .from(crops)
        .where(lte(crops.nextRestockAt, now));

      // Loop through dueCrops and save each restock result here.
      for (const crop of dueCrops) {
        const restock = getRestockUpdate(crop, now);

        if (restock) {
          await tx
            .update(crops)
            .set(restock)
            .where(eq(crops.cropId, crop.cropId));
        }
      }
    });
    const rows = await db
      .select()
      .from(crops)
      .where(
        maxCost === undefined
          ? undefined
          : lte(crops.seedCost, Number(maxCost)),
      )
      .orderBy(
        sort === "desc" ? desc(crops.seedCost) : asc(crops.seedCost),
        asc(crops.cropId),
      )
      .limit(limit)
      .offset((page - 1) * limit);
      return res.status(200).json(rows);

  } catch (error) {
    console.error({ error: "Error retrieving shop:" });
    return res.status(500).json({
      error: "Internal server error",
    });
  }
}

//POST /:userId/buy
export async function buySeeds(req, res) {
  try {
    const userId = req.params.userId;
    const { cropId, quantity } = req.body ?? {};
    if (!userId || typeof userId !== "string") {
      return res.status(400).json({ error: "Invalid Username" });
    }
    
    const [user] = await db
      .select({
        userId: users.userid,
        coins: users.coins,
      })
      .from(users)
      .where(eq(users.userid, userId));

    if (!user) {
      return res.status(404).json({
        error: "Player not found",
      });
    }
    const [crop] = await db
      .select({ seedCost: crops.seedCost })
      .from(crops)
      .where(eq(crops.cropId, cropId.trim()));

    if (!crop) {
      return res.status(404).json({
        error: "Crop not found",
      });
    }

    const totalCost = crop.seedCost * quantity;
    if (totalCost > user.coins) {
      return res.status(409).json({ error: "Not enough coins" });
    }

    const result = await db.transaction(async (tx) => {
      //Check stock at the start of the transaction
      const [stock] = await tx
        .select({
          seedStock: crops.seedStock,
          maxSeedStock: crops.maxSeedStock,
          nextRestockAt: crops.nextRestockAt,
          restockMinutes: crops.restockMinutes,
          restockChancePercent: crops.restockChancePercent,
          restockAmount: crops.restockAmount,
        })
        .from(crops)
        .where(eq(crops.cropId, cropId.trim()));

      if (!stock) {
        return { status: 404, body: { error: "Crop not found" } };
      }

      const restock = getRestockUpdate(stock, Date.now());

      if (restock) {
        await tx
          .update(crops)
          .set(restock)
          .where(eq(crops.cropId, cropId.trim()));

        //Line 127 update your local stock object, so both both quantity check uses the new count
        stock.seedStock = restock.seedStock;
      }

      if (stock.seedStock < quantity) {
        return {
          status: 409,
          body: {
            error: "Not enough seeds in stock",
            available: stock.seedStock,
          },
        };
      }

      const [updatedUser] = await tx
        .update(users)
        .set({ coins: sql`${users.coins} - ${totalCost}` })
        .where(and(eq(users.userid, userId), gte(users.coins, totalCost)))
        .returning({ coins: users.coins });

      if (!updatedUser) {
        return { status: 409, body: { error: "Not enough coins" } };
      }

      //Deduct stock after the coin update succeeds
      const [updatedStock] = await tx
        .update(crops)
        .set({ seedStock: sql`${crops.seedStock} - ${quantity}` })
        .where(
          and(eq(crops.cropId, cropId.trim()), gte(crops.seedStock, quantity)),
        )
        .returning({ seedStock: crops.seedStock });

      if (!updatedStock) {
        throw new Error("Shop stock update failed");
      }

      // Add the seeds here before testing the purchase.
      const [inventory] = await tx
        .insert(playerInventory)
        .values({ userId, cropId: cropId.trim(), seedQuantity: quantity })
        .onConflictDoUpdate({
          target: [playerInventory.userId, playerInventory.cropId],
          set: {
            seedQuantity: sql`${playerInventory.seedQuantity} + ${quantity}`,
          },
        })
        .returning();
      return { status: 200, body: inventory };
    });

    return res.status(result.status).json(result.body);
  } catch (error) {
    console.error("Error buying seeds:", error);
    return res.status(500).json({
      error: "Internal server error",
    });
  }
}

//POST '/:userId/sell
export async function sellMangoes(req, res) {
  try {
    const userId = req.params.userId;
    const { cropId, quantity } = req.body ?? {};
    if (!userId || typeof userId !== "string") {
      return res.status(400).json({ error: "Invalid Username" });
    }
    
    const [user] = await db
      .select({
        userId: users.userid,
        coins: users.coins,
      })
      .from(users)
      .where(eq(users.userid, userId));

    if (!user) {
      return res.status(404).json({
        error: "Player not found",
      });
    }
    const [crop] = await db
      .select({ sellPrice: crops.sellPrice })
      .from(crops)
      .where(eq(crops.cropId, cropId.trim()));

    if (!crop) {
      return res.status(404).json({
        error: "Crop not found",
      });
    }
    const totalEarned = crop.sellPrice * quantity;
    const result = await db.transaction(async (tx) => {
      // Add the seeds here before testing the purchase.
      const [inventory] = await tx
        .update(playerInventory)
        .set({
          mangoQuantity: sql`${playerInventory.mangoQuantity} - ${quantity}`,
        })

        .where(
          and(
            eq(playerInventory.userId, userId),
            eq(playerInventory.cropId, cropId.trim()),
            gte(playerInventory.mangoQuantity, quantity),
          ),
        )

        .returning();
      if (!inventory) {
        return { status: 409, body: { error: "Not enough mangoes" } };
      }
      const [updatedUser] = await tx
        .update(users)
        .set({ coins: sql`${users.coins} + ${totalEarned}` })
        .where(and(eq(users.userid, userId)))
        .returning({ coins: users.coins });

      if (!updatedUser) {
        return { status: 409, body: { error: "Not sufficent mangoes" } };
      }

      return { status: 200, body: inventory };
    });

    return res.status(result.status).json(result.body);
  } catch (error) {
    console.error("Error buying seeds:", error);
    return res.status(500).json({
      error: "Internal server error",
    });
  }
}

export function getRestockUpdate(stock, now) {
  if (now < stock.nextRestockAt) {
    return null;
  }

  const restocking = Math.random() * 100 < stock.restockChancePercent;
  let seedStock;
  if (restocking) {
    seedStock = Math.min(
      stock.seedStock + stock.restockAmount,
      stock.maxSeedStock,
    );
  } else {
    seedStock = stock.seedStock;
  }

  return {
    seedStock,
    nextRestockAt: now + stock.restockMinutes * 60_000,
  };
}
