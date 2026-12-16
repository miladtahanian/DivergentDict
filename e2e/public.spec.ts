import { expect, test } from "@playwright/test";

const baseURL = "http://127.0.0.1:3100";

async function useEnglish(
  context: import("@playwright/test").BrowserContext,
) {
  await context.addCookies([
    { name: "divergent_locale", value: "en", url: baseURL },
  ]);
}

test.describe("public site", () => {
  test("defaults to Persian with RTL layout", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("html")).toHaveAttribute("lang", "fa");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "فراتر از واژه‌ها",
    );
  });

  test("landing page offers sign in and registration", async ({ page, context }, testInfo) => {
    test.skip(testInfo.project.name === "mobile", "Desktop header actions are hidden on mobile.");
    await useEnglish(context);
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Think beyond words",
    );
    const header = page.locator("header");
    await expect(
      header.getByRole("link", { name: "Start learning" }),
    ).toHaveAttribute("href", "/register");
    await expect(header.getByRole("link", { name: "Sign in" })).toHaveAttribute(
      "href",
      "/login",
    );
  });

  test("landing page has a working guest dictionary section", async ({ page, context }) => {
    await useEnglish(context);
    await page.goto("/");
    const section = page.locator("#dictionary");
    await expect(
      section.getByRole("heading", { name: "Look up any English word right here" }),
    ).toBeVisible();
    const search = section.getByRole("searchbox");
    await expect(search).toBeVisible();
    await search.fill("diverge");
    await search.press("Enter");
    await expect(page).toHaveURL(/\/dictionary\/diverge$/);
    await expect(page).not.toHaveURL(/\/login/);
  });

  test("dictionary is usable without signing in or configuring Supabase", async ({
    page,
    context,
  }) => {
    await useEnglish(context);
    await page.goto("/dictionary");
    await expect(page.getByRole("heading", { level: 1, name: "Dictionary" })).toBeVisible();
    await expect(page.getByRole("searchbox")).toBeVisible();
    await expect(page.getByText("Keep the words you look up")).toBeVisible();
    await expect(page.getByText("Configuration required")).toHaveCount(0);
  });

  test("about page credits the team, photos, SEO metadata and GitHub", async ({
    page,
    context,
  }) => {
    await useEnglish(context);
    await page.goto("/about");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText("Milad Tahanian").first()).toBeVisible();
    await expect(page.getByText("Mohammad Mahdi Alishahi").first()).toBeVisible();
    await expect(page.getByText("15 years of friendship & collaboration").first()).toBeVisible();
    await expect(page.getByText("10+ years teaching IELTS").first()).toBeVisible();
    await expect(
      page.locator('a[href="https://github.com/miladtahanian"]').first(),
    ).toBeVisible();
    await expect(page.locator('img[alt*="Milad Tahanian"]').first()).toBeVisible();
    await expect(page.locator('img[alt*="Mohammad Mahdi Alishahi"]').first()).toBeVisible();

    // SEO: canonical, description, Open Graph and JSON-LD structured data.
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/about$/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /IELTS/);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      "content",
      /About Divergent/,
    );
    const jsonLd = await page.locator('script[type="application/ld+json"]').textContent();
    const structured = JSON.parse(jsonLd ?? "{}");
    const graph = Array.isArray(structured["@graph"]) ? structured["@graph"] : [];
    expect(graph.some((node: { "@type"?: string; name?: string }) =>
      node["@type"] === "Person" && node.name === "Milad Tahanian",
    )).toBe(true);
    expect(graph.some((node: { "@type"?: string; name?: string }) =>
      node["@type"] === "Person" && node.name === "Mohammad Mahdi Alishahi",
    )).toBe(true);
  });

  test("setup guide is reachable without credentials", async ({ page, context }) => {
    await useEnglish(context);
    await page.goto("/setup");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(/Supabase/i).first()).toBeVisible();
  });

  test("app routes show configuration guidance while Supabase is unset", async ({
    page,
    context,
  }) => {
    await useEnglish(context);
    await page.goto("/dashboard");
    await expect(page.getByText("Configuration required")).toBeVisible();
    await expect(page.getByRole("link", { name: "Open setup guide" })).toHaveAttribute(
      "href",
      "/setup",
    );
  });

  test("serves the manifest, service worker, and offline fallback", async ({
    request,
  }) => {
    const manifest = await request.get("/manifest.webmanifest");
    expect(manifest.ok()).toBe(true);
    const manifestJson = await manifest.json();
    expect(manifestJson.name).toContain("Divergent");
    expect(manifestJson.start_url).toBe("/dashboard");
    expect(manifestJson.icons.length).toBeGreaterThanOrEqual(4);

    const worker = await request.get("/sw.js");
    expect(worker.ok()).toBe(true);
    expect(await worker.text()).toContain("divergent-v1");

    const offline = await request.get("/offline.html");
    expect(offline.ok()).toBe(true);
    expect(await offline.text()).toContain("You are offline");
  });
});
