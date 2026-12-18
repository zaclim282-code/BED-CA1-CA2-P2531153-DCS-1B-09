import express from 'express';
import { getFarm, plantSeed, harvestMango,getMangoDex } from '../controllers/farmController.js';

const router = express.Router({ mergeParams: true });

router.get('/discoveries',getMangoDex)
router.get('/', getFarm);
router.post('/', plantSeed);
router.post('/:farmId/harvest', harvestMango);

export default router;
