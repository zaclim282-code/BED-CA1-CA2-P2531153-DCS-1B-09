import { db } from '../db/connection.js';
import { users, crops, playerInventory } from '../db/schema.js';
import { eq } from 'drizzle-orm';

export async function getInventory(req, res) {
    try {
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

        const inventory = await db
            .select({
                cropId: crops.cropId,
                name: crops.name,
                seedQuantity: playerInventory.seedQuantity,
                mangoQuantity: playerInventory.mangoQuantity,
            })
            .from(playerInventory)
            .innerJoin(crops, eq(playerInventory.cropId, crops.cropId))
            .where(eq(playerInventory.userId, userId));

        return res.status(200).json(inventory);
    } catch (error) {
        console.error("Error retrieving inventory:", error);
        return res.status(500).json({
            error: "Internal server error",
        });
    }
};
