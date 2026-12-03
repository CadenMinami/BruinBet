import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import express from "express";
import jwt from "jsonwebtoken";

import User from "../src/models/User.js";
import users from "../src/routes/users.js";

// [GenAI Use] Prompt: my teammate said this "Nice Job! tiny fix i saw that should be fixed before merging, essentially the length check runs before the trim which is something you should look at before merging. Also the playwrite tests mock the api so they cant catch this one, a check for a name thats too short after trimming mogiht help" but i wasn't sure where I was looking at, can you help me solve the problem?
// [GenAI Use] LLM Response Start
test("PATCH /api/users/me rejects a username that is too short after trimming", async (t) => {
    const secret = "local-test-secret-not-used-outside-this-test";
    const previousSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = secret;
    t.after(() => {
        if (previousSecret === undefined) delete process.env.JWT_SECRET;
        else process.env.JWT_SECRET = previousSecret;
    });

    const userId = "aaaaaaaaaaaaaaaaaaaaaaaa";
    t.mock.method(User, "findById", () => ({
        select: async () => ({ _id: userId }),
    }));
    const updateUser = t.mock.method(User, "findByIdAndUpdate", async () => ({
        _id: userId,
        username: "ab",
    }));
    const token = jwt.sign({}, secret, {
        subject: userId,
        issuer: "bruinbet-api",
        audience: "bruinbet-client",
        expiresIn: "1h",
    });

    const app = express();
    app.use(express.json());
    app.use("/api/users", users);
    const server = app.listen(0, "127.0.0.1");
    t.after(() => new Promise((resolve) => server.close(resolve)));
    await once(server, "listening");

    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/users/me`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ username: "  ab  " }),
    });

    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { error: "Username must be 3-30 characters." });
    assert.equal(updateUser.mock.callCount(), 0);
});
// [GenAI Use] LLM Response End
// [GenAI Use] Reflection: The browser tests simulate the API response. This test sends an HTTP request to the real Express route and simulates only the database calls, so it can check which response the server sends and whether it attempts to save the username.
