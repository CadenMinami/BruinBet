import { Router } from "express";

import { requireAuth } from "../middleware/auth.js";
import Bet from "../models/Bet.js";
import { toPublicUser } from "../models/User.js";
const router = Router();
const todo = (req, res) => res.status(501).json({ todo: true });
// [GenAI Use] Prompt: "we already have a route that lists the signedin users bets so your job is to hlep me add GET /api/users/me so the account page can show total bets wins losses pending bets and win rate. For win rate, use wins and losses, and return zero if none of their bets have settled"
// [GenAI Use] LLM Response Start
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
// [GenAI Use] LLM Response End
// [GenAI Use] Reflection: I learned why total bets and win rate use different counts, since if someone has one win, one loss, and one pending bet they have three total bets but a 50% win rate because only two bets have a result. The local test aslo checked that another users bet didnot change those numbers, and that helped me understand why the query filters by the signedin user before counting anything.
router.patch("/me", todo); // Haruto
// portfolio, newest first
router.get("/me/bets", requireAuth, async (req, res) => {
    const bets = await Bet.find({ user: req.userId })
        .sort({ createdAt: -1 })
        .populate("market", "question outcomes status winningOutcome");

    res.json({ bets });
});

export default router;
