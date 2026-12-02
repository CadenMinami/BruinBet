import { Router } from "express";

import { optionalAuth } from "../middleware/auth.js";
import Bet from "../models/Bet.js";
import User from "../models/User.js";

const router = Router();

const TOP_N = 10;
const MONTH_MS = 30 * 24 * 60 * 60 * 1000;
const TYPES = ["balance", "monthly"];

// ?type=balance or monthly. admins aren't ranked since they settle markets
router.get("/", optionalAuth, async (req, res) => {
    const type = req.query.type ?? "balance";
    if (!TYPES.includes(type)) {
        return res.status(400).json({ error: `type must be one of: ${TYPES.join(", ")}.` });
    }

    const rows = type === "balance" ? await balanceRows() : await monthlyRows();
    const ranked = addRanks(rows);

    const myId = req.user && !req.user.isAdmin ? req.user._id.toString() : null;
    let me = null;
    if (myId) {
        const mine = ranked.find((row) => row.id === myId);
        // no rank = no bets settled this month
        me = mine ? { rank: mine.rank, username: mine.username, value: mine.value }
            : { rank: null, username: req.user.username, value: 0 };
    }

    res.set("Cache-Control", "no-store");
    res.json({
        type,
        entries: ranked.slice(0, TOP_N).map(({ id, ...row }) => ({ ...row, isMe: id === myId })),
        me,
    });
});

async function balanceRows() {
    const users = await User.find({ isAdmin: { $ne: true } })
        .sort({ balance: -1, username: 1 })
        .select("username balance");

    return users.map((u) => ({ id: u._id.toString(), username: u.username, value: u.balance }));
}

// net coins from bets settled in the last 30 days (won: payout - amount, lost: -amount)
// bets don't change after settling so updatedAt = when it settled
async function monthlyRows() {
    const since = new Date(Date.now() - MONTH_MS);

    return Bet.aggregate([
        { $match: { result: { $in: ["won", "lost"] }, updatedAt: { $gte: since } } },
        {
            $group: {
                _id: "$user",
                value: {
                    $sum: {
                        $cond: [
                            { $eq: ["$result", "won"] },
                            { $subtract: ["$potentialPayout", "$amount"] },
                            { $multiply: ["$amount", -1] },
                        ],
                    },
                },
            },
        },
        { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "user" } },
        { $unwind: "$user" },
        { $match: { "user.isAdmin": { $ne: true } } },
        { $sort: { value: -1, "user.username": 1 } },
        { $project: { _id: 0, id: { $toString: "$_id" }, username: "$user.username", value: 1 } },
    ]);
}

// ties share a rank (1, 2, 2, 4)
function addRanks(rows) {
    let rank = 0;
    return rows.map((row, i) => {
        if (i === 0 || row.value !== rows[i - 1].value) rank = i + 1;
        return { ...row, rank };
    });
}

export default router;
