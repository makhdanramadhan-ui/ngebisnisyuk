export type LatLng = {
  lat: number;
  lng: number;
};

export type BusinessCategory =
  | "kuliner"
  | "kafe"
  | "minimarket"
  | "laundry"
  | "fotokopi"
  | "apotek"
  | "barbershop"
  | "bengkel";

export type DemandSource =
  | "kampus"
  | "sekolah"
  | "kantor"
  | "permukiman"
  | "faskes"
  | "transportasi";

export type PoiKind =
  | { kind: "business"; category: BusinessCategory }
  | { kind: "demand"; source: DemandSource };

export type RawPoi = {
  id: string;
  name: string | null;
  lat: number;
  lng: number;
  tags: Record<string, string>;
};

export type ClassifiedPoi = RawPoi & {
  distanceKm: number;
  factor: number;
  matches: PoiKind[];
};

export type ManualCompetitorInput = {
  id: string;
  category: BusinessCategory;
  lat: number;
  lng: number;
  name: string;
};

export type CalibrationMap = Partial<Record<BusinessCategory, number>>;

export type ScoreLabel = "Berpeluang" | "Sedang" | "Jenuh / berisiko";

export type ConfidenceLevel = "Rendah" | "Sedang" | "Tinggi";

export type DemandFactorBreakdown = {
  source: DemandSource;
  label: string;
  count: number;
  weight: number;
  contribution: number;
};

export type CategoryScoreResult = {
  category: BusinessCategory;
  name: string;
  demand: number;
  supply: number;
  ratio: number;
  calibrationK: number | null;
  score: number | null;
  label: ScoreLabel | null;
  competitorCount: number;
  manualCompetitorCount: number;
  densityPerKm2: number;
  sharePct: number;
  factors: DemandFactorBreakdown[];
};

export type ConfidenceResult = {
  level: ConfidenceLevel;
  totalBusinesses: number;
  scaledCount: number;
};

export type ScoringInput = {
  point: LatLng;
  radiusKm: number;
  pois: RawPoi[];
  manualCompetitors?: ManualCompetitorInput[];
  calibration?: CalibrationMap | null;
};

export type ScoringResult = {
  point: LatLng;
  radiusKm: number;
  confidence: ConfidenceResult;
  totalBusinesses: number;
  categories: CategoryScoreResult[];
  competitors: Array<{
    id: string;
    name: string | null;
    category: BusinessCategory;
    lat: number;
    lng: number;
    distanceKm: number;
    isManual: boolean;
  }>;
  demandPoints: Array<{
    id: string;
    name: string | null;
    source: DemandSource;
    lat: number;
    lng: number;
    distanceKm: number;
  }>;
};
