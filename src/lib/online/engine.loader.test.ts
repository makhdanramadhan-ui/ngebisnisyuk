import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

type BenchmarkFixture = {
  niches: Array<{ id: string }>;
};

describe("loadOnlineBenchmarks file cache", () => {
  const tempDirs: string[] = [];

  afterEach(() => {
    vi.restoreAllMocks();
    vi.resetModules();
    for (const dir of tempDirs.splice(0)) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("reloads when a replaced benchmark file keeps the same mtime but changes size", async () => {
    const tempDir = mkdtempSync(path.join(os.tmpdir(), "ngb-online-loader-"));
    tempDirs.push(tempDir);
    const dataDir = path.join(tempDir, "data");
    mkdirSync(dataDir, { recursive: true });
    const filePath = path.join(dataDir, "online-benchmarks.json");
    const fixedTime = new Date("2026-12-20T00:00:00.000Z");
    const writeFixture = (id: string) => {
      writeFileSync(filePath, JSON.stringify({ niches: [{ id }] }), "utf8");
      utimesSync(filePath, fixedTime, fixedTime);
    };

    writeFixture("first");
    vi.spyOn(process, "cwd").mockReturnValue(tempDir);
    const { loadOnlineBenchmarks } = await import("./engine");

    const first = loadOnlineBenchmarks() as unknown as BenchmarkFixture;
    expect(first.niches[0].id).toBe("first");

    writeFixture("second-longer");
    const second = loadOnlineBenchmarks() as unknown as BenchmarkFixture;
    expect(second.niches[0].id).toBe("second-longer");
  });
});
