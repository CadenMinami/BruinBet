import { Router } from "express";
import { requireAuth, requireAdmin } from "../middleware/auth.js";
import mongoose from "mongoose";
import Market from "../models/Market.js";
import Comment from "../models/Comment.js";
import { settleMarket } from "../services/settlement.js";
import { placeBet } from "../services/betting.js"

const router = Router();
const todo = (req, res) => res.status(501).json({ todo: true });
const CATEGORIES = Market.schema.path("category").enumValues;

// open markets, closing soonest first. optional ?q= and ?category=
router.get("/", async (req, res) => {

    // [GenAI use] Prompt: "I am working on the GET /api/ markets route for the project using Javascript. Right now it lists open marekts, sorted by which one closes first. I want to add search and filtering, and I am trying to build the query. I want users to be able to search by a keyword and pick a category or use both together. If they leave both blankthey should still see the same list. For now the ketword searches I want lower and upper case to match and i want to have a search like '10+' be tretated literally. I already have allwoed categories in CATEGORIES. Can you show me how to build the filter inside the handler and pass to Market.find()? then walk me through what the query looks like and explain how it works?"
    // [GenAI use] Evaluation: I started with a query that could list open markets, the part I needed help with was how to keep that behavior when: a keyword, category or both is entered. The AI helped me see that I could build a filter and add to it as I checked each of the inputs. 
    // The example that help me understand was searching for "30+" and choosing the "D1 sports". The filter starts by requiring the market to be open and its closing time in the future, the search adds a condition on the question, and the category adds a condition on the same filter. That means a market has to meet all 3 reqs. 
    // I also learened why the code escapes the keyword, in a regex the plus sign means the zero can repeat, so it could match 300 points espacing the plus makes the search look for anything 30+.""
    // [GenAI Use] LLM Response Start
    const filter = { status: "open", closesAt: { $gt: new Date() } };

    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    if (q) {
        // escape special chars so searching stuff like "30+" doesnt break
        const safe = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        filter.question = { $regex: safe, $options: "i" };
    }

    const { category } = req.query;
    if (category) {
        if (!CATEGORIES.includes(category)) {
            return res.status(400).json({ error: `Category must be one of: ${CATEGORIES.join(", ")}.` });
        }
        filter.category = category;
    }

    const markets = await Market.find(filter).sort({ closesAt: 1 });
    // [GenAI Use] LLM Response End
    res.json({ markets });
});

// closed but not settled yet, admins only
router.get("/needs-settling", requireAuth, requireAdmin, async (req, res) => {
    const markets = await Market.find({
        status: "open",
        closesAt: { $lte: new Date() },
    }).sort({ closesAt: 1 });

    res.json({ markets });
});
// One market by id, any status, so closed markets can still be settled
router.get("/:id", async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ error: "Invalid market id." });
    }

    const market = await Market.findById(req.params.id);
    if (!market) {
        return res.status(404).json({ error: "Market not found." });
    }

    res.json({ market });
});


// Create a market admins
router.post("/", requireAuth, requireAdmin, async (req, res) => {
    const { question, category, outcomes, closesAt } = req.body ?? {};

    if (typeof question !== "string" || !question.trim() || question.trim().length > 200) {
        return res.status(400).json({ error: "Question is required (max 200 characters)." });
    }

    if (!CATEGORIES.includes(category)) {
        return res.status(400).json({ error: `Category must be one of: ${CATEGORIES.join(", ")}.` });
    }

    if (!Array.isArray(outcomes) || outcomes.length < 2 || outcomes.length > 6) {
        return res.status(400).json({ error: "A market needs 2 to 6 outcomes." });
    }

    const cleanOutcomes = [];
    for (const outcome of outcomes) {
        const label = typeof outcome?.label === "string" ? outcome.label.trim() : "";
        const odds = outcome?.odds === undefined ? 2.0 : Number(outcome.odds);

        if (!label) {
            return res.status(400).json({ error: "Every outcome needs a label." });
        }
        if (!Number.isFinite(odds) || odds <= 1) {
            return res.status(400).json({ error: "Odds must be greater than 1." });
        }
        cleanOutcomes.push({ label, odds });
    }

    const labels = cleanOutcomes.map((o) => o.label.toLowerCase());
    if (new Set(labels).size !== labels.length) {
        return res.status(400).json({ error: "Outcome labels must be unique." });
    }

    const closeDate = new Date(closesAt);
    if (Number.isNaN(closeDate.getTime()) || closeDate <= new Date()) {
        return res.status(400).json({ error: "Closing time must be a valid future date." });
    }

    const market = await Market.create({
        question: question.trim(),
        category,
        outcomes: cleanOutcomes,
        closesAt: closeDate,
        createdBy: req.userId,
    });

    res.status(201).json({ market });
});
// place a bet
router.post("/:id/bets", requireAuth, async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ error: "Invalid market id." });
    }

    const { outcomeIndex, amount } = req.body ?? {};
    if (!Number.isInteger(outcomeIndex) || outcomeIndex < 0) {
        return res.status(400).json({ error: "outcomeIndex must be an outcome index (0, 1, ...)." });
    }
    if (!Number.isInteger(amount) || amount <= 0) {
        return res.status(400).json({ error: "Bet amount must be a whole number above 0." });
    }

    const result = await placeBet(req.userId, req.params.id, outcomeIndex, amount);
    res.status(201).json(result);
});

// Settle market and pay winners 
router.post("/:id/settle", requireAuth, requireAdmin, async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ error: "Invalid market id." });
    }

    const { winningOutcome } = req.body ?? {};
    if (!Number.isInteger(winningOutcome) || winningOutcome < 0) {
        return res.status(400).json({ error: "winningOutcome must be an outcome index (0, 1, ...)." });
    }

    const result = await settleMarket(req.params.id, winningOutcome);
    res.json(result);
});


// comments on a market, oldest first. logged out people can still read them
router.get("/:id/comments", async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ error: "Invalid market id." });
    }

    const comments = await Comment.find({ market: req.params.id })
        .sort({ createdAt: 1 })
        .populate("user", "username");

    res.json({ comments });
});

// post a comment, need to be logged in
router.post("/:id/comments", requireAuth, async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ error: "Invalid market id." });
    }

    const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
    if (!text || text.length > 500) {
        return res.status(400).json({ error: "Comment has to be 1-500 characters." });
    }

    const market = await Market.findById(req.params.id);
    if (!market) {
        return res.status(404).json({ error: "Market not found." });
    }

    const comment = await Comment.create({ user: req.userId, market: market._id, text });
    await comment.populate("user", "username");

    res.status(201).json({ comment });
});

export default router;
