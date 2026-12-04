# BruinBet

BruinBet is a betting app for UCLA-related events. Users make predictions with virtual B-Coins, with no real money involved. Browse and search open markets, view your balance and stats on Account, and track your bets in Portfolio.

## Run locally

You’ll need Node.js, npm, and access to a MongoDB development database. The install commands were verified with Node.js 26.0.0 and npm 11.12.1. To place or settle bets, use a MongoDB deployment that supports transactions, such as an Atlas replica set.

From the BruinBet folder, install the server and client dependencies:

```sh
npm ci --prefix server
npm ci --prefix client
```

Use [`server/.env.example`](server/.env.example) to create `server/.env`. Set `MONGODB_URI` to your development database connection string, set `JWT_SECRET` to a private signing secret of at least 32 bytes, and use `PORT=4000`. Keep `server/.env` out of Git.

Start the backend in one Terminal tab:

```sh
npm run dev --prefix server
```

From the same BruinBet folder, start the frontend in another tab:

```sh
npm run dev --prefix client
```

Open the URL printed by Vite, usually [http://localhost:5173](http://localhost:5173). If that port is already in use, Vite may pick another one. Open **Markets** to check that the frontend can reach the backend. If the database has no open markets, the page shows an empty list.

Verified from a fresh clone: both installs succeeded, both servers started, and the Markets API responded through the frontend. Vite used port `5174` because `5173` was already in use.

For test commands and more frontend details, see the [frontend README](client/README.md).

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


<!-- [Genai] Prompt: Help create a UML Diagram in mermaid, here is what I need: I need a user, markets, bets. It should include each classes attributes most should be public attributes with a +, the only one I can think of that should be private is the password hash in the users. I want each of these classes to have all of their attributes for exmaple a bet would have their amounts and odds etc. I also want you to show the association between the different classes, the user should be associated with a bet because a user can place a bet, and it should be 1 to many as a single user can have one or many bets. I think I might be missing some stuff, but can you help me understand what I am missing and also help implement the code
[genai] Evaluation: I missed a  couple of the different classes that the AI helped me remember and add to our diagram. For example it put in: outcome, comment, bettingservice, and settlementServices, and also put in the respective associations, and compositions between all of them. I think I already had a decent grasp of association, composition, and dependency, but the AI just helped refresh my memory on the differnt symbols and why they are used. I can understand why the betting service is depedent on a bet and it creates it, and I understand how an outcome is part of the market class (composition). I also missed the two operations placeBet() and settleMarkets in their respective class, which is basically just a funciton that allows for the creation and settling of the markets.
[genai start]
-->

### Class diagram (UML)

```mermaid
classDiagram
    class User {
        +ObjectId _id
        +String username
        +String email
        -String passwordHash
        +Number balance
        +Boolean isAdmin
    }
    class Market {
        +ObjectId _id
        +String question
        +String category
        +Date closesAt
        +String status
        +Number winningOutcome
    }
    class Outcome {
        +String label
        +Number odds
    }
    class Bet {
        +ObjectId _id
        +Number outcomeIndex
        +Number amount
        +Number odds
        +Number potentialPayout
        +String result
    }
    class Comment {
        +ObjectId _id
        +String text
    }
    class BettingService {
        <<service>>
        +placeBet(userId, marketId, outcomeIndex, amount)
    }
    class SettlementService {
        <<service>>
        +settleMarket(marketId, winningOutcome)
    }

    User "1" -- "0..*" Market : creates
    User "1" -- "0..*" Bet : places
    User "1" -- "0..*" Comment : writes
    Market "1" -- "0..*" Bet : receives
    Market "1" -- "0..*" Comment : has
    Market "1" *-- "2..*" Outcome : contains
    BettingService ..> User : updates balance
    BettingService ..> Market : reads
    BettingService ..> Bet : creates
    SettlementService ..> User : credits winners
    SettlementService ..> Market : settles
    SettlementService ..> Bet : marks won or lost
```
<!-- gen ai stop -->
<!--[GenAi Use]prompt: Okay can you help me finsish the third diagram that I want to have, I want to create a UML sequence diagram in mermaid and i want them to be super easy to understand and follow. Help me make a diagram for placing a bet and settling a market and how the entire workflow runs. I already have a similar first diagram in the readme that has part of the workflow but not the whole thing. Basically in my head to place a bet a user first has to  pick an outcome that they choose which gets sent to the page, which is then sent to the server which checks the user login. it then validates that the user is okay, and subtracts coins and saves bet to the database, which then gets sent back to the server. Then an admin can settle the market by deciding which the winer is in the page and send to the server, and the server verifies admin status and sends to the database and the results then get sent back out to the user. Please make sure my logic is correct and help me fix anything that I might be misinterrepting or not understandin fully. Also explain everything that you did for me.  
[gen ai use] Evaluation: I think for the msot part my understanding of how it works was correct some things that I did not fully understand that the Ai helped me figure out was that picking onyl chagnes the page and shows the payment preview, but clicking place bet is what actually sends it. Servaral checks happen not just validating that they are a user, it validates their input that the market is open and hteir balance. The saving and subtracting coins happen in an atomic transaction so it happens at once, and finally the admin can settle only when the market is closed and only happen once. Additionalyl the Ai provided two diagrams as it thought it would be much simpler to understand as the betting and settling happens at different times, and in the diagram page is react, and server combines the routes, middleware and the esrvices. 
[gen ai use] start -->

### Sequence diagram (UML): bet, close, settle


### Sequence diagram (UML): placing a bet

```mermaid
sequenceDiagram
    autonumber
    actor S as Student
    participant R as React
    participant E as Server
    participant D as MongoDB

    S->>R: Pick outcome, enter amount
    R-->>S: Show payout preview
    S->>R: Click Place bet
    R->>E: Send bet with JWT
    E->>E: Check login, input, and closing time
    alt Login, input, and market are OK, and balance is enough
        E->>D: Subtract coins and save bet
        Note over E,D: One transaction, balance checked as coins are subtracted
        E-->>R: Bet and new balance
        R-->>S: Show confirmation
    else Any check fails
        E-->>R: Error, nothing changes
        R-->>S: Show error
    end
```

### Sequence diagram (UML): settling a market

```mermaid
sequenceDiagram
    autonumber
    actor A as Admin
    participant R as React
    participant E as Server
    participant D as MongoDB

    Note over A,D: Market closes when closesAt passes, no job runs
    A->>R: Pick winner and confirm
    R->>E: Send winning outcome with JWT
    E->>E: Check admin and input
    alt Admin and input are OK, market is closed and unsettled
        E->>D: Mark settled, update bets, pay winners
        Note over E,D: One transaction, so winners are paid once
        E-->>R: Winners and total paid
        R-->>A: Show result
    else Any check fails
        E-->>R: Error, nothing changes
        R-->>A: Show error
    end
```
<!--[gen ai use] end -->

# Demo

<!-- [GenAI Use] Demo script was ai generated, all information is relevant. -->

One full loop in about 5 minutes: log in, bet, comment, the market closes, the admin settles, balances update.
It's the bet, close and settle flow from the sequence diagrams above.

### Before the demo (~5 min before)

1. In `server/.env`, change the db name in `MONGODB_URI` to `bruinbet_demo`. The seed wipes whatever db it points to, so only use this one for the demo.
2. Start the server and the client in two terminals:
   ```
   cd server
   npm run dev
   ```
   ```
   cd client
   npm run dev
   ```
3. Reseed so the balances and the demo markets are fresh:
   ```
   cd server
   npm run seed -- 5
   ```
   The number is how many minutes until the two demo markets close (default is 10). For a shorter demo, use
   `npm run seed -- 1` or `npm run seed -- 2`. Then open both browser windows before seeding and go straight to
   step 1 after it, since nobody can bet once the market closes. Write down the closing time it prints.
4. Open two browser windows: a normal one for the user and a private one for the admin. In the private one, log in as the admin.

### Logins

| Role | Email | Password |
|---|---|---|
| User | joebruin@ucla.edu | GoBruins2026 |
| User | josiebruin@ucla.edu | GoBruins2026 |
| Admin | bcoins.admin@ucla.edu | AdminBruin2026 |

### Steps

| # | Do this | You should see |
|---|---|---|
| 1 | Log in as **joebruin** | **1,060 B-Coins** in the nav. **Portfolio** has 2 bets in play and 4 settled (3 won, 1 lost) |
| 2 | Click **Markets**, pick **Dining** and search "De Neve" | The chicken tenders market |
| 3 | Open it, pick **Yes**, enter **100** and click **Place bet** | **Max payout 200** before you click, then **960 B-Coins** |
| 4 | At the bottom of the market, post "easy money on yes" | The comment with joebruin's name |
| 5 | Click **Portfolio** | The bet under **OPEN** as **pending** |
| 6 | *(Optional)* Log in as **josiebruin** and bet 100 on **No** | **900 B-Coins** |
| 7 | After the closing time, refresh **Markets** | The market is gone from the open list, so no more bets |
| 8 | Switch to the admin window (you can show **Create market** here too) | The market under **Needs settling** on the Markets page |
| 9 | Click it, pick **Yes** as the winning outcome, click **Settle**, then **Yes, settle it** | "1 winning bet, 200 B-Coins paid out." |
| 10 | Go back to joebruin and refresh | **1,160 B-Coins**, #1 on the **Leaderboard**, and the bet says **won** under **CLOSED** in Portfolio. josiebruin stays at **900** with **lost** |

Logged-out visitors can read comments but get a "Log in" link instead of the comment box.

<details>
<summary><b>If something breaks</b></summary>

- **Market closed before we bet:** reseed with a bigger number, like `npm run seed -- 10`, or use another market (the rest close in days).
- **No settle panel, or the market isn't under Needs settling:** it hasn't closed yet. Wait until the closing time the seed printed.
- **Balances are off from practice runs:** run `npm run seed` again. It resets everything.
- If a part doesn't work, demo what does and say what's left. Don't fake it.

</details>