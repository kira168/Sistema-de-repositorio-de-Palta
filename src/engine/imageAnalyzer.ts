import {
  AvocadoVariety,
  DEFAULT_THRESHOLDS,
  DetectionThresholds,
  DiseaseType,
  HealthStatus,
  LesionSpot,
  RipenessStage,
  ScanResult,
  SeverityLevel,
  TextureType,
  resolvePackingDecision,
} from './detectionEngine';

/**
 * Analyzes an uploaded or camera-captured avocado image in the browser using Canvas API.
 * Computes greenness, dark necrotic pixel ratio, brownish scab ratio, and surface contrast.
 */
export async function analyzeAvocadoImage(
  imageUrl: string,
  unitId: string,
  variety: AvocadoVariety = 'Hass',
  thresholds: DetectionThresholds = DEFAULT_THRESHOLDS
): Promise<ScanResult> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Failed to load image for pixel analysis'));
    el.src = imageUrl;
  });

  const size = 96;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  ctx.drawImage(img, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);

  // Focus on central 64% region to avoid dark conveyor background
  const margin = Math.floor(size * 0.18);
  let pixelCount = 0;
  let greenDominanceSum = 0;
  let necroticPixels = 0;
  let scabPixels = 0;
  let stemNecroticPixels = 0;
  let luminanceDiffSum = 0;
  let prevLum = 0;

  const detectedSpots: LesionSpot[] = [];

  for (let y = margin; y < size - margin; y++) {
    for (let x = margin; x < size - margin; x++) {
      const idx = (y * size + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      // Skip near-black background pixels
      if (lum < 18 && r < 24 && g < 24 && b < 24) {
        continue;
      }

      pixelCount += 1;
      if (pixelCount > 1) {
        luminanceDiffSum += Math.abs(lum - prevLum);
      }
      prevLum = lum;

      const greenScore = g - (r * 0.55 + b * 0.45);
      greenDominanceSum += greenScore;

      // Dark necrotic lesion heuristic
      const isDarkNecrotic = lum < 52 && g <= r + 8;
      // Corky tan/brownish scab heuristic
      const isScab = r > g + 6 && g > b + 6 && lum >= 52 && lum < 155;

      if (isDarkNecrotic) {
        necroticPixels += 1;
        if (y < size * 0.36) stemNecroticPixels += 1;
        if (detectedSpots.length < 15 && (x + y) % 11 === 0) {
          detectedSpots.push({
            cx: Math.round((x / size) * 100),
            cy: Math.round((y / size) * 100),
            rx: 4.5,
            ry: 3.8,
            rot: (x * 13) % 180,
          });
        }
      } else if (isScab) {
        scabPixels += 1;
        if (detectedSpots.length < 15 && (x + y) % 13 === 0) {
          detectedSpots.push({
            cx: Math.round((x / size) * 100),
            cy: Math.round((y / size) * 100),
            rx: 4.0,
            ry: 3.2,
            rot: (y * 17) % 180,
          });
        }
      }
    }
  }

  const safePixels = Math.max(1, pixelCount);
  const avgGreen = greenDominanceSum / safePixels;
  const necroticRatio = (necroticPixels / safePixels) * 100;
  const scabRatio = (scabPixels / safePixels) * 100;
  const avgContrast = luminanceDiffSum / safePixels;

  const colorIndex = Math.round(Math.min(99, Math.max(52, 76 + avgGreen * 0.9)));
  const surfaceRoughness = Math.round(Math.min(95, Math.max(10, avgContrast * 3.1)));
  const decayArea = Math.round(Math.min(45, necroticRatio * 0.85 + scabRatio * 0.65) * 10) / 10;

  let status: HealthStatus = 'HEALTHY';
  let disease: DiseaseType = 'None';
  let severity: SeverityLevel = 'None';
  let texture: TextureType = 'Smooth';

  if (necroticRatio > 14) {
    status = 'CRITICAL';
    disease = stemNecroticPixels > necroticPixels * 0.45 ? 'Stem-end Rot' : 'Anthracnose';
    severity = necroticRatio > 26 ? 'High' : 'Moderate';
    texture = surfaceRoughness > 60 ? 'Rough' : 'Leathery';
  } else if (scabRatio > 10 || decayArea > 9) {
    status = 'INFECTED';
    disease = 'Avocado Scab';
    severity = scabRatio > 20 ? 'Moderate' : 'Low';
    texture = 'Corky';
  }

  const lesionCount = status === 'HEALTHY' ? 0 : Math.max(4, Math.min(15, detectedSpots.length || 5));
  const confidence = Math.round((status === 'HEALTHY' ? 98.4 : 94.6) * 10) / 10;
  const ripeness: RipenessStage = colorIndex > 88 ? 'Green' : colorIndex > 74 ? 'Breaking' : 'Ripe';
  const { action, destination } = resolvePackingDecision(
    status,
    status === 'HEALTHY' ? 0 : decayArea,
    confidence,
    ripeness,
    thresholds
  );

  return {
    unitId,
    variety,
    status,
    disease,
    severity,
    confidence,
    lesionCount,
    decayArea: status === 'HEALTHY' ? 0 : decayArea,
    texture,
    colorIndex,
    surfaceRoughness,
    caliber: 18,
    weightGrams: 215,
    ripeness,
    destination,
    action,
    seed: Math.floor(Math.random() * 90000) + 10000,
    lesionPoints: status === 'HEALTHY' ? [] : detectedSpots.slice(0, lesionCount),
    customImageUrl: imageUrl,
    isPixelAnalyzed: true,
  };
}
