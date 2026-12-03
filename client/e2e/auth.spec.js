import { test, expect } from '@playwright/test'

const credentials = { email: 'bruin_test@ucla.edu', password: 'DemoOnly123!' }
const regularUser = { id: 'aaaaaaaaaaaaaaaaaaaaaaaa', username: 'bruin_test', email: credentials.email, balance: 1000, isAdmin: false }
const token = (seconds = 3600) => ['header', Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + seconds, sub: regularUser.id })).toString('base64url'), 'test-signature'].join('.')

const sampleMarket = {
  _id: 'bbbbbbbbbbbbbbbbbbbbbbbb',
  question: 'Will De Neve serve chicken tenders at dinner tonight?',
  category: 'Dining',
  outcomes: [{ label: 'Yes', odds: 2 }, { label: 'No', odds: 2 }],
  closesAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
  status: 'open',
  winningOutcome: null,
}

async function api(page, overrides = {}) {
  const state = { user: { ...regularUser }, token: token(), meStatus: 200, signupStatus: 201, signupToken: false, loginStatus: 200, betsStatus: 200, markets: [sampleMarket], ...overrides }
  const calls = []
  await page.context().route('**/api/**', async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    calls.push({ path, method: request.method(), body: request.postDataJSON(), authorization: request.headers().authorization })
    let status = 200
    let data
    if (path === '/api/auth/login') {
      status = state.loginStatus
      data = status === 200 && request.postDataJSON().password === credentials.password
        ? { user: state.user, token: state.token }
        : { error: 'Invalid email or password.' }
      if (!data.token && status === 200) status = 401
    } else if (path === '/api/auth/signup') {
      status = state.signupStatus
      data = status === 201
        ? { user: state.user, ...(state.signupToken ? { token: state.token } : {}) }
        : { error: 'Username or email is already registered.' }
    // [GenAI Use] Prompt: "help me mock the username update in Playwright. i want to test that saving changes the account heading after a refresh and that a name the server rejects stays in the input."
    // [GenAI Use] LLM Response Start
    } else if (path === '/api/users/me' && request.method() === 'PATCH') {
      status = overrides.usernameStatus ?? 200
      if (status === 200) state.user.username = request.postDataJSON().username.trim()
      data = status === 200 ? { user: state.user } : { error: 'Username is already taken.' }
    // [GenAI Use] LLM Response End
    } else if (path === '/api/auth/me') {
      status = state.meStatus
      data = status === 200 ? { user: state.user } : { error: status === 401 ? 'Invalid or expired token.' : 'Service temporarily unavailable.' }
    } else if (path === '/api/users/me/bets') {
      status = state.betsStatus
      data = status === 200 ? { bets: [] } : { error: 'Unavailable' }
    } else if (path === '/api/markets' && request.method() === 'GET') {
      // fake market list. POST still falls thru to 501 for the admin form test
      data = { markets: state.markets }
    } else {
      status = 501
      data = { todo: true }
    }
    await route.fulfill({ status, json: data })
  })
  return { state, calls }
}

async function login(page) {
  await page.getByLabel('UCLA email').fill(credentials.email)
  await page.getByLabel('Password', { exact: true }).fill(credentials.password)
  await page.getByRole('button', { name: 'Log in', exact: true }).click()
}

// [GenAI Use] LLM Response Start
test('saving a username updates the Account heading and survives a reload', async ({ page }) => {
  const { state, calls } = await api(page)
  await page.addInitScript((value) => localStorage.setItem('token', value), state.token)
  await page.goto('/account')
  await page.getByLabel('New username').fill('  bruin_updated  ')
  await page.getByRole('button', { name: 'Save username' }).click()
  await expect(page.getByRole('status')).toHaveText('Username updated.')
  await expect(page.getByRole('heading', { name: 'bruin_updated' })).toBeVisible()
  expect(calls.find((call) => call.method === 'PATCH')).toMatchObject({
    path: '/api/users/me',
    body: { username: '  bruin_updated  ' },
    authorization: 'Bearer ' + state.token,
  })
  await page.reload()
  await expect(page.getByRole('heading', { name: 'bruin_updated' })).toBeVisible()
})

test('a rejected username leaves the draft and existing profile visible', async ({ page }) => {
  const { state } = await api(page, { usernameStatus: 409 })
  await page.addInitScript((value) => localStorage.setItem('token', value), state.token)
  await page.goto('/account')
  const username = page.getByLabel('New username')
  await username.fill('taken_name')
  await page.getByRole('button', { name: 'Save username' }).click()
  await expect(page.getByRole('alert')).toHaveText('Username is already taken.')
  await expect(username).toHaveValue('taken_name')
  await expect(page.getByRole('heading', { name: regularUser.username })).toBeVisible()
})
// [GenAI Use] LLM Response End
// [GenAI Use] Reflection: i learned that the tests can check both the request the browser sends and what the user sees. in the success case the mock keeps the saved name for the reload. in the error case the heading keeps the old name and the input keeps the draft.

