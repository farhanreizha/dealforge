import { expect, test, type Page } from "@playwright/test";

const DELIVERABLE_TITLE = "Dedicated YouTube Walkthrough";

async function loginViaDemoLaunchpad(
  page: Page,
  roleName: "Creator" | "Brand Admin" | "Campaign Manager" | "Finance",
  expectedPath: RegExp
) {
  await page.goto("/login");
  const launchpad = page.locator("section", {
    has: page.getByRole("heading", {
      name: "Explore all 4 role perspectives",
    }),
  });
  await launchpad.getByRole("button", { name: new RegExp(roleName) }).click();
  await expect(page).toHaveURL(expectedPath);
}

async function switchDemoRole(
  page: Page,
  shortLabel: "Creator" | "Brand Admin" | "Manager" | "Finance",
  expectedPath: RegExp
) {
  const roleSwitcher = page.getByRole("group", { name: "Demo role switcher" });
  await roleSwitcher
    .getByRole("button", { name: shortLabel, exact: true })
    .click();
  await expect(page).toHaveURL(expectedPath);
}

async function openDealViaLink(page: Page, dealPath: string) {
  const link = page.locator(`a[href="${dealPath}"]`).first();
  await expect(link).toBeVisible();
  await link.click();
  await expect(page).toHaveURL(new RegExp(`${dealPath}$`));
}

