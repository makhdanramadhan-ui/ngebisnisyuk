import fs from "node:fs";
import path from "node:path";
import {
  computeHybridTrendScore,
  computeYoYMomentum,
  normalizeRawCompetitorRow,
  parseDelimitedTable,
  parseGoogleTrendsCsv,
  type YoYMomentumResult,
} from "@/lib/online/benchmarkBuilder";
import type { OnlineBenchmarksFile, OnlineCompetitor } from "@/lib/online/types";

const BENCHMARKS_PATH = path.join(process.cwd(), "data", "online-benchmarks.json");
const RAW_ROOT = path.join(process.cwd(), "data", "raw-online");
const RAW_COMPETITORS_DIR = path.join(RAW_ROOT, "competitors");
const RAW_TRENDS_DIR = path.join(RAW_ROOT, "trends");
const RAW_SCREENSHOTS_DIR = path.join(RAW_ROOT, "screenshots");

const IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp"]);

function listFiles(dirPath: string): string[] {
  if (!fs.existsSync(dirPath)) return [];
  return fs
    .readdirSync(dirPath, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(dirPath, entry.name));
}

function countPendingScreenshots(nicheIds: Set<string>): Map<string, number> {
  const counts = new Map<string, number>();
  if (!fs.existsSync(RAW_SCREENSHOTS_DIR)) return counts;

  for (const entry of fs.readdirSync(RAW_SCREENSHOTS_DIR, { withFileTypes: true })) {
    if (entry.isDirectory() && nicheIds.has(entry.name)) {
      const files = fs
        .readdirSync(path.join(RAW_SCREENSHOTS_DIR, entry.name), { withFileTypes: true })
        .filter((f) => f.isFile() && IMAGE_EXTENSIONS.has(path.extname(f.name).toLowerCase()));
      if (files.length > 0) {
        counts.set(entry.name, files.length);
      }
    } else if (entry.isFile() && IMAGE_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
      counts.set("_root", (counts.get("_root") ?? 0) + 1);
    }
  }
  return counts;
}

