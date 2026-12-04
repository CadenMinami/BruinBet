/* [GenAI Use] Prompt: Write 2 Playwright E2E tests for the 2 main user flows in 
our plan: 1: sign up, log in, bet, balance drops 2: admin creates a market, search
finds it, admin settles, winner gets paid. use the real server and seeded db 
and use our seeded logins for joebruin and admin. Also add a GitHub Actions workflow
that runs npm run test:e2e on every PR with a fresh seeded db.(attached user stories/designdoc/repo)
[GenAI Use] Reflection: I went through the code and believe it is correct and what I need. 
When I ran it against our atlas db, the admin test failed: it expected 100 bcoins but 
the page showed 1,100. I gave ai the error and it explained that right after logging in, 
the nav says "Checking session" until /auth/me answers, and login() only waited for the 
balance box to show up, so getBalance read the starting balance as 0. I changed that line to
wait until the box actually says B-Coins, and then npm run test:e2e passed, 26(haruto's 24 + these 2).
[GenAI Use] LLM Response Start*/
import { test, expect } from '@playwright/test'

// these use the real server + database, not a mocked api like auth.spec.js
// start the server and run `npm run seed` in server/ before npm run test:e2e

async function login(page, email, password) {
    await page.goto('/login')
    await page.getByLabel('UCLA email').fill(email)
    await page.getByLabel('Password', { exact: true }).fill(password)
    await page.getByRole('button', { name: 'Log in', exact: true }).click()
    // wait for the real balance, the nav says "Checking session…" until /auth/me answers
    await expect(page.locator('.header-balance')).toContainText('B-Coins')
}

async function getBalance(page) {
    const text = await page.locator('.header-balance').textContent()
    return Number(text.replace(/\D/g, ''))
}

test('sign up, log in, bet, balance drops', async ({ page }) => {
    const name = 'e2e' + Date.now()
    const email = name + '@ucla.edu'

    await page.goto('/signup')
    await page.getByLabel('Username', { exact: true }).fill(name)
    await page.getByLabel('UCLA email').fill(email)
    await page.getByLabel('Password', { exact: true }).fill('GoBruins2026')
    await page.getByLabel('Confirm password').fill('GoBruins2026')
    await page.getByRole('button', { name: 'Create account' }).click()
    await expect(page.locator('.header-balance')).toHaveText('1,000 B-Coins')

    await page.getByRole('button', { name: 'Log out' }).click()
    await login(page, email, 'GoBruins2026')

    // bet 100 on a seeded market that stays open (real games close on their real dates)
    await page.goto('/')
    await page.getByText('Which dining hall will serve orange chicken first this week?').click()
    await page.getByRole('button', { name: /^Feast at Rieber/ }).click()
    await page.getByLabel('Bet amount').fill('100')
    await page.getByRole('button', { name: 'Place bet' }).click()
    await expect(page.getByText('Bet placed.')).toBeVisible()
    await expect(page.locator('.header-balance')).toHaveText('900 B-Coins')
})

test('admin creates market, search finds it, admin settles, winner gets paid', async ({ page, browser }) => {
    // the market has to close before it can be settled, so this one waits up to 90s
    test.setTimeout(3 * 60 * 1000)

    // datetime-local only does minutes, so this closes 30-90s from now
    const closesAt = new Date(Date.now() + 90 * 1000)
    closesAt.setSeconds(0, 0)
    const closesAtInput = new Date(closesAt - closesAt.getTimezoneOffset() * 60 * 1000).toISOString().slice(0, 16)
    const question = 'E2E test market ' + Date.now()

    // admin creates the market (Yes/No at 2.0 by default)
    await login(page, 'bcoins.admin@ucla.edu', 'AdminBruin2026')
    await page.goto('/admin/create')
    await page.getByLabel('Question').fill(question)
    await page.getByLabel('Closes at').fill(closesAtInput)
    await page.getByRole('button', { name: 'Create market' }).click()
    await expect(page.getByText('Market created: ' + question)).toBeVisible()

    // seeded user finds it with search and bets 100 on Yes
    const userPage = await browser.newPage()
    await login(userPage, 'joebruin@ucla.edu', 'GoBruins2026')
    const startBalance = await getBalance(userPage)
    await userPage.goto('/')
    await userPage.getByLabel('Search markets').fill(question)
    await expect(userPage.locator('.market-list > li')).toHaveCount(1)
    await userPage.getByText(question).click()
    await userPage.getByRole('button', { name: /^Yes/ }).click()
    await userPage.getByLabel('Bet amount').fill('100')
    await userPage.getByRole('button', { name: 'Place bet' }).click()
    await expect(userPage.getByText('Bet placed.')).toBeVisible()

    // wait for it to close, then settle it from the admin's needs settling list
    await page.waitForTimeout(closesAt - Date.now() + 1000)
    await page.goto('/')
    await page.getByRole('link', { name: question }).click()
    await page.getByLabel('Winning outcome').selectOption('Yes')
    await page.getByRole('button', { name: 'Settle' }).click()
    await page.getByRole('button', { name: 'Yes, settle it' }).click()
    await expect(page.getByText('1 winning bet, 200 B-Coins paid out.')).toBeVisible()

    // winner paid 100 * 2.0, so 100 more than before the bet
    await userPage.reload()
    await expect(userPage.locator('.header-balance')).toHaveText((startBalance + 100).toLocaleString('en-US') + ' B-Coins')
})
//[GenAI Use] LLM Response End
