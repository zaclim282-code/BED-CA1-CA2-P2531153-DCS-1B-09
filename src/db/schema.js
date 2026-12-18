// ✏️ EDIT THIS FILE — add your own table schemas below the example `tasks` table.
// After adding a new table, run `npm run db` to recreate the database.

/**
 * All table schemas live here. Add new tables below and run `npm run db` to apply.
 */

import { sqliteTable, text, integer, primaryKey, check } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

/** Tasks table. */

// Table	Purpose
// users	Player profile, coins and username- DOne
// crops	Types of mangoes, growth times and prices -DOne

// farm_plots	Tracks crops planted by each player
// inventory	Tracks harvested mangoes owned by players
// shop_items	Seeds and upgrades available for purchase
// user_upgrades	Tracks upgrades purchased by players


export const users = sqliteTable('users', {
  userid: text('id').primaryKey(),
  username: text('username').notNull().unique(), 
  password: text('password').notNull(),
  coins: integer('coins').notNull().default(100)
}, (table) => [
  check('nonnegative_coins', sql`${table.coins} >= 0`)
]);

export const crops = sqliteTable('crops', {
  cropId: text('crop_id').primaryKey(),
  name: text('name').notNull().unique(),
  seedCost: integer('seed_cost').notNull(),
  sellPrice: integer('sell_price').notNull(),
  growthTime: integer('growth_time').notNull(),
  seedStock: integer('seed_stock').notNull().default(0),
  maxSeedStock: integer('max_seed_stock').notNull().default(0),
  restockMinutes: integer('restock_minutes').notNull().default(5),
  restockChancePercent: integer('restock_chance_percent').notNull().default(0),
  restockAmount: integer('restock_amount').notNull().default(1),
  nextRestockAt: integer('next_restock_at').notNull().default(0)
}, (table) => [
  check('nonnegative_seed_cost', sql`${table.seedCost} >= 0`),
  check('nonnegative_sell_price', sql`${table.sellPrice} >= 0`),
  check('nonnegative_growth_time', sql`${table.growthTime} >= 0`),
  check('seed_stock_in_range', sql`${table.seedStock} BETWEEN 0 AND ${table.maxSeedStock}`),
  check('positive_restock_minutes', sql`${table.restockMinutes} > 0`),
  check('restock_chance_in_range', sql`${table.restockChancePercent} BETWEEN 0 AND 100`),
  check('positive_restock_amount', sql`${table.restockAmount} > 0`),
  check('nonnegative_next_restock_at', sql`${table.nextRestockAt} >= 0`)
]);

export const playerFarms = sqliteTable('player_farms', {
  farmId: text('farm_id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.userid, { onDelete: 'cascade' }),
  cropId: text('crop_id').notNull().references(() => crops.cropId),
  plantedAt: integer('planted_at').notNull(),
  readyAt: integer('ready_at').notNull()
}, (table) => [
  check('nonnegative_planted_at', sql`${table.plantedAt} >= 0`),
  check('ready_after_planting', sql`${table.readyAt} >= ${table.plantedAt}`)
]);

export const playerInventory = sqliteTable('player_inventory', {
  userId: text('user_id').notNull().references(() => users.userid, { onDelete: 'cascade' }),
  cropId: text('crop_id').notNull().references(() => crops.cropId),
  seedQuantity: integer('seed_quantity').notNull().default(0),
  mangoQuantity: integer('mango_quantity').notNull().default(0)
}, (table) => [
  primaryKey({ columns: [table.userId, table.cropId] }),
  check('nonnegative_seeds', sql`${table.seedQuantity} >= 0`),
  check('nonnegative_mangoes', sql`${table.mangoQuantity} >= 0`)
]);

export const playerDiscoveries = sqliteTable('player_discoveries',{
  userId: text('user_id').notNull().references(() => users.userid, { onDelete: 'cascade' }),
  cropId: text('crop_id').notNull().references(() => crops.cropId),
  discoveredAt: integer('discovered_at').notNull()

},//Each player and mango variety pair identifies one discovery.
(table) => [
  primaryKey({ columns: [table.userId, table.cropId] })
])