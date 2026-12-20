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
      "هر واژه انگلیسی",
    );
  });

  test("landing leads with dictionary search and has no account prompts", async ({
    page,
    context,
  }, testInfo) => {
    test.skip(testInfo.project.name === "mobile", "Desktop anchor navigation is hidden on mobile.");
    await useEnglish(context);
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Look up any English word",
    );
    await expect(page.getByRole("searchbox")).toBeVisible();
    const header = page.locator("header");
    await expect(header.getByRole("link", { name: "Dictionary" })).toHaveAttribute(
      "href",
      "#dictionary",
    );
    await expect(header.getByRole("link", { name: "About" })).toHaveAttribute(
      "href",
      "#about",
    );
    await expect(
      page.getByRole("link", { name: /sign in|create.*account|register/i }),
    ).toHaveCount(0);
  });

  test("landing dictionary search works without an account", async ({ page, context }) => {
    await useEnglish(context);
    await page.goto("/");
    const search = page.getByRole("searchbox");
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
    await expect(page.getByText("Recent searches").first()).toBeVisible();
    await expect(
      page.getByRole("link", { name: /sign in|create.*account|register/i }),
    ).toHaveCount(0);
    await expect(page.getByText("Configuration required")).toHaveCount(0);
  });

  test("about content lives on the single landing page with team photos, SEO and GitHub", async ({
    page,
    context,
  }) => {
    await useEnglish(context);
    await page.goto("/about");
    await expect(page).toHaveURL(/\/#about$/);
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
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /^https?:\/\/[^/]+\/?$/,
    );
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /IELTS/);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      "content",
      /Free English Dictionary/,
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
    const workerBody = await worker.text();
    expect(workerBody).toContain("divergent-v2");
    // Next.js assets are network-first so stale chunks can't pair with fresh pages.
    expect(workerBody).toContain('url.pathname.startsWith("/_next/static/")');

    const offline = await request.get("/offline.html");
    expect(offline.ok()).toBe(true);
    expect(await offline.text()).toContain("You are offline");
  });
});
