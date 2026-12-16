export type HealthStatus = 'HEALTHY' | 'CRITICAL' | 'INFECTED';

export type DiseaseType = 'None' | 'Anthracnose' | 'Stem-end Rot' | 'Avocado Scab';

export type SeverityLevel = 'None' | 'Low' | 'Moderate' | 'High';

export type TextureType = 'Smooth' | 'Leathery' | 'Rough' | 'Corky';

export type RecommendedAction = 'Approve' | 'Isolate' | 'Discard' | 'Monitor';

export type UnitScanPhase = 'entering' | 'scanning' | 'boxed' | 'complete';

export type AvocadoVariety = 'Hass' | 'Fuerte' | 'Nabal';

export type RipenessStage = 'Green' | 'Breaking' | 'Ripe';

export type PackingDestination =
  | 'Export Premium'
  | 'Local Market'
  | 'Pulp / Oil'
  | 'Discard';

export interface LesionSpot {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rot: number;
}

export interface DetectionThresholds {
  minConfidence: number;
  maxDecayArea: number;
  alarmThresholdPct: number;
}

export const DEFAULT_THRESHOLDS: DetectionThresholds = {
  minConfidence: 92,
  maxDecayArea: 15,
  alarmThresholdPct: 30,
};

export interface ScanResult {
  unitId: string;
  variety: AvocadoVariety;
  status: HealthStatus;
  disease: DiseaseType;
  severity: SeverityLevel;
  confidence: number;
  lesionCount: number;
  decayArea: number;
  texture: TextureType;
  colorIndex: number;
  surfaceRoughness: number;
  caliber: number;
  weightGrams: number;
  ripeness: RipenessStage;
  destination: PackingDestination;
  action: RecommendedAction;
  seed: number;
  lesionPoints: LesionSpot[];
  customImageUrl?: string;
  isPixelAnalyzed?: boolean;
  isOverridden?: boolean;
}

export interface SpectrumPoint {
  wavelength: number;
  healthyReflectance: number;
  diseasedReflectance: number;
}

export interface BatchStats {
  totalScanned: number;
  healthyCount: number;
  criticalCount: number;
  scabCount: number;
}

export interface SortingGateCounts {
  approved: number;
  isolated: number;
  discarded: number;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  batchNumber: number;
  unitId: string;
  message: string;
  level: 'info' | 'warning' | 'critical';
}

export interface SystemTelemetry {
  cpu: number;
  gpu: number;
  temp: number;
}

export interface IDetectionService {
  scanUnit(
    unitId: string,
    variety?: AvocadoVariety,
    thresholds?: DetectionThresholds
  ): Promise<ScanResult>;
  scanBatch(
    batchNumber: number,
    count?: number,
    variety?: AvocadoVariety,
    thresholds?: DetectionThresholds
  ): Promise<ScanResult[]>;
  getSpectrumProfile(results: ScanResult[], variety?: AvocadoVariety): SpectrumPoint[];
}

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function randomInt(min: number, max: number): number {
  return Math.floor(randomBetween(min, max + 1));
}

