import { test, expect, Page } from '@playwright/test';

async function signInAs(page: Page, accountLabel: RegExp) {
  await expect(page.getByText(/Demo Credentials/i)).toBeVisible();
  await page.getByRole('button', { name: accountLabel }).click();
  await page.getByRole('button', { name: /^Sign In$/i }).click();
}

test.describe('DeskOps Main User Journey (NFR-10, AC-1.3)', () => {
  test('Resident creates request -> Admin triages & assigns -> Technician progresses & resolves -> Resident closes', async ({ page }) => {
    await page.goto('/');

    // 1. Sign in as Resident & create a maintenance request
    await signInAs(page, /Rachel Resident/i);
    await expect(page.getByText(/Maintenance Requests/i)).toBeVisible();

    await page.getByRole('button', { name: /New Request/i }).click();
    const ticketTitle = `E2E Leaking tap ${Date.now()}`;
    await page.getByLabel(/Request Title/i).fill(ticketTitle);
    await page.getByLabel(/Description/i).fill('Automated Playwright journey test request.');
    await page.getByRole('button', { name: /Submit Request/i }).click();

    await expect(page.getByText(ticketTitle)).toBeVisible();
    await page.getByRole('button', { name: /Sign Out/i }).click();

    // 2. Sign in as Admin -> Triage & Assign to Bob Technician
    await signInAs(page, /Alice Admin/i);
    await expect(page.getByText(/Service Desk & Triage/i)).toBeVisible();

    const ticketRow = page.locator('tr', { hasText: ticketTitle });
    await expect(ticketRow).toBeVisible();
    await ticketRow.getByRole('button', { name: /^Triage$/i }).click();
    await page.getByRole('button', { name: /Confirm Triage/i }).click();

    await ticketRow.getByRole('button', { name: /^Assign$/i }).click();
    await page.getByRole('button', { name: /Bob Technician/i }).click();
    await page.getByRole('button', { name: /Confirm Assignment/i }).click();
    await page.getByRole('button', { name: /Sign Out/i }).click();

    // 3. Sign in as Technician -> Start Work -> Resolve
    await signInAs(page, /Bob Technician/i);
    const techRow = page.locator('tr', { hasText: ticketTitle });
    await expect(techRow).toBeVisible();
    await techRow.getByRole('button', { name: /Start Work/i }).click();
    await techRow.getByRole('button', { name: /^Resolve$/i }).click();
    await page.getByRole('button', { name: /Confirm Resolution/i }).click();
    await page.getByRole('button', { name: /Sign Out/i }).click();

    // 4. Sign back in as Resident -> Approve & Close
    await signInAs(page, /Rachel Resident/i);
    const resRow = page.locator('tr', { hasText: ticketTitle });
    await expect(resRow).toBeVisible();
    await resRow.getByRole('button', { name: /Approve & Close/i }).click();
    await expect(resRow.getByText(/Closed/i)).toBeVisible();
  });
});
