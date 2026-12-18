import {getLeaderboard} from "../controllers/leaderboardController.js"
import express from 'express';
const router = express.Router({ mergeParams: true });

router.get('/',getLeaderboard)


export default router;