function main() {
  const args = new Set(process.argv.slice(2));
  const dryRun = args.has("--dry-run");
  const forceWrite = args.has("--write");
  const today = new Date().toISOString().slice(0, 10);

  let rawJson: string;
  try {
    rawJson = fs.readFileSync(BENCHMARKS_PATH, "utf8");
  } catch {
    console.error(`File tidak ditemukan atau tidak dapat dibaca: ${BENCHMARKS_PATH}`);
    process.exit(1);
  }
  const benchmarks = JSON.parse(rawJson) as OnlineBenchmarksFile;
  const validNicheIds = new Set(benchmarks.niches.map((n) => n.id));

  const competitorFiles = listFiles(RAW_COMPETITORS_DIR).filter((filePath) => {
    const base = path.basename(filePath).toLowerCase();
    if (base === "template-competitors.csv") return false;
    return base.endsWith(".csv") || base.endsWith(".json");
  });

  const trendFiles = listFiles(RAW_TRENDS_DIR).filter((filePath) =>
    path.basename(filePath).toLowerCase().endsWith(".csv"),
  );

  const importedByNiche = new Map<string, OnlineCompetitor[]>();
  const dedupeByNiche = new Map<string, Set<string>>();

  const addCompetitor = (nicheId: string, competitor: OnlineCompetitor) => {
    if (!validNicheIds.has(nicheId)) return;
    const seen = dedupeByNiche.get(nicheId) ?? new Set<string>();
    const dedupeKey = competitor.link
      ? `url:${competitor.link}`
      : `${competitor.platform.toLowerCase()}|${competitor.name.toLowerCase()}|${competitor.shopName.toLowerCase()}`;
    if (seen.has(dedupeKey)) return;
    seen.add(dedupeKey);
    dedupeByNiche.set(nicheId, seen);

    const list = importedByNiche.get(nicheId) ?? [];
    list.push(competitor);
    importedByNiche.set(nicheId, list);
  };

  for (const filePath of competitorFiles) {
    const baseStem = path.basename(filePath, path.extname(filePath));
    const fallbackNicheId = validNicheIds.has(baseStem) ? baseStem : undefined;
    const content = fs.readFileSync(filePath, "utf8");

    if (filePath.toLowerCase().endsWith(".csv")) {
      const rows = parseDelimitedTable(content);
      for (const row of rows) {
        const result = normalizeRawCompetitorRow(row, fallbackNicheId, today);
        if (result) addCompetitor(result.nicheId, result.competitor);
      }
    } else {
      const parsed = JSON.parse(content) as
        | Array<Record<string, unknown>>
        | {
            nicheId?: string;
            competitors?: Array<Record<string, unknown>>;
            items?: Array<Record<string, unknown>>;
          };
      const rows = Array.isArray(parsed) ? parsed : (parsed.competitors ?? parsed.items ?? []);
      const jsonFallback =
        !Array.isArray(parsed) && typeof parsed.nicheId === "string"
          ? parsed.nicheId
          : fallbackNicheId;
      for (const row of rows) {
        const result = normalizeRawCompetitorRow(row, jsonFallback, today);
        if (result) addCompetitor(result.nicheId, result.competitor);
      }
    }
  }

  const yoyByNiche = new Map<string, YoYMomentumResult>();
  for (const filePath of trendFiles) {
    const stem = path.basename(filePath, path.extname(filePath));
    if (!validNicheIds.has(stem)) continue;
    const csvText = fs.readFileSync(filePath, "utf8");
    const points = parseGoogleTrendsCsv(csvText);
    const yoy = computeYoYMomentum(points);
    if (yoy) {
      yoyByNiche.set(stem, yoy);
    }
  }

  const screenshotCounts = countPendingScreenshots(validNicheIds);
  let updatedNicheCount = 0;

  console.log("=== Online Benchmark Builder (Hybrid Momentum YoY) ===");
  console.log(
    `Raw competitors files: ${competitorFiles.length} | Google Trends CSVs: ${trendFiles.length} | Date: ${today}\n`,
  );

  for (const niche of benchmarks.niches) {
    const imported = importedByNiche.get(niche.id);
    const yoy = yoyByNiche.get(niche.id);
    const hasNewCompetitors = Boolean(imported && imported.length > 0);
    const hasTrends = Boolean(yoy);

    if (hasNewCompetitors && imported) {
      niche.sampleCompetitors = imported;
      niche.trendScore = computeHybridTrendScore(imported, yoy?.momentumDelta);
      updatedNicheCount += 1;
    } else if (hasTrends && yoy) {
      niche.trendScore = computeHybridTrendScore(niche.sampleCompetitors, yoy.momentumDelta);
      updatedNicheCount += 1;
    }

    const activeSamples = niche.sampleCompetitors;
    const verifiedCount = activeSamples.filter(
      (c) => c.provenance?.verificationStatus === "verified",
    ).length;
    const shopeeCount = activeSamples.filter((c) => c.platform === "Shopee").length;
    const tokpedCount = activeSamples.filter((c) => c.platform === "Tokopedia").length;
    const statusLabel =
      verifiedCount === activeSamples.length && activeSamples.length > 0
        ? "verified"
        : verifiedCount > 0
          ? "mixed"
          : "unverified";
    const yoyLabel = yoy
      ? `${yoy.yoyGrowthPct >= 0 ? "+" : ""}${yoy.yoyGrowthPct}% (delta ${yoy.momentumDelta >= 0 ? "+" : ""}${yoy.momentumDelta})`
      : "no-csv";
    const ssCount = screenshotCounts.get(niche.id) ?? 0;
    const ssInfo = ssCount > 0 ? ` | SS: ${ssCount}` : "";

    console.log(
      `${niche.id.padEnd(26)} | ${statusLabel.padEnd(10)} | SKU: ${String(activeSamples.length).padStart(2)} (S:${shopeeCount}/T:${tokpedCount}) | trend: ${String(niche.trendScore).padStart(2)} | YoY: ${yoyLabel}${ssInfo}`,
    );
  }

  const rootScreenshots = screenshotCounts.get("_root") ?? 0;
  if (rootScreenshots > 0) {
    console.log(
      `\nInfo: ${rootScreenshots} gambar screenshot ada di data/raw-online/screenshots/ (pindahkan ke subfolder <niche-id>/ agar rapi).`,
    );
  }

  const shouldWrite = !dryRun && (forceWrite || updatedNicheCount > 0);
  if (shouldWrite) {
    benchmarks.diverifikasiPada = today;
    const tempPath = `${BENCHMARKS_PATH}.${process.pid}.tmp`;
    fs.writeFileSync(tempPath, `${JSON.stringify(benchmarks, null, 2)}\n`, "utf8");
    fs.renameSync(tempPath, BENCHMARKS_PATH);
    console.log(
      `\nBerhasil memperbarui ${updatedNicheCount} niche di data/online-benchmarks.json (diverifikasiPada: ${today}).`,
    );
  } else {
    console.log(
      `\nTidak ada perubahan ditulis ke data/online-benchmarks.json (${dryRun ? "dry-run aktif" : "belum ada file CSV/JSON baru di data/raw-online/competitors/ atau data/raw-online/trends/"}).`,
    );
  }
}

main();
