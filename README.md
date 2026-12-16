# Avocado Disease Detection System (HUD Dashboard)

Industrial sci-fi HUD simulation for real-time optical & texture inspection of avocados (`Hass`) using **Vite + React + TypeScript + Tailwind CSS + Recharts + Framer Motion**.

## Quick Start

```bash
npm install
npm run dev
```

## Architecture

- `src/engine/detectionEngine.ts`: Simulation engine, strict TypeScript types (`ScanResult`, `BatchStats`, `SpectrumPoint`, `IDetectionService`), `SimulatedDetectionService`, and a drop-in `ApiDetectionService`.
- `src/components/Header.tsx`: Title, blinking scan status, session clock, and playback/speed/manual controls.
- `src/components/ScanBelt.tsx` & `AvocadoUnit.tsx`: 5-channel conveyor belt with procedural SVG avocados, laser scan beam, status-colored bounding boxes, and lesions/scabs.
- `src/components/StatusCard.tsx`: Floating inspection card with disease, severity, confidence, lesion count, decay area, texture, color index, and recommended action.
- `src/components/BatchDonut.tsx`, `MetricsBars.tsx`, `SpectrumChart.tsx`: Real-time Recharts visualizations.
- `src/components/FooterMetrics.tsx`: Simulated CPU/GPU/TEMP telemetry, batch progress bar, and countdown timer.

## Replacing the Mock Engine with a Real API

All UI components depend only on the `IDetectionService` interface in `src/engine/detectionEngine.ts`.

1. Ensure your backend exposes `POST /api/scan/batch` returning a JSON array of `ScanResult` objects matching:

```json
[
  {
    "unitId": "02",
    "status": "INFECTED",
    "disease": "Anthracnose",
    "severity": "Moderate",
    "confidence": 97.4,
    "lesionCount": 12,
    "decayArea": 24.6,
    "texture": "Rough",
    "colorIndex": 71,
    "surfaceRoughness": 74,
    "action": "Isolate",
    "seed": 28943
  }
]
```

2. In `src/engine/detectionEngine.ts`, swap the exported service instance:

```ts
// Replace SimulatedDetectionService with ApiDetectionService:
export const detectionService: IDetectionService = new ApiDetectionService('/api');
```

No UI component changes are required.
