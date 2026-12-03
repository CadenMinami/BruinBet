import { Router } from "express";

import { requireAuth } from "../middleware/auth.js";
import Bet from "../models/Bet.js";
import { toPublicUser } from "../models/User.js";
const router = Router();
const todo = (req, res) => res.status(501).json({ todo: true });

router.get("/me", requireAuth, async (req, res) => {
    let results;
    try {
        results = await Bet.aggregate([
            { $match: { user: req.user._id } },
            { $group: { _id: "$result", count: { $sum: 1 } } },
        ]);
    } catch {
        return res.status(500).json({ error: "Unable to load your betting stats. Please try again." });
    }

    const counts = new Map(results.map(({ _id, count }) => [_id, count]));
    const totalBets = results.reduce((sum, { count }) => sum + count, 0);
    const wins = counts.get("won") ?? 0;
    const losses = counts.get("lost") ?? 0;
    const settledBets = wins + losses;

    res.set("Cache-Control", "no-store");
    return res.json({
        user: toPublicUser(req.user),
        stats: {
            totalBets,
            wins,
            losses,
            pending: totalBets - settledBets,
            winRate: settledBets === 0 ? 0 : wins / settledBets,
        },
    });
});

router.patch("/me", todo); // Haruto
// portfolio, newest first
router.get("/me/bets", requireAuth, async (req, res) => {
    const bets = await Bet.find({ user: req.userId })
        .sort({ createdAt: -1 })
        .populate("market", "question outcomes status winningOutcome");

    res.json({ bets });
});

export default router;