test.describe("4-Role Sponsorship Deal Lifecycle E2E", () => {
  test("runs a deal from private draft pitch through lock, revisions, live verify, payout, exports, and public QR verification", async ({
    page,
    browser,
  }, testInfo) => {
    test.setTimeout(90_000);
    const runTag = `${Date.now().toString(36)}-${testInfo.repeatEachIndex + 1}`;
    const DEAL_TITLE = `E2E Full Lifecycle Sponsorship ${runTag}`;

    // 1. Creator creates a private draft pitch from Explore Campaigns
    await loginViaDemoLaunchpad(page, "Creator", /\/creator$/);

    const campaignCard = page.locator("article", {
      hasText: "Launch Cold Brew Focus Series Q1",
    });
    await campaignCard.getByRole("button", { name: "Submit Pitch" }).click();

    const pitchDialog = page.getByRole("dialog");
    await expect(pitchDialog).toBeVisible();
    await pitchDialog.locator("#pitch-title").fill(DEAL_TITLE);
    await pitchDialog
      .locator("#pitch-summary")
      .fill(
        "Dedicated 10-minute deep-work setup video with Cold Brew tasting and KINETIK20 promo code."
      );
    await pitchDialog.locator("#pitch-amount").fill("20000000");
    await pitchDialog.getByRole("button", { name: "Save as Draft" }).click();

    await expect(page).toHaveURL(/\/deals\/deal_[a-z0-9_]+$/i);
    const dealUrl = page.url();
    const dealPath = new URL(dealUrl).pathname;
    await expect(
      page.getByRole("heading", { name: new RegExp(DEAL_TITLE) })
    ).toBeVisible();

    // 2. Draft Privacy: Brand Admin cannot view another creator's private draft
    await switchDemoRole(page, "Brand Admin", /\/brand$/);
    await page.goto(dealUrl);
    await expect(
      page.getByRole("heading", { name: "Deal Room Not Found" })
    ).toBeVisible();

    // 3. Creator submits the draft pitch
    await loginViaDemoLaunchpad(page, "Creator", /\/creator$/);
    await openDealViaLink(page, dealPath);
    await page.getByRole("button", { name: "Submit Pitch" }).click();
    await expect(
      page.getByText("Pitch submitted with refreshed Media Kit snapshot.")
    ).toBeVisible();

    // 4. Brand Admin locks the deal -> auto-issues MoU PDF & public verification record
    await switchDemoRole(page, "Brand Admin", /\/brand$/);
    await openDealViaLink(page, dealPath);
    await expect(
      page.getByRole("heading", { name: "Pitch Review & Negotiation" })
    ).toBeVisible();
    await page.locator("#deal-lock-amount").fill("20000000");
    await page
      .getByRole("button", { name: "Approve & Lock Deal (Issue MoU)" })
      .click();

    await expect(page.getByText(/Deal locked! MoU MOU\/DF\//)).toBeVisible();

    const mouPdfLink = page
      .locator('a[href^="/api/documents/"][href$="/pdf"]')
      .first();
    await expect(mouPdfLink).toBeVisible();
    const mouPdfHref = await mouPdfLink.getAttribute("href");
    expect(mouPdfHref).toBeTruthy();

    const mouPdfRes = await page.request.get(mouPdfHref!);
    expect(mouPdfRes.status()).toBe(200);
    expect(mouPdfRes.headers()["content-type"]).toContain("application/pdf");
    expect(mouPdfRes.headers()["x-content-type-options"]).toBe("nosniff");
    const mouPdfBytes = await mouPdfRes.body();
    expect(mouPdfBytes.subarray(0, 5).toString("utf8")).toBe("%PDF-");

    const mouVerifyLink = page
      .getByRole("link", { name: "Public Verify" })
      .first();
    const mouVerifyHref = await mouVerifyLink.getAttribute("href");
    expect(mouVerifyHref).toMatch(/^\/verify\/.+/);

    // 5. Campaign Manager adds a deliverable
    await switchDemoRole(page, "Manager", /\/manager$/);
    await openDealViaLink(page, dealPath);
    await page.getByRole("button", { name: "Add Deliverable" }).click();
    await page.locator("#new-deliverable-title").fill(DELIVERABLE_TITLE);
    await page
      .locator("#new-deliverable-desc")
      .fill("Include 3-second Cold Brew bottle shot and KINETIK20 CTA");
    await page.getByRole("button", { name: "Save Deliverable" }).click();

    const deliverableCard = page.locator("article", {
      hasText: DELIVERABLE_TITLE,
    });
    await expect(deliverableCard).toBeVisible();

    // 6. Creator submits initial draft URL
    await switchDemoRole(page, "Creator", /\/creator$/);
    await openDealViaLink(page, dealPath);
    await deliverableCard
      .getByPlaceholder("https://drive.google.com/file/d/...")
      .fill("https://drive.google.com/file/d/e2e-draft-v1/view");
    await deliverableCard.getByRole("button", { name: "Submit Draft" }).click();
    await expect(
      deliverableCard.getByRole("link", { name: "Draft Link" })
    ).toHaveAttribute("rel", "noopener noreferrer");

    // 7. Campaign Manager requests revision with a timestamped note
    await switchDemoRole(page, "Manager", /\/manager$/);
    await openDealViaLink(page, dealPath);
    await deliverableCard.getByLabel("Timestamp (MM:SS)").fill("01:15");
    await deliverableCard
      .getByLabel("Revision feedback comment")
      .fill("Hold Cold Brew bottle label for 3 seconds");
    await deliverableCard
      .getByRole("button", { name: "Request Revision" })
      .click();
    await expect(
      deliverableCard.getByText("Hold Cold Brew bottle label for 3 seconds")
    ).toBeVisible();

    // 8. Creator cannot resubmit while note is unresolved -> resolves note -> resubmits draft
    await switchDemoRole(page, "Creator", /\/creator$/);
    await openDealViaLink(page, dealPath);
    const resubmitBtn = deliverableCard.getByRole("button", {
      name: "Resubmit Draft",
    });
    await expect(resubmitBtn).toBeDisabled();

    await deliverableCard
      .getByRole("button", { name: "Mark note at 01:15 as resolved" })
      .click();
    await expect(deliverableCard.getByText(/Resolved/)).toBeVisible();

    await deliverableCard
      .getByPlaceholder("https://drive.google.com/file/d/...")
      .fill("https://drive.google.com/file/d/e2e-draft-v2/view");
    await expect(resubmitBtn).toBeEnabled();
    await resubmitBtn.click();
    await expect(
      page.getByText(`Draft submitted for "${DELIVERABLE_TITLE}".`)
    ).toBeVisible();

    // 9. Campaign Manager approves draft
    await switchDemoRole(page, "Manager", /\/manager$/);
    await openDealViaLink(page, dealPath);
    await deliverableCard
      .getByRole("button", { name: "Approve Draft" })
      .click();
    await expect(
      page.getByText(
        `Draft approved for "${DELIVERABLE_TITLE}". Creator can now publish live.`
      )
    ).toBeVisible();

    // 10. Creator submits live proof URL
    await switchDemoRole(page, "Creator", /\/creator$/);
    await openDealViaLink(page, dealPath);
    await deliverableCard
      .getByPlaceholder("https://youtube.com/watch?v=...")
      .fill("https://youtube.com/watch?v=e2eLiveProof01");
    await deliverableCard
      .getByRole("button", { name: "Submit Live Proof" })
      .click();
    await expect(
      deliverableCard.getByRole("link", { name: "Live Proof" })
    ).toHaveAttribute("rel", "noopener noreferrer");

    // 11. Campaign Manager verifies live proof -> auto-cascades Deal to Ready for Finance
    await switchDemoRole(page, "Manager", /\/manager$/);
    await openDealViaLink(page, dealPath);
    await deliverableCard
      .getByRole("button", { name: "Verify Live Proof" })
      .click();
    await expect(
      page.getByText(
        "All deliverables are live verified! Deal automatically transitioned to Ready for Finance and payout has been queued."
      )
    ).toBeVisible();

    // 12. Finance issues Invoice PDF, confirms payout with proof URL, and exports Excel
    await switchDemoRole(page, "Finance", /\/finance$/);
    const financeRow = page
      .locator("#payouts > div.divide-y > div")
      .filter({ has: page.locator(`a[href="${dealPath}"]`) });
    await expect(financeRow).toBeVisible();

    await financeRow.getByRole("button", { name: "Issue Invoice" }).click();
    const invoicePdfLink = financeRow.getByRole("link", {
      name: "Invoice PDF",
    });
    await expect(invoicePdfLink).toBeVisible();

    const invoicePdfHref = await invoicePdfLink.getAttribute("href");
    expect(invoicePdfHref).toBeTruthy();
    const invoicePdfRes = await page.request.get(invoicePdfHref!);
    expect(invoicePdfRes.status()).toBe(200);
    expect(invoicePdfRes.headers()["content-type"]).toContain(
      "application/pdf"
    );
    expect(invoicePdfRes.headers()["x-content-type-options"]).toBe("nosniff");
    const invoicePdfBytes = await invoicePdfRes.body();
    expect(invoicePdfBytes.subarray(0, 5).toString("utf8")).toBe("%PDF-");

    const invoiceVerifyHref = await financeRow
      .getByRole("link", { name: "Verify QR" })
      .getAttribute("href");
    expect(invoiceVerifyHref).toMatch(/^\/verify\/.+/);

    await financeRow.getByRole("button", { name: "Confirm Paid" }).click();
    const payDialog = page.getByRole("dialog", {
      name: "Confirm Payout Transfer",
    });
    await expect(payDialog).toBeVisible();
    await payDialog
      .locator("#payout-proof-url")
      .fill("https://bank.example.com/receipts/e2e-payout-01");
    await payDialog.locator("#payout-notes").fill("BCA Transfer Ref #E2E-001");
    await payDialog.getByRole("button", { name: "Mark Deal as Paid" }).click();

    await expect(payDialog).toBeHidden();
    const transferProofLink = financeRow.getByRole("link", {
      name: "View Transfer Proof",
    });
    await expect(transferProofLink).toHaveAttribute(
      "href",
      "https://bank.example.com/receipts/e2e-payout-01"
    );
    await expect(transferProofLink).toHaveAttribute(
      "rel",
      "noopener noreferrer"
    );

    const exportRes = await page.request.get("/api/finance/export");
    expect(exportRes.status()).toBe(200);
    expect(exportRes.headers()["content-type"]).toContain(
      "spreadsheetml.sheet"
    );
    expect(exportRes.headers()["x-content-type-options"]).toBe("nosniff");
    const xlsxBytes = await exportRes.body();
    expect(xlsxBytes.subarray(0, 2).toString("utf8")).toBe("PK");

    // 13. Public QR verification works with zero authentication for both MoU and Invoice
    const publicContext = await browser.newContext();
    try {
      const publicPage = await publicContext.newPage();

      await publicPage.goto(invoiceVerifyHref!);
      await expect(
        publicPage.getByRole("heading", {
          name: "Authentic Document Verified",
        })
      ).toBeVisible();
      await expect(publicPage.locator("article")).toContainText(DEAL_TITLE);
      await expect(publicPage.locator("article")).toContainText(/INV\/DF\//);
      await expect(publicPage.locator("article")).toContainText(
        /Rp\s*19\.500\.000/
      );

      await publicPage.goto(mouVerifyHref!);
      await expect(
        publicPage.getByRole("heading", {
          name: "Authentic Document Verified",
        })
      ).toBeVisible();
      await expect(publicPage.locator("article")).toContainText(DEAL_TITLE);
      await expect(publicPage.locator("article")).toContainText(/MOU\/DF\//);
    } finally {
      await publicContext.close();
    }
  });
});
