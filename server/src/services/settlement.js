import mongoose from "mongoose";
import Market from "../models/Market.js";
import Bet from "../models/Bet.js";
import User from "../models/User.js";

export class SettlementError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

// settle market and pay out in 1 transaction (All or nothing)

export async function settleMarket(marketId, winningOutcome) {
    const session = await mongoose.startSession();

    try {
        let result;

        await session.withTransaction(async () => {
            //only if market is open, closed by time and actual outcome exists 
            const market = await Market.findOneAndUpdate(
                {
                    _id: marketId,
                    status: "open",
                    closesAt: { $lte: new Date() },
                    [`outcomes.${winningOutcome}`]: { $exists: true },
                },
                { $set: { status: "settled", winningOutcome } },
                { new: true, session }
            );

            if (!market) {
                throw await explainWhyNotSettled(marketId, winningOutcome, session);
            }

            const winningBets = await Bet.find({
                market: market._id,
                outcomeIndex: winningOutcome,
                result: "pending",
            }).session(session);

            await Bet.updateMany(
                { market: market._id, outcomeIndex: winningOutcome, result: "pending" },
                { $set: { result: "won" } },
                { session }
            );

            await Bet.updateMany(
                { market: market._id, result: "pending" },
                { $set: { result: "lost" } },
                { session }
            );

            //only balance update per user, even when they have many bets 

            // [GenAI Use] Prompt: "I am working on settleMarket for Bruinbet. WWe are using Javascript, and at this point in the funcitno, winningBets contains the bet that won, i am inside an existing transaction with a session. Each bet has a suer ObjectId and a potentialPayout that is locked when the bet was placed. I need help crediting the winners, one student can have multiple winning bets on the same market, how can I add up the student's payouts and update their balance once? I want to use the saved potentialPayout for each bet and add it to the user's existing balance. If nobody won, the code should skip the databse write. Please show just the block after the bet results are updated and before the totalPaid is calculated. Then can you explain to me how you went about solving this problem and why you did certain things the way you did."
            // [GenAI Use] Reflection: " I traced "At first I thought I couuld loop through the winningBets and update the students balance on each time i found a winner.
            //That would pay out the right amount, but if one student won multiple times their balance updated twice. I asked the AI to how I could add up their winnig first and still use the transaction I had. 
            // I traced the two bets from the same student and it helped me understand the answer. If the payouts were 40 and 60 their id is the key for both bets, and the first puts 40 in the map and the second brigns the entry to 100.
            //the bulkwrite uses $inc to add 100 to their exisitng balance in a single update. I know understand the reasonn for 2 steps because the loop figures out what each person earned adn the db update pays them. 
            // [GenAI Use] LLM Response Start
            const payoutByUser = new Map();
            for (const bet of winningBets) {
                const userId = bet.user.toString();
                payoutByUser.set(userId, (payoutByUser.get(userId) ?? 0) + bet.potentialPayout);
            }

            if (payoutByUser.size > 0) {
                await User.bulkWrite(
                    [...payoutByUser].map(([userId, amount]) => ({
                        updateOne: { filter: { _id: userId }, update: { $inc: { balance: amount } } },
                    })),
                    { session }
                );
            }
            // [GenAI Use] LLM Response End

            const totalPaid = [...payoutByUser.values()].reduce((sum, amount) => sum + amount, 0);
            result = { market, winners: winningBets.length, totalPaid };
        });

        return result;
    } finally {
        await session.endSession();
    }
}

async function explainWhyNotSettled(marketId, winningOutcome, session) {
    const market = await Market.findById(marketId).session(session);

    if (!market) return new SettlementError(404, "Market not found.");
    if (market.status === "settled") return new SettlementError(409, "Market is already settled.");
    if (winningOutcome >= market.outcomes.length) {
        return new SettlementError(400, "That outcome doesn't exist for this market.");
    }
    return new SettlementError(409, "Market hasn't closed yet.");
}