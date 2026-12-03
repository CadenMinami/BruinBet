import mongoose from "mongoose";
import Market from "../models/Market.js";
import Bet from "../models/Bet.js";
import User from "../models/User.js";

export class BetError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

// take coins + save bet together so it cant half happen
export async function placeBet(userId, marketId, outcomeIndex, amount) {
    const session = await mongoose.startSession();

    try {
        let result;

        await session.withTransaction(async () => {
            const market = await Market.findById(marketId).session(session);
            if (!market) {
                throw new BetError(404, "Market not found.");
            }
            if (market.status !== "open" || market.closesAt <= new Date()) {
                throw new BetError(409, "This market is closed.");
            }

            const outcome = market.outcomes[outcomeIndex];
            if (!outcome) {
                throw new BetError(400, "That outcome doesn't exist for this market.");
            }

            // check balance + subtract in one go so no overspending
            const user = await User.findOneAndUpdate(
                { _id: userId, balance: { $gte: amount } },
                { $inc: { balance: -amount } },
                { new: true, session }
            );
            if (!user) {
                throw new BetError(400, "Not enough B-Coins.");
            }

            const [bet] = await Bet.create(
                [
                    {
                        user: userId,
                        market: market._id,
                        outcomeIndex,
                        amount,
                        odds: outcome.odds,
                        potentialPayout: Math.round(amount * outcome.odds),
                    },
                ],
                { session }
            );

            result = { bet, balance: user.balance };
        });

        return result;
    } finally {
        await session.endSession();
    }
}