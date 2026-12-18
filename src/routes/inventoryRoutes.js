import express from 'express';
import {getInventory} from '../controllers/inventoryController.js';

const router = express.Router({ mergeParams: true });

router.get('/', getInventory);
// router.post('/', plantSeed);
// router.post('/:farmId/harvest', harvestMango);

export default router;
