# BruinBet frontend

BruinBet is a betting app where users place bets on UCLA-related events using virtual B-Coins, with no real money involved.

- **Markets** lets you browse open markets, search by keyword, and filter by category, such as sports or dining.
- **Account** shows your balance and betting stats. You can also change your username there.
- **Portfolio** shows your open and closed bets.
- **Leaderboard** shows rankings by balance and monthly results.

## Run locally

From the repository root, install the server and client dependencies:

```sh
npm ci --prefix server
npm ci --prefix client
```

Use [the server environment example](../server/.env.example) to set up `server/.env` with your MongoDB URI, JWT secret, and port `4000`. Keep that file out of Git.

Start the server in one terminal:

```sh
npm run dev --prefix server
```

Start the frontend in another terminal:

```sh
npm run dev --prefix client
```

Open the URL Vite prints, usually [http://localhost:5173](http://localhost:5173). Vite forwards `/api` requests to the server on port `4000`. If you need to use a different API URL, see [the frontend environment example](.env.example). Values that start with `VITE_` are public.

## Authentication

Signup checks the username, UCLA email format, and password. The backend validates the request and hashes the password. The email format check does not verify ownership of the address.

The frontend saves the login token in browser storage and calls `/api/auth/me` to restore the session after a refresh. If the session expires, the app sends the user back to login. A temporary server error lets them retry.

Markets and Leaderboard are public. Account and Portfolio require sign-in. Creating a market requires an admin account, and the server checks that role before accepting the request.

## Checks

From the repository root:

```sh
npm run test --prefix client
npm run lint --prefix client
npm run build --prefix client
npm test --prefix server
```

To run the browser tests:

```sh
cd client
npx playwright install chromium
npm run test:e2e
```

The browser tests use mock API responses and run on port `5174`. They cover signup, login, session expiration, betting stats, and username editing. The server test sends an HTTP request to the username route and checks that a name that is too short after trimming is rejected before a database write.

For deployment, configure the frontend host to serve `index.html` for app routes like `/login` and `/portfolio`. Set `VITE_API_URL` at build time if the API is hosted separately.