function roundTo(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

export function createSeededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function generateLesionPoints(
  seed: number,
  lesionCount: number,
  disease: DiseaseType,
  status: HealthStatus
): LesionSpot[] {
  const rand = createSeededRandom(seed);
  return Array.from({ length: lesionCount }, (_, idx) => {
    const isStemRot = disease === 'Stem-end Rot' && idx < Math.ceil(lesionCount * 0.65);
    const cy = isStemRot ? 23 + rand() * 20 : 34 + rand() * 44;
    const spreadX = cy < 42 ? 16 : 28;
    const cx = 50 + (rand() - 0.5) * spreadX;
    return {
      cx,
      cy,
      rx: 3.2 + rand() * (status === 'CRITICAL' ? 5.2 : 4.2),
      ry: 2.5 + rand() * (status === 'CRITICAL' ? 4.4 : 3.5),
      rot: rand() * 180,
    };
  });
}

const CALIBERS = [14, 16, 18, 20, 22, 24] as const;

export function resolvePackingDecision(
  status: HealthStatus,
  decayArea: number,
  confidence: number,
  ripeness: RipenessStage,
  thresholds: DetectionThresholds
): { action: RecommendedAction; destination: PackingDestination } {
  if (status === 'CRITICAL' || decayArea > thresholds.maxDecayArea + 12) {
    return { action: 'Discard', destination: 'Discard' };
  }
  if (status === 'INFECTED' || decayArea > thresholds.maxDecayArea || confidence < thresholds.minConfidence) {
    return {
      action: decayArea > thresholds.maxDecayArea ? 'Isolate' : 'Monitor',
      destination: ripeness === 'Ripe' ? 'Pulp / Oil' : 'Local Market',
    };
  }
  if (ripeness === 'Ripe') {
    return { action: 'Approve', destination: 'Local Market' };
  }
  return { action: 'Approve', destination: 'Export Premium' };
}

/**
 * Generates a single realistic avocado inspection result following weighted probabilities:
 * - 60% HEALTHY (adjusted slightly by variety)
 * - 25% CRITICAL (Anthracnose or Stem-end Rot)
 * - 15% INFECTED (Avocado Scab)
 */
export function generateSimulatedUnit(
  unitId: string,
  variety: AvocadoVariety = 'Hass',
  thresholds: DetectionThresholds = DEFAULT_THRESHOLDS
): ScanResult {
  const roll = Math.random();
  const seed = randomInt(1000, 99999);
  const caliber = CALIBERS[randomInt(0, CALIBERS.length - 1)];
  const weightGrams = Math.round(360 - caliber * 8 + randomBetween(-12, 12));
  const ripenessRoll = Math.random();
  const ripeness: RipenessStage =
    ripenessRoll < 0.62 ? 'Green' : ripenessRoll < 0.88 ? 'Breaking' : 'Ripe';

  const varietyColorBoost = variety === 'Fuerte' ? 3 : variety === 'Nabal' ? 1 : 0;
  const healthyCutoff = variety === 'Fuerte' ? 0.56 : variety === 'Nabal' ? 0.64 : 0.6;

  if (roll < healthyCutoff) {
    const confidence = roundTo(randomBetween(98.1, 99.9), 1);
    const { action, destination } = resolvePackingDecision(
      'HEALTHY',
      0,
      confidence,
      ripeness,
      thresholds
    );
    return {
      unitId,
      variety,
      status: 'HEALTHY',
      disease: 'None',
      severity: 'None',
      confidence,
      lesionCount: 0,
      decayArea: 0,
      texture: 'Smooth',
      colorIndex: Math.min(99, randomInt(91, 97) + varietyColorBoost),
      surfaceRoughness: randomInt(8, 22),
      caliber,
      weightGrams,
      ripeness,
      destination,
      action,
      seed,
      lesionPoints: [],
    };
  }

  if (roll < healthyCutoff + 0.25) {
    const disease: DiseaseType = Math.random() < 0.55 ? 'Anthracnose' : 'Stem-end Rot';
    const isHigh = Math.random() < 0.55;
    const severity: SeverityLevel = isHigh ? 'High' : 'Moderate';
    const lesionCount = isHigh ? randomInt(9, 15) : randomInt(4, 10);
    const decayArea = roundTo(isHigh ? randomBetween(24, 40) : randomBetween(14, 26), 1);
    const confidence = roundTo(randomBetween(91.2, 99.6), 1);
    const { action, destination } = resolvePackingDecision(
      'CRITICAL',
      decayArea,
      confidence,
      ripeness,
      thresholds
    );

    return {
      unitId,
      variety,
      status: 'CRITICAL',
      disease,
      severity,
      confidence,
      lesionCount,
      decayArea,
      texture: Math.random() < 0.7 ? 'Rough' : 'Leathery',
      colorIndex: randomInt(60, 78),
      surfaceRoughness: randomInt(60, 92),
      caliber,
      weightGrams,
      ripeness,
      destination,
      action,
      seed,
      lesionPoints: generateLesionPoints(seed, lesionCount, disease, 'CRITICAL'),
    };
  }

  const isModerate = Math.random() < 0.5;
  const lesionCount = isModerate ? randomInt(7, 13) : randomInt(4, 8);
  const decayArea = roundTo(isModerate ? randomBetween(16, 28) : randomBetween(10, 17), 1);
  const confidence = roundTo(randomBetween(90.4, 98.5), 1);
  const { action, destination } = resolvePackingDecision(
    'INFECTED',
    decayArea,
    confidence,
    ripeness,
    thresholds
  );

  return {
    unitId,
    variety,
    status: 'INFECTED',
    disease: 'Avocado Scab',
    severity: isModerate ? 'Moderate' : 'Low',
    confidence,
    lesionCount,
    decayArea,
    texture: Math.random() < 0.65 ? 'Corky' : 'Rough',
    colorIndex: randomInt(72, 87),
    surfaceRoughness: randomInt(46, 76),
    caliber,
    weightGrams,
    ripeness,
    destination,
    action,
    seed,
    lesionPoints: generateLesionPoints(seed, lesionCount, 'Avocado Scab', 'INFECTED'),
  };
}

/**
 * Generates an initial coherent 5-unit batch so the dashboard immediately shows
 * all three states (healthy, critical, scab) on first load.
 */
export function createInitialBatch(variety: AvocadoVariety = 'Hass'): ScanResult[] {
  const unit01: ScanResult = {
    unitId: '01',
    variety,
    status: 'HEALTHY',
    disease: 'None',
    severity: 'None',
    confidence: 99.4,
    lesionCount: 0,
    decayArea: 0,
    texture: 'Smooth',
    colorIndex: 96,
    surfaceRoughness: 14,
    caliber: 16,
    weightGrams: 234,
    ripeness: 'Green',
    destination: 'Export Premium',
    action: 'Approve',
    seed: 14021,
    lesionPoints: [],
  };

  const unit02: ScanResult = {
    unitId: '02',
    variety,
    status: 'CRITICAL',
    disease: 'Anthracnose',
    severity: 'Moderate',
    confidence: 97.4,
    lesionCount: 12,
    decayArea: 24.6,
    texture: 'Rough',
    colorIndex: 71,
    surfaceRoughness: 74,
    caliber: 18,
    weightGrams: 212,
    ripeness: 'Breaking',
    destination: 'Discard',
    action: 'Isolate',
    seed: 28943,
    lesionPoints: generateLesionPoints(28943, 12, 'Anthracnose', 'CRITICAL'),
  };

  const unit03: ScanResult = {
    unitId: '03',
    variety,
    status: 'HEALTHY',
    disease: 'None',
    severity: 'None',
    confidence: 98.9,
    lesionCount: 0,
    decayArea: 0,
    texture: 'Smooth',
    colorIndex: 94,
    surfaceRoughness: 17,
    caliber: 14,
    weightGrams: 256,
    ripeness: 'Green',
    destination: 'Export Premium',
    action: 'Approve',
    seed: 33712,
    lesionPoints: [],
  };

  const unit04: ScanResult = {
    unitId: '04',
    variety,
    status: 'INFECTED',
    disease: 'Avocado Scab',
    severity: 'Low',
    confidence: 94.8,
    lesionCount: 6,
    decayArea: 13.2,
    texture: 'Corky',
    colorIndex: 82,
    surfaceRoughness: 58,
    caliber: 20,
    weightGrams: 196,
    ripeness: 'Green',
    destination: 'Local Market',
    action: 'Monitor',
    seed: 49215,
    lesionPoints: generateLesionPoints(49215, 6, 'Avocado Scab', 'INFECTED'),
  };

  const unit05: ScanResult = {
    unitId: '05',
    variety,
    status: 'CRITICAL',
    disease: 'Stem-end Rot',
    severity: 'High',
    confidence: 98.2,
    lesionCount: 14,
    decayArea: 34.5,
    texture: 'Leathery',
    colorIndex: 63,
    surfaceRoughness: 86,
    caliber: 22,
    weightGrams: 184,
    ripeness: 'Ripe',
    destination: 'Discard',
    action: 'Discard',
    seed: 55109,
    lesionPoints: generateLesionPoints(55109, 14, 'Stem-end Rot', 'CRITICAL'),
  };

  return [unit01, unit02, unit03, unit04, unit05];
}

export class SimulatedDetectionService implements IDetectionService {
  async scanUnit(
    unitId: string,
    variety: AvocadoVariety = 'Hass',
    thresholds: DetectionThresholds = DEFAULT_THRESHOLDS
  ): Promise<ScanResult> {
    return generateSimulatedUnit(unitId, variety, thresholds);
  }

  async scanBatch(
    _batchNumber: number,
    count = 5,
    variety: AvocadoVariety = 'Hass',
    thresholds: DetectionThresholds = DEFAULT_THRESHOLDS
  ): Promise<ScanResult[]> {
    return Array.from({ length: count }, (_, idx) => {
      const unitId = String(idx + 1).padStart(2, '0');
      return generateSimulatedUnit(unitId, variety, thresholds);
    });
  }

  getSpectrumProfile(results: ScanResult[], variety: AvocadoVariety = 'Hass'): SpectrumPoint[] {
    const wavelengths = [400, 425, 450, 475, 500, 525, 550, 575, 600, 625, 650, 675, 700];
    const healthyUnits = results.filter((r) => r.status === 'HEALTHY');
    const diseasedUnits = results.filter((r) => r.status !== 'HEALTHY');

    const avgHealthyColor =
      healthyUnits.length > 0
        ? healthyUnits.reduce((acc, u) => acc + u.colorIndex, 0) / healthyUnits.length
        : 94;

    const avgDecay =
      diseasedUnits.length > 0
        ? diseasedUnits.reduce((acc, u) => acc + u.decayArea, 0) / diseasedUnits.length
        : 22;

    const varietyShift = variety === 'Fuerte' ? 1.06 : variety === 'Nabal' ? 1.02 : 1.0;
    const healthyScale = (avgHealthyColor / 94) * varietyShift;
    const decayPenalty = Math.min(0.45, avgDecay / 95);

    return wavelengths.map((wl) => {
      const greenPeak = Math.exp(-Math.pow((wl - 550) / 36, 2)) * 34;
      const redEdge = wl >= 660 ? ((wl - 660) / 40) * 38 : 0;
      const baseHealthy = 12 + greenPeak + redEdge + (wl - 400) * 0.025;
      const healthyReflectance = roundTo(
        Math.min(92, Math.max(8, baseHealthy * healthyScale + randomBetween(-1.2, 1.2))),
        1
      );

      const diseasedGreen = Math.exp(-Math.pow((wl - 565) / 52, 2)) * 15 * (1 - decayPenalty);
      const diseasedRed = wl >= 620 ? ((wl - 620) / 80) * 19 : 0;
      const baseDiseased = 9 + diseasedGreen + diseasedRed + (wl - 400) * 0.035;
      const diseasedReflectance = roundTo(
        Math.min(65, Math.max(6, baseDiseased + randomBetween(-1.4, 1.4))),
        1
      );

      return {
        wavelength: wl,
        healthyReflectance,
        diseasedReflectance,
      };
    });
  }
}

/**
 * Drop-in production service that calls a real backend inference endpoint.
 */
export class ApiDetectionService implements IDetectionService {
  private readonly baseUrl: string;

  constructor(baseUrl = '/api') {
    this.baseUrl = baseUrl;
  }

  async scanUnit(unitId: string): Promise<ScanResult> {
    const res = await fetch(`${this.baseUrl}/scan?unitId=${encodeURIComponent(unitId)}`, {
      method: 'POST',
    });
    if (!res.ok) {
      throw new Error(`Scan API error: ${res.status}`);
    }
    return (await res.json()) as ScanResult;
  }

  async scanBatch(batchNumber: number, count = 5): Promise<ScanResult[]> {
    const res = await fetch(`${this.baseUrl}/scan/batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ batchNumber, count }),
    });
    if (!res.ok) {
      throw new Error(`Batch API error: ${res.status}`);
    }
    return (await res.json()) as ScanResult[];
  }

  getSpectrumProfile(results: ScanResult[], variety: AvocadoVariety = 'Hass'): SpectrumPoint[] {
    return new SimulatedDetectionService().getSpectrumProfile(results, variety);
  }
}

export const detectionService: IDetectionService = new SimulatedDetectionService();
