import jwt from "jsonwebtoken";
import User from "../models/User.js";

const TOKEN_OPTIONS = {
  algorithms: ["HS256"],
  issuer: "bruinbet-api",
  audience: "bruinbet-client",
};

export async function requireAuth(req, res, next) {
  const authorization = req.get("Authorization") ?? "";
  const match = authorization.match(/^Bearer\s+(\S+)$/i);

  if (!match) {
    return res.status(401).json({ error: "A Bearer token is required." });
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret || Buffer.byteLength(jwtSecret, "utf8") < 32) {
    return res.status(500).json({ error: "Authentication is not configured." });
  }

  let payload;
  try {
    payload = jwt.verify(match[1], jwtSecret, TOKEN_OPTIONS);
  } catch {
    return res.status(401).json({ error: "Invalid or expired token." });
  }
  // [GenAI Use] Prompt: "I have jwt.verify working for protected routes and before I use sub to look up the user in MongoDB what should I check in the token? I'm confused. Can you explain what sub and exp mean and why I need to check them?"
  // [GenAI Use] LLM Response Start
  if (
    !payload ||
    typeof payload !== "object" ||
    typeof payload.sub !== "string" ||
    !/^[a-f0-9]{24}$/i.test(payload.sub) ||
    !Number.isFinite(payload.exp)
  ) {
    return res.status(401).json({ error: "Invalid or expired token." });
  }
  // [GenAI Use] LLM Response End
  // [GenAI Use] Reflection: "I learned that verifying a token and checking what is inside it are not the same steps. In this project sub is the user ID so I check that it looks like a MongoDB id before looking it up. My code checks that exp is present and numeric and jwt.verify checks whether that time has passed."

  // [GenAI Use] Prompt: "When i get the userid from the token how do I look up that specific account so the rest of the route can use it? I only want to load the fields the app needs including whether the user is an admin."
  // [GenAI Use] LLM Response Start
  try {
    const user = await User.findById(payload.sub)
      .select("_id username email balance isAdmin");

    if (!user) {
      return res.status(401).json({ error: "Invalid or expired token." });
    }

    req.user = user;
    req.userId = user._id.toString();
  } catch {
    return res.status(500).json({ error: "Unable to check your account. Please try again." });
  }
  // [GenAI Use] LLM Response End
  // [GenAI Use] Reflection: I tried /api/auth/me without a token and got 401, then i sent a valid token and got 200 with my test account details. That helped me see where req.user comes from, and the middleware looks up the account and puts it on the request so the route can use it.

  return next();
}

// public routes that show a bit more if you're logged in.
// a bad or old token just means you get the guest view, not a 401
export async function optionalAuth(req, res, next) {
  const match = (req.get("Authorization") ?? "").match(/^Bearer\s+(\S+)$/i);
  const jwtSecret = process.env.JWT_SECRET;
  if (!match || !jwtSecret) return next();

  try {
    const payload = jwt.verify(match[1], jwtSecret, TOKEN_OPTIONS);
    const user = await User.findById(payload.sub).select("_id username email balance isAdmin");
    if (user) {
      req.user = user;
      req.userId = user._id.toString();
    }
  } catch {
    // guest
  }
  return next();
}

export function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: "Authentication is required." });
  }

  if (req.user.isAdmin !== true) {
    return res.status(403).json({ error: "Admin access is required." });
  }

  return next();
}