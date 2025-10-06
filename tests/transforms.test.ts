import { describe, it, expect } from "vitest";
import fs from "node:fs/promises";
import { normalize, filterByStars, sortByUpdatedDesc, take, sumStars } from "../src/core/transforms";

const load = async () => JSON.parse(await fs.readFile("fixtures/stackbuilders-repos.json", "utf8"));

describe("pure transforms", () => {
  it("filters repos with > 5 stars", async () => {
    const raw = await load();
    const repos = raw.map(normalize);
    const result = filterByStars(5)(repos);
    expect(result.every(r => r.stars > 5)).toBe(true);
  });

  it("returns last 5 updated", async () => {
    const raw = await load();
    const repos = raw.map(normalize);
    const latest5 = take(5)(sortByUpdatedDesc(repos));
    expect(latest5.length).toBeLessThanOrEqual(5);
    // monotonic by updatedAt
    for (let i = 1; i < latest5.length; i++) {
      expect(latest5[i-1].updatedAt >= latest5[i].updatedAt).toBe(true);
    }
  });

  it("sums stars", async () => {
    const raw = await load();
    const repos = raw.map(normalize);
    const total = sumStars(repos);
    expect(Number.isInteger(total)).toBe(true);
  });
});