async function signup(page) {
  await page.getByLabel('Username', { exact: true }).fill(regularUser.username)
  await page.getByLabel('UCLA email').fill(credentials.email)
  await page.getByLabel('Password', { exact: true }).fill(credentials.password)
  await page.getByLabel('Confirm password').fill(credentials.password)
}

test('signed-out visitors can browse markets', async ({ page }) => {
  const { calls } = await api(page)
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Markets', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: /De Neve serve chicken tenders/ })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Log in', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Account', exact: true })).toHaveCount(0)
  // signed out = only the markets list gets fetched, no token sent
  expect(calls.map((c) => c.path)).toEqual(['/api/markets'])
  expect(calls[0].authorization).toBeUndefined()
})

test('login returns to a protected destination, restores on refresh, and logs out', async ({ page }) => {
  await api(page)
  await page.goto('/portfolio')
  await expect(page).toHaveURL(/\/login$/)
  await login(page)
  await expect(page).toHaveURL(/\/portfolio$/)
  await expect(page.getByText('No bets yet. Go pick a market!')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Log out' })).toBeVisible()
  // Put a protected page in browser history before testing Back after logout.
  await page.getByRole('link', { name: 'Account', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'bruin_test' })).toBeVisible()
  await page.getByRole('link', { name: 'Portfolio', exact: true }).click()
  await expect(page).toHaveURL(/\/portfolio$/)
  await page.getByRole('button', { name: 'Log out' }).click()
  await expect(page).toHaveURL(/\/login$/)
  expect(await page.evaluate(() => localStorage.getItem('token'))).toBeNull()
  await page.goBack()
  await expect(page).toHaveURL(/\/login$/)
})

test('incorrect password stays on login without storing a token', async ({ page }) => {
  await api(page)
  await page.goto('/login')
  await page.getByLabel('UCLA email').fill(credentials.email)
  await page.getByLabel('Password', { exact: true }).fill('WrongPassword123!')
  await page.getByRole('button', { name: 'Log in', exact: true }).click()
  await expect(page.getByRole('alert')).toHaveText('Invalid email or password.')
  expect(await page.evaluate(() => localStorage.getItem('token'))).toBeNull()
})

test('login and logout work when browser storage rejects writes', async ({ page }) => {
  await api(page)
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => { throw new DOMException('Storage full', 'QuotaExceededError') }
    Storage.prototype.removeItem = () => { throw new DOMException('Storage unavailable', 'SecurityError') }
  })
  await page.goto('/login')
  await login(page)
  await expect(page.getByRole('heading', { name: 'bruin_test' })).toBeVisible()
  await page.getByRole('button', { name: 'Log out' }).click()
  await expect(page).toHaveURL(/\/login$/)
})

for (const signupToken of [false, true]) {
  test('signup works when signup ' + (signupToken ? 'returns a token' : 'returns only a user'), async ({ page }) => {
    const { calls } = await api(page, { signupToken })
    await page.goto('/signup')
    await signup(page)
    await page.getByRole('button', { name: 'Create account', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'bruin_test' })).toBeVisible()
    await expect(page.locator('.balance-number')).toContainText('1,000')
    expect(calls.filter((call) => call.path === '/api/auth/login')).toHaveLength(signupToken ? 0 : 1)
    expect(calls.filter((call) => call.path === '/api/auth/signup')).toHaveLength(1)
  })
}

test('signup rejects wrong domains and mismatched passwords before submitting', async ({ page }) => {
  const { calls } = await api(page)
  await page.goto('/signup')
  await signup(page)
  await page.getByLabel('UCLA email').fill('user@ucla.edu.example.com')
  await page.getByRole('button', { name: 'Create account', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Use your @ucla.edu')
  await page.getByLabel('UCLA email').fill(credentials.email)
  await page.getByLabel('Confirm password').fill('DifferentPassword')
  await page.getByRole('button', { name: 'Create account', exact: true }).click()
  await expect(page.getByRole('alert')).toHaveText('Your passwords do not match.')
  expect(calls).toHaveLength(0)
})

test('duplicate signup shows the backend error', async ({ page }) => {
  await api(page, { signupStatus: 409 })
  await page.goto('/signup')
  await signup(page)
  await page.getByRole('button', { name: 'Create account', exact: true }).click()
  await expect(page.getByRole('alert')).toHaveText('Username or email is already registered.')
})

test('successful signup with a failed automatic login directs to login', async ({ page }) => {
  const { calls } = await api(page, { loginStatus: 503 })
  await page.goto('/signup')
  await signup(page)
  await page.getByRole('button', { name: 'Create account', exact: true }).click()
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('status')).toHaveText('Your account was created. Log in to continue.')
  await expect(page.getByLabel('UCLA email')).toHaveValue(credentials.email)
  expect(calls.filter((call) => call.path === '/api/auth/signup')).toHaveLength(1)
})

test('expired stored sessions are cleared before protected content is rendered', async ({ page }) => {
  await api(page)
  await page.addInitScript((value) => localStorage.setItem('token', value), token(-10))
  await page.goto('/account')
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('status')).toContainText('Your session expired')
  expect(await page.evaluate(() => localStorage.getItem('token'))).toBeNull()
})

