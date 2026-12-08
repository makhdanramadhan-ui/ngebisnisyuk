import { afterEach, describe, expect, it } from "vitest";
import type { User } from "@supabase/supabase-js";
import { formatAuthUser, readSupabaseAuthEnv, safeNextPath } from "./server";

describe("auth/server", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("safeNextPath allows safe relative paths and rejects open redirects", () => {
    expect(safeNextPath(null)).toBe("/dashboard");
    expect(safeNextPath("")).toBe("/dashboard");
    expect(safeNextPath("/laporan/abc")).toBe("/laporan/abc");
    expect(safeNextPath("//evil.com")).toBe("/dashboard");
    expect(safeNextPath("https://evil.com")).toBe("/dashboard");
    expect(safeNextPath("/\\evil.com")).toBe("/dashboard");
    expect(safeNextPath("javascript:alert(1)")).toBe("/dashboard");
  });

  it("readSupabaseAuthEnv reads SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY", () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    process.env.SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test";

    expect(readSupabaseAuthEnv()).toEqual({
      url: "https://example.supabase.co",
      anonKey: "sb_publishable_test",
    });

    process.env.SUPABASE_URL = "ftp://invalid.example.com";
    expect(readSupabaseAuthEnv()).toBeNull();
  });

  it("formatAuthUser extracts name and valid https avatar_url", () => {
    const user = {
      id: "user-1",
      email: "budi@example.com",
      user_metadata: {
        full_name: "Budi Santoso",
        avatar_url: "https://lh3.googleusercontent.com/a/avatar",
      },
    } as unknown as User;

    expect(formatAuthUser(user)).toEqual({
      id: "user-1",
      name: "Budi Santoso",
      email: "budi@example.com",
      avatar_url: "https://lh3.googleusercontent.com/a/avatar",
    });
  });

  it("formatAuthUser drops non-https avatar_url and falls back to email", () => {
    const user = {
      id: "user-2",
      email: "ani@example.com",
      user_metadata: {
        avatar_url: "http://insecure.example.com/avatar.png",
      },
    } as unknown as User;

    expect(formatAuthUser(user)).toEqual({
      id: "user-2",
      name: "ani@example.com",
      email: "ani@example.com",
      avatar_url: null,
    });
  });
});
