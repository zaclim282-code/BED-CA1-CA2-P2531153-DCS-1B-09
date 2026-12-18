import { randomUUID } from 'node:crypto';
import { and, eq, gt, sql } from 'drizzle-orm';
import { db } from '../db/connection.js';
import { users, crops, playerFarms, playerInventory, playerDiscoveries } from '../db/schema.js';

async function findPlayer(database, userId) {
  const [player] = await database.select({ userId: users.userid }).from(users)
    .where(eq(users.userid, userId));
  return player;
}

export async function getFarm(req, res) {
  const { userId } = req.params;
  try {
    if (!await findPlayer(db, userId)) {
      return res.status(404).json({ error: 'Player not found' });
    }
    const plots = await db.select().from(playerFarms)
      .where(eq(playerFarms.userId, userId)).orderBy(playerFarms.plantedAt, playerFarms.farmId);
    const now = Date.now();
    return res.json(plots.map(plot => ({ ...plot, ready: now >= plot.readyAt })));
  } catch (error) {
    console.error('Error retrieving farm:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
export async function getMangoDex(req, res) {
  try {
    // Check whether the player exists, then read their MangoDex.
    const { userId } = req.params;

    const [user] = await db
      .select({
        userId: users.userid,
      })
      .from(users)
      .where(eq(users.userid, userId));

    if (!user) {
      return res.status(404).json({
        error: "Player not found",
      });
    }

    const entries = await db
      .select({
        cropId: crops.cropId,
        name: crops.name,
        discoverAt: playerDiscoveries.discoveredAt
      })
      .from(crops)
      .leftJoin(playerDiscoveries, and(eq(playerDiscoveries.cropId, crops.cropId), eq(playerDiscoveries.userId, userId)))
      .orderBy(crops.cropId)
    return res.status(200).json(entries);
  } catch (error) {
    console.error("Error retrieving inventory:", error);
    return res.status(500).json({
      error: "Internal server error",
    });
  }


}
export async function plantSeed(req, res) {
  const { userId } = req.params;
  const cropId = req.body?.cropId;
  if (typeof cropId !== 'string' || !cropId.trim()) {
    return res.status(400).json({ error: 'A cropId is required' });
  }

  try {
    if (!await findPlayer(db, userId)) {
      return res.status(404).json({ error: 'Player not found' })
    }

    const [crop] = await db.select().from(crops).where(eq(crops.cropId, cropId.trim()));
    if (!crop) {
      return res.status(404).json({ error: 'Crop not found' })
    }

    const result = await db.transaction(async (tx) => {


      const usedSeed = await tx.update(playerInventory)
        .set({ seedQuantity: sql`${playerInventory.seedQuantity} - 1` })
        .where(and(eq(playerInventory.userId, userId), eq(playerInventory.cropId, crop.cropId),
          gt(playerInventory.seedQuantity, 0))).returning({ cropId: playerInventory.cropId });
      if (!usedSeed.length) {
        return { status: 409, body: { error: 'No seeds available for this crop' } };
      }
      const plantedAt = Date.now();
      const [plot] = await tx.insert(playerFarms).values({
        farmId: randomUUID(), userId, cropId: crop.cropId, plantedAt,
        readyAt: plantedAt + crop.growthTime * 1000
      }).returning();
      return { status: 201, body: plot };
    });
    return res.status(result.status).json(result.body);
  } catch (error) {
    console.error('Error planting seed:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export async function harvestMango(req, res) {
  const { userId, farmId } = req.params;
  try {
    const result = await db.transaction(async (tx) => {
      const ownedPlot = and(eq(playerFarms.farmId, farmId), eq(playerFarms.userId, userId));
      const [plot] = await tx.select().from(playerFarms).where(ownedPlot);
      if (!plot) {
        return { status: 404, body: { error: 'Planting not found for this player' } };
      }
      if (Date.now() < plot.readyAt) {
        return { status: 409, body: { error: 'Mango is still growing', readyAt: plot.readyAt } };
      }
      await tx.delete(playerFarms).where(ownedPlot);
      const [inventory] = await tx.insert(playerInventory)
        .values({ userId, cropId: plot.cropId, mangoQuantity: 1 })
        .onConflictDoUpdate({
          target: [playerInventory.userId, playerInventory.cropId],
          set: { mangoQuantity: sql`${playerInventory.mangoQuantity} + 1` }
        }).returning();

      await tx.insert(playerDiscoveries).values({
        userId, cropId: plot.cropId,
        discoveredAt: Date.now()
      }).onConflictDoNothing()

      return { status: 200, body: inventory };
    });
    return res.status(result.status).json(result.body);
  } catch (error) {
    console.error('Error harvesting mango:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
