import bcrypt from "bcrypt";
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { users, crops, playerFarms, playerInventory } from "./schema.js";

const sampleUsers = [
  { userid: "player001", username: "Alice", coins: 100 },
  { userid: "player002", username: "Bob", coins: 150 },
  { userid: "player003", username: "John", coins: 200 },
];

const sampleCrops = [
  {
    cropId: "crop001",
    name: "Regular Mango",
    seedCost: 10,
    sellPrice: 20,
    growthTime: 60,
    seedStock: 30,
    maxSeedStock: 30,
    restockMinutes: 5,
    restockChancePercent: 90,
    restockAmount: 10,
  },
  {
    cropId: "crop002",
    name: "Golden Mango",
    seedCost: 30,
    sellPrice: 60,
    growthTime: 180,
    seedStock: 20,
    maxSeedStock: 20,
    restockMinutes: 8,
    restockChancePercent: 75,
    restockAmount: 6,
  },
  {
    cropId: "crop003",
    name: "Ruby Mango",
    seedCost: 60,
    sellPrice: 120,
    growthTime: 300,
    seedStock: 10,
    maxSeedStock: 10,
    restockMinutes: 12,
    restockChancePercent: 60,
    restockAmount: 4,
  },
  {
    cropId: "crop004",
    name: "Emerald Mango",
    seedCost: 140,
    sellPrice: 220,
    growthTime: 500,
    seedStock: 7,
    maxSeedStock: 7,
    restockMinutes: 15,
    restockChancePercent: 45,
    restockAmount: 2,
  },
  {
    cropId: "crop005",
    name: "Diamond Mango",
    seedCost: 300,
    sellPrice: 500,
    growthTime: 1100,
    seedStock: 2,
    maxSeedStock: 3,
    restockMinutes: 20,
    restockChancePercent: 30,
    restockAmount: 1,
  },
];

export const seed = async (db) => {
  const players = [];
  for (const user of sampleUsers) {
    players.push({ ...user, password: await bcrypt.hash("demo-only", 10) });
  }

  await db.transaction(async (tx) => {
    await tx.insert(users).values(players).onConflictDoNothing();
    await tx.insert(crops).values(sampleCrops).onConflictDoNothing();
    for (const crop of sampleCrops) {
      await tx
        .update(crops)
        .set({
          seedStock: crop.seedStock,
          maxSeedStock: crop.maxSeedStock,
          restockMinutes: crop.restockMinutes,
          restockChancePercent: crop.restockChancePercent,
          restockAmount: crop.restockAmount,
        })
        .where(and(eq(crops.cropId, crop.cropId), eq(crops.maxSeedStock, 0)));
    }

    const [alice] = await tx
      .select({ id: users.userid })
      .from(users)
      .where(eq(users.userid, "player001"));
    const [regular] = await tx
      .select()
      .from(crops)
      .where(eq(crops.name, "Regular Mango"));
    if (alice && regular) {
      const starter = { userId: alice.id, cropId: regular.cropId };
      const added = await tx
        .insert(playerInventory)
        .values({ ...starter, seedQuantity: 3 })
        .onConflictDoNothing()
        .returning({ userId: playerInventory.userId });
      if (added.length) {
        const plantedAt = Date.now();
        await tx.insert(playerFarms).values({
          ...starter,
          farmId: randomUUID(),
          plantedAt,
          readyAt: plantedAt + regular.growthTime * 1000,
        });
      }
    }
  });
};

try {
  // Create the full schema on first setup.
  if (!existsSync("local.db")) {
    execSync("drizzle-kit push", { stdio: "inherit" });
  }

  const { db } = await import("./connection.js");
  const migration = readFileSync(
    new URL("./addFarming.sql", import.meta.url),
    "utf8",
  );
  await db.transaction(async (tx) => {
    for (const statement of migration.split(";")) {
      if (statement.trim()) await tx.run(statement);
    }
  });
  await seed(db);
  console.log(
    "Database ready. Added any missing sample players and mango varieties.",
  );
} catch (error) {
  console.error("Failed to seed database:", error.message);
  process.exitCode = 1;
}
