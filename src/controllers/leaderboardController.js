import { db } from '../db/connection.js';
import { users } from '../db/schema.js'
import {asc,desc} from 'drizzle-orm'

export const getLeaderboard = async (req, res) => {
    try {
        const result = await db
            .select({
                userId: users.userid,
                username: users.username,
                coins: users.coins
            })
            .from(users)
            .orderBy(desc(users.coins),asc(users.userid))
            .limit(10)

        return res.status(200).json(result);

    } catch (error) {
        console.error("Error retrieving users:", error);
        return res.status(500).json({
            error: "Internal server error"
        });
    }
};