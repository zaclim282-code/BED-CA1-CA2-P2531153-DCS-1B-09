# Mango Empire

Mango Empire is a farming game API built with Express, libSQL, and Drizzle ORM. Players buy seeds, grow and harvest mangoes, then sell them for coins. The first harvest of each variety unlocks its MangoDex entry. The leaderboard ranks players by their current coin balance.

## Setup

Run these commands from this backend folder.

```bash
npm install
npm run db
npm run dev
```

The default base URL is `http://localhost:3000`. Send `GET /api/health` to check that the server returns `200` and `{"status":"ok"}`. Run `npm test` for the backend tests.

`npm run db` creates `local.db` on first setup and adds sample players, crop varieties, inventory, and a planting. Rerunning it preserves existing balances and configured shop stock.

## Postman demo

Set the request body to **raw → JSON** wherever a JSON example is shown. Use a fresh player and at least one Regular Mango seed in stock for the demo.

| Step | Request | Body or expected result |
| --- | --- | --- |
| 1. Create a player | `POST /users` | `{"username":"MangoDemo","password":"mango-demo-123"}`. Expect `201` and 100 coins. Use a unique username for each run. |
| 2. Browse the shop | `GET /shop?maxCost=30&sort=desc&page=1` | Expect Golden Mango (30 coins), then Regular Mango (10 coins). |
| 3. Buy a seed | `POST /shop/:userId/buy` | `{"cropId":"crop001","quantity":1}`. Expect `200`, one seed in inventory, and 90 coins. |
| 4. Plant it | `POST /users/:userId/farm` | `{"cropId":"crop001"}`. Expect `201` and copy the returned `farmId`. |
| 5. Harvest | `POST /users/:userId/farm/:farmId/harvest` | Empty body. An early request returns `409`. Once the plot is ready, expect `200` and one mango in inventory. |
| 6. Open the MangoDex | `GET /users/:userId/farm/discoveries` | Expect a timestamp in Regular Mango’s `discoverAt` field and `null` for the other four varieties. |
| 7. Sell the mango | `POST /shop/:userId/sell` | `{"cropId":"crop001","quantity":1}`. Expect `200` and 110 coins. The MangoDex entry stays unlocked. |

Use the `userId` returned in step 1 in each player-specific path. Check the balance with `GET /users/:id` and the seed and mango counts with `GET /users/:userId/inventory`. Regular Mango takes 60 seconds to grow. `GET /users/:userId/farm` shows whether the planting is ready.

## API routes

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/api/health` | Check server status |
| POST | `/users` | Create a player |
| GET | `/users` | List players |
| GET | `/users/:id` | Get a player and their coin balance |
| PATCH | `/users/:id` | Update username or password |
| DELETE | `/users/:id` | Delete a player |
| GET | `/users/:userId/inventory` | View seed and mango quantities |
| GET | `/users/:userId/farm` | View plantings and their readiness |
| POST | `/users/:userId/farm` | Plant one seed |
| POST | `/users/:userId/farm/:farmId/harvest` | Harvest a mature planting |
| GET | `/users/:userId/farm/discoveries` | View progress across all five MangoDex entries |
| GET | `/shop` | Browse seed varieties and stock |
| POST | `/shop/:userId/buy` | Buy seeds |
| POST | `/shop/:userId/sell` | Sell harvested mangoes |
| GET | `/leaderboard` | View the top 10 players by coin balance |

For a password change, send both `currentPassword` and `newPassword` to `PATCH /users/:id`.

### Shop query parameters

| Parameter | Behaviour |
| --- | --- |
| `maxCost` | Optional nonnegative whole-number price ceiling per seed, inclusive |
| `sort` | `asc` for cheapest first (default) or `desc` for most expensive first |
| `page` | Positive whole number, defaults to 1. Each page has up to five results. |

The shop filters by price before sorting and paginating. Invalid parameter values such as `maxCost=abc`, `sort=bad`, and `page=0` return `400`. A page beyond the available results returns `[]`.

## Game rules

| Variety | Crop ID | Seed cost | Sale price | Growth time |
| --- | --- | ---: | ---: | ---: |
| Regular | `crop001` | 10 | 20 | 60 s |
| Golden | `crop002` | 30 | 60 | 180 s |
| Ruby | `crop003` | 60 | 120 | 300 s |
| Emerald | `crop004` | 140 | 220 | 500 s |
| Diamond | `crop005` | 300 | 500 | 1100 s |

- Shop stock is shared. Shop activity checks for due restock attempts, and a failed roll still schedules the next attempt. `nextRestockAt` is a Unix timestamp in milliseconds.
- Each planted seed yields one mango. The first successful harvest records the discovery time. The MangoDex returns it in `discoverAt` as a Unix timestamp in milliseconds. Repeated harvests keep the original timestamp.
- Purchases, sales, and harvests use database transactions to save their related changes together. The leaderboard breaks coin ties by player ID.
