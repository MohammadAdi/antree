import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const origin = new URL(process.env.ANTREE_FRONTEND_TEST_URL ?? 'http://127.0.0.1:3022').origin;
if (!['127.0.0.1', 'localhost', '[::1]'].includes(new URL(origin).hostname)) {
  throw new Error('Run this smoke test against a synthetic loopback frontend.');
}
const password = process.env.ANTREE_STAFF_TEST_PASSWORD;
if (!password) throw new Error('Set the synthetic ANTREE_STAFF_TEST_PASSWORD.');
const { chromium } = await import(process.env.ANTREE_PLAYWRIGHT_MODULE ?? 'playwright');
const tenant = '10000000-0000-4000-8000-000000000001';
const branch = '20000000-0000-4000-8000-000000000001';
const scope = new URLSearchParams({ tenant, branch });
const browser = await chromium.launch({ executablePath: process.env.ANTREE_CHROMIUM_EXECUTABLE });

async function signIn(page, email) {
  await page.goto(origin + '/admin');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Kata sandi').fill(password);
  await page.getByRole('button', { name: 'Masuk', exact: true }).click();
}

try {
  const desktop = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await signIn(desktop, 'owner@example.invalid');
  await desktop.getByText('Tiket diterbitkan', { exact: true }).waitFor();
  assert.equal(await desktop.getByText('Data simulasi', { exact: true }).count(), 0);
  assert.equal(await desktop.getByRole('button', { name: 'Ambil Antrean' }).count(), 0);
  assert.equal(await desktop.getByRole('button', { name: 'Menu', exact: true }).count(), 0);
  await desktop.getByRole('button', { name: 'Ciutkan sidebar' }).click();
  await desktop.getByRole('button', { name: 'Buka sidebar' }).click();
  await desktop.getByLabel('Filter cabang').selectOption(branch);
  await desktop.getByRole('heading', { name: 'Ringkasan cabang' }).waitFor();
  await desktop.getByLabel('Dari tanggal').fill('2099-12-31');
  await desktop.getByRole('alert').getByText('Pilih periode yang valid hingga 31 hari.').waitFor();
  let release;
  const delayed = new Promise((resolve) => { release = resolve; });
  await desktop.route('**/api/staff/owner/analytics?*', async (route) => {
    await delayed;
    await route.fulfill({ status: 503 });
  }, { times: 1 });
  await desktop.getByRole('button', { name: 'Hari ini' }).click();
  await desktop.getByText('Memuat analitik…').waitFor();
  release();
  await desktop.getByText('Analitik belum dapat dimuat.').waitFor();
  await desktop.getByRole('button', { name: 'Coba lagi' }).click();
  await desktop.getByText('Tiket diterbitkan', { exact: true }).waitFor();

  await desktop.setViewportSize({ width: 360, height: 780 });
  assert.equal(await desktop.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  await desktop.getByRole('button', { name: 'Menu', exact: true }).click();
  const drawer = desktop.getByRole('dialog', { name: 'Menu seluler' });
  await drawer.getByRole('button', { name: 'Profil Company' }).click();
  await desktop.getByRole('heading', { name: 'Profil Company' }).waitFor();
  assert.equal(await drawer.isVisible(), false);
  await desktop.getByLabel('Nama perusahaan').fill('Bank Sprint 2 Browser');
  await desktop.getByRole('button', { name: 'Simpan perubahan' }).click();
  await desktop.getByText('Profil perusahaan berhasil disimpan.').waitFor();
  await desktop.reload();
  await desktop.getByText('Bank Sprint 2 Browser', { exact: true }).filter({ visible: true }).waitFor();

  const admin = await browser.newPage();
  await signIn(admin, 'admin@example.invalid');
  await admin.getByRole('button', { name: 'Profil Cabang' }).click();
  await admin.getByLabel('Jam operasional').fill('');
  await admin.getByRole('button', { name: 'Simpan perubahan' }).click();
  await admin.getByText('Profil cabang berhasil disimpan.').waitFor();

  const customer = await browser.newPage({ viewport: { width: 360, height: 780 } });
  await customer.goto(origin + '/ambil?' + scope);
  await customer.getByText('Bank Sprint 2 Browser', { exact: true }).waitFor();
  await customer.getByRole('button', { name: 'Customer Service' }).waitFor();
  let originalRequest;
  await customer.route('**/api/tenants/**/branches/**/tickets', async (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    originalRequest = route.request().postDataJSON();
    const accepted = await route.fetch();
    assert.equal(accepted.status(), 201);
    await route.abort();
  }, { times: 1 });
  await customer.getByRole('button', { name: 'Teller' }).click();
  const retry = customer.getByRole('button', { name: 'Coba lagi · Teller' });
  await retry.waitFor();
  assert.equal(await customer.getByRole('button', { name: 'Customer Service' }).isDisabled(), true);
  const retryResponse = customer.waitForResponse((response) => response.url().endsWith('/tickets') && response.request().method() === 'POST');
  await retry.click();
  const duplicate = await retryResponse;
  assert.equal(duplicate.status(), 200);
  assert.deepEqual(duplicate.request().postDataJSON(), originalRequest);
  await customer.getByText('Nomor antrean berhasil diambil.').waitFor();
  const link = customer.getByRole('link', { name: /Buka status tiket B-/ });
  const href = await link.getAttribute('href');
  assert.equal(new URL(href).searchParams.get('branch'), branch);
  await customer.getByText('Waktu kedatangan').waitFor();
  assert.equal(await customer.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  const tracking = await browser.newPage();
  await tracking.goto(href);
  await tracking.getByRole('heading', { name: 'Status antrean' }).waitFor();
  await tracking.getByText(/^B-\d+$/).waitFor();
  assert.equal(await tracking.getByRole('button', { name: 'Teller' }).count(), 0);
  const display = await browser.newPage();
  await display.goto(origin + '/layar?' + scope);
  await display.getByText('Bank Sprint 2 Browser', { exact: true }).waitFor();
  await display.getByRole('heading', { name: 'Sedang dipanggil' }).waitFor();
  async function post(request, path, data) {
    const csrf = await (await request.get(origin + '/api/staff/antiforgery')).json();
    return request.post(origin + '/api/staff/' + path, { headers: { 'X-CSRF-TOKEN': csrf.requestToken }, data });
  }
  const first = await (await admin.request.get(origin + '/api/staff/admin/configuration')).json();
  const counter = first.counters.find(({ name }) => name === 'Loket Teller');
  const email = `e2e-${randomUUID()}@example.invalid`;
  const invite = await post(admin.request, 'admin/operators', { email, counterId: counter.id });
  assert.equal(invite.status(), 201);
  const { activationToken: token } = await invite.json();
  const operator = await browser.newPage();
  const activated = await post(operator.request, 'activate', { token, password: password });
  assert.equal(activated.status(), 204);
  const signedIn = await post(operator.request, 'sign-in', { email, password: password });
  assert.equal(signedIn.status(), 200);
  const ticketId = new URL(href).searchParams.get('ticket');
  let reached = false;
  for (let count = 0; count < 15; count++) {
    const called = await post(operator.request, 'operator/counter/call-next', { requestId: randomUUID() });
    assert.equal(called.status(), 200);
    const ticket = await called.json();
    if (ticket.id === ticketId) {
      await tracking.getByText('Silakan menuju Loket Teller.', { exact: true }).waitFor({ timeout: 10000 });
      await display.getByText(ticket.number, { exact: true }).waitFor({ timeout: 10000 });
      reached = true;
    }
    const result = await post(operator.request, `operator/counter/tickets/${ticket.id}/complete`);
    assert.equal(result.status(), 200);
    if (reached) {
      await tracking.getByText('Terima kasih. Layanan Anda sudah selesai.').waitFor({ timeout: 10000 });
      break;
    }
  }
  assert.equal(reached, true);
  const single = await browser.newPage();
  const secondBranch = new URLSearchParams({ tenant, branch: '20000000-0000-4000-8000-000000000002' });
  await single.goto(origin + '/ambil?' + secondBranch);
  await single.getByRole('button', { name: 'Kemang Customer Service' }).waitFor();
  assert.equal(await single.getByRole('combobox').count(), 0);

  const mock = await browser.newPage();
  await mock.goto(origin + '/prototype/sprint-2');
  await mock.getByText('Data simulasi', { exact: true }).waitFor();
  console.log('Sprint 2 browser passed: responsive Owner dashboard and filters, saved Company and branch profiles, service selection, receipt, SignalR call and completion, QR tracking, branding, and simulation label.');
} finally {
  await browser.close();
}
