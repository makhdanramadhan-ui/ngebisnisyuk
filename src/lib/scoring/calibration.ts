import fs from "node:fs";
import path from "node:path";
import { BUSINESS_CATEGORIES } from "./constants";
import type { CalibrationMap } from "./types";

const DEFAULT_CALIBRATION_PATH = path.join(process.cwd(), "data", "calibration.json");

export function loadCalibration(filePath: string = DEFAULT_CALIBRATION_PATH): CalibrationMap {
  try {
    if (!fs.existsSync(/*turbopackIgnore: true*/ filePath)) {
      return {};
    }
    const raw = fs.readFileSync(/*turbopackIgnore: true*/ filePath, "utf8");
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    const record = parsed as Record<string, unknown>;
    const result: CalibrationMap = {};

    for (const category of BUSINESS_CATEGORIES) {
      const value = record[category];
      if (typeof value === "number" && Number.isFinite(value) && value > 0) {
        result[category] = value;
      }
    }

    return result;
  } catch {
    return {};
  }
}
