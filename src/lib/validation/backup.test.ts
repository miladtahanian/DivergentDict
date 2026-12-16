import { describe, expect, it } from "vitest";
import {
  BackupValidationError,
  SUPPORTED_BACKUP_VERSION,
  normalizeBackup,
} from "@/lib/validation/backup";
import type { UserProfile } from "@/types/domain";

const fallbackProfile: UserProfile = {
  id: "user-1",
  display_name: "Learner",
  avatar_url: null,
  preferred_language: "fa",
  learning_level: "B1",
  daily_goal: 10,
  pronunciation_accent: "us",
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-01T00:00:00.000Z",
};

const timestamp = "2026-02-01T10:00:00.000Z";

function validBackup() {
  return {
    app: "Divergent",
    backupVersion: 3,
    exportedAt: timestamp,
    profile: { display_name: "Sara", preferred_language: "en", daily_goal: 20 },
    data: {
      vocabulary: [
        {
          id: "word-1",
          user_id: "attacker",
          word: "Apple",
          normalized_word: "apple",
          created_at: timestamp,
          updated_at: timestamp,
        },
      ],
    },
  };
}

describe("normalizeBackup", () => {
  it("accepts a valid backup and applies vocabulary defaults", () => {
    const file = normalizeBackup(validBackup(), fallbackProfile);
    expect(file.app).toBe("Divergent");
    expect(file.backupVersion).toBe(SUPPORTED_BACKUP_VERSION);
    expect(file.profile.display_name).toBe("Sara");
    expect(file.profile.learning_level).toBe("B1");
    const word = file.data.vocabulary[0]!;
    expect(word.word).toBe("Apple");
    expect(word.status).toBe("new");
    expect(word.difficulty).toBe(3);
    expect(word.ease_factor).toBe(2.5);
    expect(word.tags).toEqual([]);
  });

  it("falls back to the current profile for missing profile fields", () => {
    const input = validBackup();
    delete (input as { profile?: unknown }).profile;
    const file = normalizeBackup(input, fallbackProfile);
    expect(file.profile.display_name).toBe("Learner");
    expect(file.profile.preferred_language).toBe("fa");
  });

  it("accepts legacy profile arrays", () => {
    const input = {
      app: "Divergent",
      profiles: [{ data: validBackup().data }],
    };
    const file = normalizeBackup(input, fallbackProfile);
    expect(file.data.vocabulary).toHaveLength(1);
  });

  it("rejects unknown applications", () => {
    expect(() =>
      normalizeBackup({ ...validBackup(), app: "OtherApp" }, fallbackProfile),
    ).toThrowError(BackupValidationError);
  });

  it("rejects newer backup versions", () => {
    try {
      normalizeBackup({ ...validBackup(), backupVersion: 99 }, fallbackProfile);
      throw new Error("expected validation failure");
    } catch (error) {
      expect(error).toBeInstanceOf(BackupValidationError);
      expect((error as BackupValidationError).code).toBe("unsupported_version");
    }
  });

  it("rejects empty backups without settings", () => {
    try {
      normalizeBackup({ app: "Divergent", backupVersion: 3, data: {} }, fallbackProfile);
      throw new Error("expected validation failure");
    } catch (error) {
      expect(error).toBeInstanceOf(BackupValidationError);
      expect((error as BackupValidationError).code).toBe("empty");
    }
  });

  it("rejects malformed rows with useful issues", () => {
    const input = validBackup();
    input.data.vocabulary[0]!.word = "";
    try {
      normalizeBackup(input, fallbackProfile);
      throw new Error("expected validation failure");
    } catch (error) {
      expect(error).toBeInstanceOf(BackupValidationError);
      expect((error as BackupValidationError).code).toBe("invalid_backup");
      expect((error as BackupValidationError).issues.length).toBeGreaterThan(0);
    }
  });
});
