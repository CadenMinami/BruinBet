import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User, { toPublicUser } from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

function signToken(user, jwtSecret) {
  return jwt.sign({}, jwtSecret, {
    subject: user._id.toString(),
    algorithm: "HS256",
    expiresIn: "1h",
    issuer: "bruinbet-api",
    audience: "bruinbet-client",
  });
}

router.post("/signup", async (req, res) => {
  const { username, email, password } = req.body ?? {};
  // [GenAI Use] Prompt: "Im working on signup for BruinBet and want to check what the user typed before saving the account. Can you help me trim the username as well as clean up the email and also make sure it ends in @ucla.edu or @g.ucla.edu? I want usernames to be 3–30 characters and passwords to follow bcrypt’s length limit. Just show the validation part and explain why the password check uses both characters and bytes."
  // [GenAI Use] LLM Response Start
  if (![username, email, password].every((value) => typeof value === "string")) {
    return res.status(400).json({ error: "Username, email, and password are required." });
  }

  const cleanUsername = username.trim();
  const cleanEmail = email.trim().toLowerCase();

  if (cleanUsername.length < 3 || cleanUsername.length > 30) {
    return res.status(400).json({ error: "Username must be 3-30 characters." });
  }

  if (cleanEmail.length > 254 || !/^[^\s@]+@(g\.)?ucla\.edu$/.test(cleanEmail)) {
    return res.status(400).json({ error: "Use a valid UCLA email address." });
  }

  if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    return res.status(400).json({ error: "Password must be at least 8 characters and at most 72 bytes." });
  }
  // [GenAI Use] LLM Response End
  // [GenAI Use] Reflection: I learned why the password check uses both characters and bytes. Eight characters is our signup minimum, and 72 bytes is bcrypt limit. Some characters take up more than one byte so the two checks do different things. I also learned why we trim the username before checking its length. If we dont do that, three spaces would pass the length check.

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret || Buffer.byteLength(jwtSecret, "utf8") < 32) {
    return res.status(500).json({ error: "Authentication is not configured." });
  }

  try {
    // [GenAI Use] Prompt: "How do I stop signup from creating another account if the username or email is already taken?"
    // [GenAI Use] LLM Response Start
    const existingUser = await User.findOne({
      $or: [{ username: cleanUsername }, { email: cleanEmail }],
    });

    if (existingUser) {
      return res.status(409).json({ error: "Username or email is already registered." });
    }
    // [GenAI Use] LLM Response End
    // [GenAI Use] Reflection: I sent the same signup request twice in Terminal. The first returned 201 and the second returned 409. That helped me see why checking for an existing account matters even when the inputs are valid.

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      username: cleanUsername,
      email: cleanEmail,
      passwordHash,
    });

    const token = signToken(user, jwtSecret);
    res.set("Cache-Control", "no-store");
    return res.status(201).json({ token, user: toPublicUser(user) });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ error: "Username or email is already registered." });
    }

    return res.status(500).json({ error: "Unable to create account. Please try again." });
  }
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body ?? {};

  if (typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({ error: "Email and password are required." });
  }

  const cleanEmail = email.trim().toLowerCase();

  if (!cleanEmail || cleanEmail.length > 254 || !password || Buffer.byteLength(password, "utf8") > 72) {
    return res.status(400).json({ error: "Enter a valid email and password." });
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret || Buffer.byteLength(jwtSecret, "utf8") < 32) {
    return res.status(500).json({ error: "Authentication is not configured." });
  }
  // [GenAI Use] Prompt: "I’m working on login for BruinBet and already have hte email and password validation done. Can you help me find the user by email and check their password with bcrypt? If the user doesn’t exist or the password is wrong, return the same 401 error. If it works use the helpers I already have to send back the token and user. Just show try/catch part and explain why I need to fetch the password hash if I’m not sending it back."
  // [GenAI Use] LLM Response Start
  try {
    const user = await User.findOne({ email: cleanEmail }).select("+passwordHash");

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const token = signToken(user, jwtSecret);
    res.set("Cache-Control", "no-store");
    return res.status(200).json({ token, user: toPublicUser(user) });
  } catch {
    return res.status(500).json({ error: "Unable to log in. Please try again." });
  }
  // [GenAI Use] LLM Response End
  // [GenAI Use] Reflection: I tested login twice in Terminal. The correct password returned 200 and a token, while the wrong password returned 401. I learned why the password check comes before signing the token and why the response only includes the account fields the browser needs.

});

router.get("/me", requireAuth, (req, res) => {
  res.set("Cache-Control", "no-store");
  return res.json({ user: toPublicUser(req.user) });
});

export default router;
