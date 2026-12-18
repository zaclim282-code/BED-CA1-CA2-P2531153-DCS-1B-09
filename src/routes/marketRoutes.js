import {validatePurchase} from "../middlewares/validatePurchase.js"
import { getShop,buySeeds,sellMangoes} from "../controllers/marketController.js";
import express from 'express';
const router = express.Router({ mergeParams: true });


router.get('/', getShop)
router.post('/:userId/buy', validatePurchase, buySeeds);
router.post('/:userId/sell', validatePurchase, sellMangoes);
export default router;
