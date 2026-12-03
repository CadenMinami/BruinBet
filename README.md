# BruinBet
A betting platform on UCLA events and activities with digital in game curency

# Architecture

<!-- [Gen AI Usage] Prompt:  I need to generate some diagrams using mermaid, I understand the overall architecture but am not too familiar with using mermaid can you help me. Here is some context: Our project, "BruinBet", has a React frontend that has pages and sends HTTP requests through api.js, which attaches the user's JWT token when they are loggin in. The Express backend will receive every request in index.js and pass it to the matching router, which runs the middleware that varifies the authentication and ensure the input is fully validated. PLacing bets and settling markets go through services that use transaction so the balcne changes and bet updates go all at once, atomically. The Mongoose models then read from and write to our databse which is a MongoDb Atlas, which return to React. Please help me generate the mermaid, and also flag anything I might have missed, or anyhting that you think needs changing. 
[GEn AI start]
[Gen AI usage] Evaluation: I think overall I understood the architecutre beforehand but some things that the AI brought to my attention is that thetoken is attached after they log in, and logging in is how they get the token i initally said that the token is attached when the logged in. Also I said every request goes through the login check which is not entirely true, some do not for example anyone can view the markets. The last two things are that the middleware checks who you are and the route checks the input, and server gets the data back first and then the server sends it back to React as JSON.
-->
```mermaid
flowchart LR
    subgraph Client["Client (React + Vite)"]
        Pages["Pages and components"]
        Auth["AuthProvider<br/>session state"]
        Api["api.js<br/>adds JWT to requests"]
        Pages --> Auth
        Pages --> Api
        Auth --> Api
    end

    subgraph Server["Server (Node + Express)"]
        App["index.js<br/>CORS, JSON parser, error handler"]
        Routes["Routers<br/>auth, markets, users, leaderboard"]
        MW["Auth middleware<br/>requireAuth, requireAdmin, optionalAuth"]
        Services["Services<br/>betting, settlement"]
        Models["Mongoose models<br/>User, Market, Bet, Comment"]
        App --> Routes
        Routes -->|"auth checks"| MW
        Routes -->|"place bet, settle"| Services
        Routes -->|"simple reads and writes"| Models
        MW -->|"load user"| Models
        Services -->|"transactions"| Models
    end

    Api -->|"HTTP /api (Vite proxy in dev)"| App
    Models --> DB[("MongoDB Atlas")]
```
<!-- [GenAI Use] LLM Response End -->