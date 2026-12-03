import { Router } from "express";

import { requireAuth } from "../middleware/auth.js";
import Bet from "../models/Bet.js";
// [GenAI Use] LLM Response Start
import User, { toPublicUser } from "../models/User.js";
// [GenAI Use] LLM Response End
const router = Router();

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

// [GenAI Use] Prompt: "I already have a placeholder for editing the signedin user profile, so make it update just their username using the account from requireAuth, then return the updated user if it saves and show a clear message if the name is already taken."
// [GenAI Use] LLM Response Start
router.patch("/me", requireAuth, async (req, res) => {
    const { username } = req.body ?? {};
    // [GenAI Use] LLM Response End
    // [GenAI Use] Prompt: my teammate said this "Nice Job! tiny fix i saw that should be fixed before merging, essentially the length check runs before the trim which is something you should look at before merging. Also the playwrite tests mock the api so they cant catch this one, a check for a name thats too short after trimming mogiht help" but i wasn't sure where I was looking at, can you help me solve the problem?
    // [GenAI Use] LLM Response Start
    const cleanUsername = typeof username === "string" ? username.trim() : "";
    if (cleanUsername.length < 3 || cleanUsername.length > 30) {
        return res.status(400).json({ error: "Username must be 3-30 characters." });
    }
    // [GenAI Use] LLM Response End
    // [GenAI Use] Reflection: The old check counted the spaces in "  ab  ", then passed "ab" to the database. The length check now uses the same username that will be saved.

    // [GenAI Use] LLM Response Start
    try {
        const user = await User.findByIdAndUpdate(
            req.userId,
            { $set: { username: cleanUsername } },
            { returnDocument: "after", runValidators: true }
        );
        if (!user) {
            return res.status(401).json({ error: "Invalid or expired token." });
        }
        res.set("Cache-Control", "no-store");
        return res.json({ user: toPublicUser(user) });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ error: "Username is already taken." });
        }
        return res.status(500).json({ error: "Unable to update your username. Please try again." });
    }
});
// [GenAI Use] LLM Response End
// [GenAI Use] Reflection: I learned why the route uses req.userId from requireAuth to decide whose username to change. The request body gives us the new name and the signed in session tells the server which account to update.
// portfolio, newest first
router.get("/me/bets", requireAuth, async (req, res) => {
    const bets = await Bet.find({ user: req.userId })
        .sort({ createdAt: -1 })
        .populate("market", "question outcomes status winningOutcome");

    res.json({ bets });
});

export default router;