test('a rejected token redirects to login and clears the stored session', async ({ page }) => {
  await api(page, { meStatus: 401 })
  await page.addInitScript((value) => localStorage.setItem('token', value), token())
  await page.goto('/account')
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('status')).toContainText('Your session expired')
  expect(await page.evaluate(() => localStorage.getItem('token'))).toBeNull()
})

test('temporary account-fetch failure keeps the token and can be retried', async ({ page }) => {
  const { state } = await api(page, { meStatus: 503 })
  await page.addInitScript((value) => localStorage.setItem('token', value), state.token)
  await page.goto('/account')
  await expect(page.getByRole('alert')).toHaveText('Service temporarily unavailable.')
  expect(await page.evaluate(() => localStorage.getItem('token'))).toBe(state.token)
  state.meStatus = 200
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('heading', { name: 'bruin_test' })).toBeVisible()
})

test('protected API 401 redirects an existing session to login', async ({ page }) => {
  await api(page, { betsStatus: 401 })
  await page.goto('/login')
  await login(page)
  await page.getByRole('link', { name: 'Portfolio', exact: true }).click()
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('status')).toContainText('Your session expired')
})

test('regular users cannot open the admin form or see its navigation', async ({ page }) => {
  await api(page)
  await page.goto('/admin/create')
  await login(page)
  await expect(page.getByRole('heading', { name: 'This page is for admins.' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Create market', exact: true })).toHaveCount(0)
  await expect(page.getByLabel('Question', { exact: true })).toHaveCount(0)
})

test('admin form uses the current database role and the shared API', async ({ page }) => {
  const { state, calls } = await api(page, { user: { ...regularUser, isAdmin: true } })
  await page.goto('/login')
  await login(page)
  await page.getByRole('link', { name: 'Create market', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Create a market' })).toBeVisible()
  await page.getByLabel('Question', { exact: true }).fill('Will UCLA win this weekend?')
  await page.getByLabel('Closes at').fill('2099-12-31T18:00')
  await page.getByRole('button', { name: 'Create market', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('This feature is not available yet')
  expect(calls.find((call) => call.path === '/api/markets' && call.method === 'POST').authorization).toBe('Bearer ' + state.token)
  state.user.isAdmin = false
  await page.reload()
  await expect(page.getByRole('heading', { name: 'This page is for admins.' })).toBeVisible()
})

test('logout is reflected in another open tab', async ({ page, context }) => {
  await api(page)
  await page.goto('/login')
  await login(page)
  await expect(page.getByRole('heading', { name: 'bruin_test' })).toBeVisible()
  const other = await context.newPage()
  await other.goto('/account')
  await expect(other.getByRole('heading', { name: 'bruin_test' })).toBeVisible()
  await page.getByRole('button', { name: 'Log out' }).click()
  await expect(other).toHaveURL(/\/login$/)
})

test('session expiry signs the user out without another request', async ({ page }) => {
  await page.clock.install()
  await api(page, { token: token(30) })
  await page.goto('/login')
  await login(page)
  await expect(page.getByRole('heading', { name: 'bruin_test' })).toBeVisible()
  await page.clock.fastForward(31000)
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('status')).toContainText('Your session expired')
})

test('mobile forms fit the viewport and expose password visibility controls', async ({ page }) => {
  await api(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/signup')
  await signup(page)
  await page.getByRole('button', { name: 'Show password' }).click()
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('type', 'text')
  await page.getByRole('button', { name: 'Hide password' }).click()
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('type', 'password')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.getByRole('link', { name: 'Log in', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Welcome back, Bruin.' })).toBeVisible()
})

test('unavailable Portfolio API shows a friendly message instead of fake data', async ({ page }) => {
  await api(page, { betsStatus: 501 })
  await page.goto('/portfolio')
  await login(page)
  await expect(page.getByRole('alert')).toContainText('This feature is not available yet')
})
