import { describe, expect, it } from "vitest";
import { calculateSrs, retentionFromReviews, statusForMastery } from "@/lib/srs";

const base = {
  easeFactor: 2.5,
  intervalDays: 0,
  repetitions: 0,
  masteryLevel: 0,
};

describe("calculateSrs (SM-2)", () => {
  it("schedules the first successful review one day out", () => {
    const result = calculateSrs(base, 4, new Date("2026-01-01T08:00:00.000Z"));
    expect(result.intervalDays).toBe(1);
    expect(result.repetitions).toBe(1);
    expect(result.nextReviewAt).toBe("2026-01-02T08:00:00.000Z");
    expect(result.status).toBe("learning");
  });

  it("uses the six-day second interval", () => {
    const result = calculateSrs(
      { ...base, repetitions: 1, intervalDays: 1, easeFactor: 2.5, masteryLevel: 8 },
      4,
    );
    expect(result.intervalDays).toBe(6);
    expect(result.repetitions).toBe(2);
  });

  it("multiplies the previous interval by the updated ease factor afterwards", () => {
    const result = calculateSrs(
      { easeFactor: 2.5, intervalDays: 6, repetitions: 2, masteryLevel: 16 },
      4,
    );
    expect(result.intervalDays).toBe(15);
    expect(result.easeFactor).toBeCloseTo(2.5, 2);
    expect(result.repetitions).toBe(3);
  });

  it("shortens hard reviews relative to good ones", () => {
    const hard = calculateSrs(
      { easeFactor: 2.5, intervalDays: 10, repetitions: 3, masteryLevel: 40 },
      3,
    );
    const good = calculateSrs(
      { easeFactor: 2.5, intervalDays: 10, repetitions: 3, masteryLevel: 40 },
      4,
    );
    expect(hard.intervalDays).toBeLessThan(good.intervalDays);
  });

  it("resets the card and retries in ten minutes when the answer is forgotten", () => {
    const now = new Date("2026-03-10T12:00:00.000Z");
    const result = calculateSrs(
      { easeFactor: 2.5, intervalDays: 20, repetitions: 5, masteryLevel: 60 },
      1,
      now,
    );
    expect(result.intervalDays).toBe(0);
    expect(result.repetitions).toBe(0);
    expect(result.masteryLevel).toBe(45);
    expect(result.nextReviewAt).toBe("2026-03-10T12:10:00.000Z");
    expect(result.easeFactor).toBeCloseTo(2.3, 2);
  });

  it("never drops ease below 1.3 or exceeds 5", () => {
    let state = { easeFactor: 1.35, intervalDays: 3, repetitions: 2, masteryLevel: 20 };
    for (let i = 0; i < 5; i += 1) {
      const result = calculateSrs(state, 1);
      state = {
        easeFactor: result.easeFactor,
        intervalDays: result.intervalDays,
        repetitions: result.repetitions,
        masteryLevel: result.masteryLevel,
      };
    }
    expect(state.easeFactor).toBeGreaterThanOrEqual(1.3);
    const easy = calculateSrs({ ...base, easeFactor: 4.9 }, 5);
    expect(easy.easeFactor).toBeLessThanOrEqual(5);
  });

  it("caps mastery at 100 and promotes mastered words", () => {
    const result = calculateSrs(
      { easeFactor: 2.5, intervalDays: 30, repetitions: 4, masteryLevel: 98 },
      5,
    );
    expect(result.masteryLevel).toBe(100);
    expect(result.status).toBe("mastered");
  });
});

describe("statusForMastery", () => {
  it("maps mastery and repetitions to vocabulary status", () => {
    expect(statusForMastery(0, 0)).toBe("new");
    expect(statusForMastery(20, 1)).toBe("learning");
    expect(statusForMastery(40, 2)).toBe("reviewing");
    expect(statusForMastery(70, 2)).toBe("familiar");
    expect(statusForMastery(95, 2)).toBe("familiar");
    expect(statusForMastery(95, 3)).toBe("mastered");
  });
});

describe("retentionFromReviews", () => {
  it("returns a rounded percentage and guards against zero totals", () => {
    expect(retentionFromReviews(0, 0)).toBe(0);
    expect(retentionFromReviews(2, 3)).toBe(67);
    expect(retentionFromReviews(3, 3)).toBe(100);
  });
});
