# BruinBet frontend

React screens for UCLA signup, login, account details, Portfolio, and admin market creation.

## Run locally

From the repository root, install dependencies:

```sh
npm ci --prefix server
npm ci --prefix client
```

Configure the backend's ignored `server/.env` with its MongoDB URI, JWT secret, and port 4000. Keep credentials out of Git. Start the server and client in separate terminals:

```sh
npm run dev --prefix server
```

```sh
npm run dev --prefix client
```

Open the local URL printed by Vite, normally http://localhost:5173. Vite forwards `/api` requests to the backend on port 4000. An optional `client/.env.local` can override `VITE_API_URL`; see `.env.example`. All `VITE_` values are public, so never put passwords or JWT signing secrets there.

## Authentication flow

- `/signup` validates the username, UCLA email domain, password length, and password confirmation. The server remains responsible for validation and password hashing. Email format validation does not verify ownership of that address.
- Signup accepts either `{ user }` or `{ token, user }`. When only a user is returned, the client logs in automatically. If that second request fails, it sends the person to login with an account-created message.
- Login stores the JWT under the existing browser storage key `token`. `/api/auth/me` verifies the session and supplies account data and the admin role, including after a refresh.
- Expired or rejected sessions return to login. Temporary connection/server errors offer retry without discarding an otherwise valid token. Logout is reflected across tabs.
- Logout removes the browser's credential; the backend does not revoke an already-issued JWT. It remains valid until its server-enforced expiry.
- `/account`, `/portfolio`, and `/admin/create` require login. The Markets home route (`/`) stays public. Admin navigation and the admin form also check the current user's role. Backend middleware independently enforces authorization.
- Protected API requests share the configured URL, Bearer header, and expired-session handling.

Portfolio and Admin Create retain the existing components and use the implemented backend handlers. The public Markets home retains its existing placeholder; building the markets list is separate work.

The existing `AuthContext` import, `login(token, user)`, `loading`, `refreshUser()`, and `api()` interfaces remain available. The forms use `signIn(email, password)`; both login paths verify `/auth/me` before showing protected content. Call `refreshUser()` after a balance-changing action to update the account and navigation.

## Checks

From the repository root:

```sh
npm run test --prefix client
npm run lint --prefix client
npm run build --prefix client
```

Install the test browser once, then run browser tests:

```sh
cd client
npx playwright install chromium
npm run test:e2e
```

Browser tests start a separate Vite server on port 5174 and mock the API; they do not create Atlas users or markets. They cover signup responses, invalid credentials, session restoration/expiry, logout across tabs, role guards, error recovery, and mobile forms.

For deployment, configure the host to serve `index.html` for application routes such as `/login` and `/portfolio`. Set the public API URL at build time if the API is hosted separately.
