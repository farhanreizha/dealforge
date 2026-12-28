import { expect, test } from "@playwright/test";

test.describe("Auth, Demo Role Switching & RBAC Guards", () => {
  test("redirects unauthenticated visits to /login with ?next= and returns after credential login", async ({
    page,
  }) => {
    await page.goto("/deals/deal_1");

    await expect(page).toHaveURL(/\/login\?next=%2Fdeals%2Fdeal_1$/);
    await expect(
      page.getByRole("heading", { name: "Sign in to the Deal Room" })
    ).toBeVisible();
    await expect(page.getByText("/deals/deal_1")).toBeVisible();

    await page.getByLabel("Email").fill("creator@dealforge.dev");
    await page.getByLabel("Password", { exact: true }).fill("dealforge123");
    await page.getByRole("button", { name: "Sign In" }).click();

    await expect(page).toHaveURL(/\/deals\/deal_1$/);
    await expect(
      page.getByRole("heading", { name: /DF-2026-001/ })
    ).toBeVisible();
  });

  test("rejects invalid credentials with an accessible alert", async ({
    page,
  }) => {
    await page.goto("/login");

    await page.getByLabel("Email").fill("creator@dealforge.dev");
    await page.getByLabel("Password", { exact: true }).fill("wrongpass123");
    await page.getByRole("button", { name: "Sign In" }).click();

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.locator("#login-error")).toHaveText(
      "Invalid email or password."
    );
  });

  test("enforces role-based route isolation across demo switches and clears session on Sign Out", async ({
    page,
  }) => {
    await page.goto("/login");

    const launchpad = page.locator("section", {
      has: page.getByRole("heading", {
        name: "Explore all 4 role perspectives",
      }),
    });
    await launchpad.getByRole("button", { name: /Brand Admin/ }).click();

    await expect(page).toHaveURL(/\/brand$/);
    await expect(
      page.getByRole("heading", {
        name: "Brand Admin — Campaigns & Deal Approvals",
      })
    ).toBeVisible();

    // Brand Admin cannot access Finance or Creator routes
    await page.goto("/finance");
    await expect(page).toHaveURL(/\/brand$/);

    await page.goto("/creator");
    await expect(page).toHaveURL(/\/brand$/);

    // Switch to Campaign Manager via top demo bar
    const roleSwitcher = page.getByRole("group", {
      name: "Demo role switcher",
    });
    await roleSwitcher.getByRole("button", { name: "Manager" }).click();
    await expect(page).toHaveURL(/\/manager$/);
    await expect(
      page.getByRole("heading", { name: "Campaign Manager — Review Queue" })
    ).toBeVisible();

    // Campaign Manager cannot access Brand Admin route
    await page.goto("/brand");
    await expect(page).toHaveURL(/\/manager$/);

    // Switch to Finance via top demo bar
    await roleSwitcher.getByRole("button", { name: "Finance" }).click();
    await expect(page).toHaveURL(/\/finance$/);
    await expect(
      page.getByRole("heading", {
        name: "Finance — Milestone-Gated Payouts & Reporting",
      })
    ).toBeVisible();

    // Sign Out clears session cookie and re-enforces auth redirect
    await page.getByRole("button", { name: "Sign Out" }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page.goto("/finance");
    await expect(page).toHaveURL(/\/login\?next=%2Ffinance$/);
  });

  test("allows public QR verification without login and shows branded 404 for unknown hashes", async ({
    page,
  }) => {
    await page.goto("/verify/df-mou-9f81a2c4");

    await expect(page).toHaveURL(/\/verify\/df-mou-9f81a2c4$/);
    await expect(
      page.locator("article").getByText("MOU/DF/2026/01/0001", { exact: true })
    ).toBeVisible();
    await expect(
      page.locator("article").getByText("DF-2026-001", { exact: true })
    ).toBeVisible();

    await page.goto("/verify/non-existent-hash-000");
    await expect(
      page.getByRole("heading", { name: "Verification Record Not Found" })
    ).toBeVisible();
  });
});
