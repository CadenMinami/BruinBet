// sample users for npm run seed
// passwords are plain text here so we can log in for demo. seed.js hashes them
const users = [
    { username: "joebruin", email: "joebruin@ucla.edu", password: "GoBruins2026", isAdmin: false },
    /* [GenAI Use] Prompt: Make sample users for npm run seed with the fields our user model needs plus a 
    plain text password. ucla emails only. For the demo we need users and an admin to settle. Heres the 
    first user as an example: 
    { username: "joebruin", email: "joebruin@ucla.edu", password: "GoBruins2026", isAdmin: false },
    (attached design doc/user stories as an attachment)
    [GenAI Use] Reflection: I got many more users than needed for a simple demo, so I only copied over
    what was necessary for the demo run. I ran npm run seed and logged in as joebruin and the admin to check.
    [GenAI Use] LLM Response Start*/
    { username: "josiebruin", email: "josiebruin@ucla.edu", password: "GoBruins2026", isAdmin: false },
    { username: "pauleyfan", email: "pauleyfan@ucla.edu", password: "GoBruins2026", isAdmin: false },
    { username: "bcoins_admin", email: "bcoins.admin@ucla.edu", password: "AdminBruin2026", isAdmin: true },
    //[GenAi Use] LLM Response End
];

export default users;
