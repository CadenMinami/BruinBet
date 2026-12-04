// wipes the db and loads sample users, markets, bets + comments for the demo
//
// npm run seed        demo markets close 10 min after seeding
// npm run seed -- 5   demo markets close 5 min after seeding

import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcrypt";

import User from "./models/User.js";
import Market from "./models/Market.js";
import Bet from "./models/Bet.js";
import Comment from "./models/Comment.js";
import users from "./data/seedUsers.js";
import seedMarkets from "./data/seedMarkets.js";

async function seed() {
    if (!process.env.MONGODB_URI) {
        throw new Error("MONGODB_URI is missing, check server/.env");
    }

    // how many min until the demo markets close
    const closeInMinutes = Number(process.argv[2]) || 10;

    await mongoose.connect(process.env.MONGODB_URI);

    // only wipe our own dbs (bruinbet_yourname), not "test" (no db name) or the shared one
    if (!mongoose.connection.name.startsWith("bruinbet_")) {
        throw new Error("MONGODB_URI has to use your own db, like .../bruinbet_yourname");
    }
    console.log("Connected to", mongoose.connection.name, "- clearing old data");

    // bets and comments point to users/markets so they have to go too
    await User.deleteMany({});
    await Market.deleteMany({});
    await Bet.deleteMany({});
    await Comment.deleteMany({});

    let admin;
    for (const user of users) {
        const passwordHash = await bcrypt.hash(user.password, 10);
        const saved = await User.create({
            username: user.username,
            email: user.email,
            passwordHash: passwordHash,
            isAdmin: user.isAdmin,
        });
        if (saved.isAdmin) admin = saved;
    }

    // turn closesInHours into a real date
    const now = Date.now();
    /* [GenAI Use] Prompt: In seedMarkets.js each market has closesInHours, or closesSoon for the demo ones, but
    the Market model needs a real closesAt date. How do I turn those into a date counting from when the seed runs?
    The outcomes are strings, but the model wants { label }.
    [GenAI Use] Reflection: I went through the code and believe it is correct and what I need. I changed the
    variable names to match the rest of seed.js (seedMarkets, closeInMinutes for the demo minutes) and added
    createdBy: admin._id since our markets store the admin who made them.
    [GenAI Use] LLM Response Start*/
    const marketDocs = seedMarkets.map((market) => {
        const minutes = market.closesSoon ? closeInMinutes : market.closesInHours * 60;
        return {
            question: market.question,
            category: market.category,
            outcomes: market.outcomes.map((label, i) => ({ label: label, odds: market.odds?.[i] })),
            closesAt: market.closesAt ? new Date(market.closesAt) : new Date(now + minutes * 60 * 1000),
            status: market.winner ? "settled" : "open",
            winningOutcome: market.winner ? market.outcomes.indexOf(market.winner) : null,
            createdBy: admin._id,
        };
    });
    //[GenAI Use] LLM Response End

    const markets = await Market.insertMany(marketDocs);

    // username -> id for the sample bets and comments
    const userIds = {};
    for (const user of await User.find()) {
        userIds[user.username] = user._id;
    }

    // other users' bets. coins come out like a real bet, and finished games pay the winners like settle
    const betDocs = [];
    const coinChange = {};
    seedMarkets.forEach((market, i) => {
        for (const [username, pick, amount] of market.bets ?? []) {
            const outcomeIndex = market.outcomes.indexOf(pick);
            const odds = markets[i].outcomes[outcomeIndex].odds;
            const potentialPayout = Math.round(amount * odds);
            let result = "pending";
            if (market.winner) {
                result = pick === market.winner ? "won" : "lost";
            }

            betDocs.push({
                user: userIds[username],
                market: markets[i]._id,
                outcomeIndex: outcomeIndex,
                amount: amount,
                odds: odds,
                potentialPayout: potentialPayout,
                result: result,
            });
            const payout = result === "won" ? potentialPayout : 0;
            coinChange[username] = (coinChange[username] ?? 0) - amount + payout;
        }
    });
    await Bet.insertMany(betDocs);
    for (const username in coinChange) {
        await User.updateOne({ username: username }, { $inc: { balance: coinChange[username] } });
    }

    const commentDocs = [];
    seedMarkets.forEach((market, i) => {
        for (const [username, text, hoursAgo] of market.comments ?? []) {
            commentDocs.push({
                user: userIds[username],
                market: markets[i]._id,
                text: text,
                createdAt: new Date(now - hoursAgo * 60 * 60 * 1000),
            });
        }
    });
    await Comment.insertMany(commentDocs);
    console.log(`\nAdded ${betDocs.length} sample bets and ${commentDocs.length} comments.`);

    console.log("\nLogins (joebruin has a bet history, josiebruin starts at 1000 with no bets):");
    for (const user of users) {
        const role = user.isAdmin ? "admin" : "user ";
        console.log(`  ${role}  ${user.email}  /  ${user.password}`);
    }

    console.log(`\nAdded ${markets.length} markets. Closing soon (use these for the demo):`);
    for (const market of markets) {
        if (market.closesAt > now && market.closesAt - now <= closeInMinutes * 60 * 1000) {
            console.log(`  ${market.closesAt.toLocaleTimeString()}  ${market.question}`);
        }
    }
}

seed()
    .catch((err) => {
        console.error("Seed failed:", err.message);
        process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
