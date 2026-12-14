import { describe, expect, it } from "vitest";
import { checkReportAccess } from "./reports";

describe("private-by-default report access", () => {
  it("allows legacy unowned reports (user_id null)", () => {
    expect(checkReportAccess({ user_id: null }, null)).toBe("ok");
    expect(checkReportAccess({ user_id: null }, "user-a")).toBe("ok");
  });

  it("denies unauthenticated access to owned reports", () => {
    expect(checkReportAccess({ user_id: "user-a" }, null)).toBe("unauthorized");
  });

  it("denies cross-account access to owned reports", () => {
    expect(checkReportAccess({ user_id: "user-a" }, "user-b")).toBe("forbidden");
  });

  it("allows owner access to owned reports", () => {
    expect(checkReportAccess({ user_id: "user-a" }, "user-a")).toBe("ok");
  });
});
