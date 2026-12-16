import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

type Catalog = { [key: string]: string | Catalog };

function load(locale: "en" | "fa"): Catalog {
  return JSON.parse(
    readFileSync(join(process.cwd(), "messages", `${locale}.json`), "utf8"),
  ) as Catalog;
}

function flatten(value: Catalog, prefix = ""): Map<string, string> {
  const entries = new Map<string, string>();
  for (const [key, child] of Object.entries(value)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof child === "string") entries.set(path, child);
    else if (child && typeof child === "object") {
      for (const [nested, nestedValue] of flatten(child as Catalog, path)) {
        entries.set(nested, nestedValue);
      }
    }
  }
  return entries;
}

function placeholders(message: string): string[] {
  return [...message.matchAll(/\{\s*(\w+)/g)].map((match) => match[1]!).sort();
}

const en = flatten(load("en"));
const fa = flatten(load("fa"));

describe("message catalogs", () => {
  it("contain the same keys in English and Persian", () => {
    const missingInFa = [...en.keys()].filter((key) => !fa.has(key));
    const missingInEn = [...fa.keys()].filter((key) => !en.has(key));
    expect(missingInFa).toEqual([]);
    expect(missingInEn).toEqual([]);
  });

  it("do not contain blank strings", () => {
    const blank = [...en.entries()]
      .filter(([, value]) => value.trim().length === 0)
      .map(([key]) => key);
    expect(blank).toEqual([]);
  });

  it("use matching ICU placeholders in both languages", () => {
    const mismatched: string[] = [];
    for (const [key, value] of en) {
      const other = fa.get(key);
      if (other === undefined) continue;
      if (placeholders(value).join(",") !== placeholders(other).join(",")) {
        mismatched.push(key);
      }
    }
    expect(mismatched).toEqual([]);
  });

  it("include the required navigation and about content", () => {
    for (const key of [
      "navigation.about",
      "navigation.dashboard",
      "navigation.wordOfTheDay",
      "about.title",
      "about.miladRole",
      "about.mohammadRole",
      "about.github",
    ]) {
      expect(en.has(key), key).toBe(true);
      expect(fa.has(key), key).toBe(true);
    }
  });
});
