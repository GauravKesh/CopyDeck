/**
 * Real Chromium E2E smoke test for CopyDeck MV3 extension.
 * Run in CI via: npx playwright install chromium && node tests/e2e/extension.e2e.mjs
 */
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT = path.resolve('.');

function startFixtureServer() {
  const html = `<!doctype html>
  <html><head><title>Senior Engineer at TestCorp</title></head>
  <body>
    <form id="appForm">
      <label for="f-name">Full Name</label>
      <input id="f-name" name="fullName" type="text" />
      <label for="f-email">Email Address</label>
      <input id="f-email" name="email" type="email" />
      <label for="f-phone">Phone</label>
      <input id="f-phone" name="phone" type="tel" />
      <label for="f-country">Country</label>
      <select id="f-country" name="country">
        <option value="">Select Country</option>
        <option value="IN">India</option>
        <option value="US">United States</option>
      </select>
    </form>
  </body></html>`;
  const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}/` });
    });
  });
}

async function main() {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'copydeck-e2e-'));
  const fixture = await startFixtureServer();
  const context = await chromium.launchPersistentContext(userDataDir, {
    headless: false,
    args: [
      '--headless=new',
      `--disable-extensions-except=${ROOT}`,
      `--load-extension=${ROOT}`,
      '--no-sandbox'
    ]
  });

  try {
    let [sw] = context.serviceWorkers();
    if (!sw) {
      sw = await context.waitForEvent('serviceworker', { timeout: 10000 });
    }
    const extId = new URL(sw.url()).host;

    const extPage = await context.newPage();
    await extPage.goto(`chrome-extension://${extId}/src/popup.html?full=1&mode=edit`);
    await extPage.waitForSelector('#loadSampleBtn');

    // 1. Load Sample Data & verify Full-Mode Edit Search Bar filters cleanly
    await extPage.click('#loadSampleBtn');
    await extPage.waitForSelector('#searchInput');
    await extPage.fill('#searchInput', 'India');
    const hiddenExp = await extPage.locator('#sec-experience').evaluate((el) =>
      el.classList.contains('edit-search-hidden')
    );
    assert.equal(hiddenExp, true);
    await extPage.click('#clearSearchBtn');

    // 2. Create Custom Section & add item, verify it saves and indexes
    await extPage.click('#addCustomSectionBtn');
    await extPage.fill('#appDialogInput', 'Awards');
    await extPage.click('#appDialogConfirmBtn');
    const customSecCard = extPage.locator('#extraSectionsList .subcard').first();
    const labelInput = customSecCard.locator('input[placeholder*="Field"]').first();
    const valueInput = customSecCard.locator('input[placeholder*="Value"]').first();
    await labelInput.fill('ETHIndia Winner');
    await valueInput.fill('First Prize 2026');
    await extPage.waitForTimeout(350);

    // Switch to Index and verify custom section is indexed
    await extPage.click('#tabIndexBtn');
    const bodyText = await extPage.locator('#indexList').innerText();
    assert.ok(bodyText.includes('ETHIndia Winner'));
    assert.ok(bodyText.includes('First Prize 2026'));

    // 3. Verify Undo toast works on Applied Tracker removal
    await extPage.click('#tabAppliedBtn');
    await extPage.fill('#appliedCompanyInput', 'Acme');
    await extPage.click('#appliedAddForm button[type="submit"]');
    await extPage.waitForSelector('#appliedList .applied-card');
    await extPage.click('#appliedList .applied-card .btn-danger');
    await extPage.waitForSelector('#toastActionBtn:not(.hidden)');
    await extPage.click('#toastActionBtn');
    const countAfterUndo = await extPage.locator('#appliedList .applied-card').count();
    assert.equal(countAfterUndo, 1);

    // 4. Verify help modal (?) opens cleanly
    await extPage.click('#openHelpBtn');
    const helpVisible = await extPage.locator('#helpModalBackdrop').evaluate((el) =>
      !el.classList.contains('hidden')
    );
    assert.equal(helpVisible, true);

    // 5. Verify fixture webpage serves cleanly
    const formPage = await context.newPage();
    await formPage.goto(fixture.url);
    assert.equal(await formPage.locator('#f-name').count(), 1);

    console.log('CopyDeck Chromium E2E test passed cleanly!');
  } finally {
    await context.close();
    fixture.server.close();
    fs.rmSync(userDataDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
