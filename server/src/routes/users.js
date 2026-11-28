import { Router } from "express";

import { requireAuth } from "../middleware/auth.js"
import Bet from "../models/Bet.js"
const router = Router();
const todo = (req, res) => res.status(501).json({ todo: true });

router.get("/me", todo); // Haruto (profile + stats)
router.patch("/me", todo); // Haruto
// my bets, newest first
router.get("/me/bets", requireAuth, async (req, res) => {
    const bets = await Bet.find({ user: req.userId })
        .sort({ createdAt: -1 })
        .populate("market", "question outcomes status winningOutcome");

    res.json({ bets });
});

export default router;