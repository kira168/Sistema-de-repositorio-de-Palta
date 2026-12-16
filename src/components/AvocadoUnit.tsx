import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { ZoomIn } from 'lucide-react';
import { ScanResult, UnitScanPhase, createSeededRandom } from '../engine/detectionEngine';
import { StatusCard } from './StatusCard';

interface AvocadoUnitProps {
  result: ScanResult;
  phase: UnitScanPhase;
  heatmapEnabled: boolean;
  onSelect: (unit: ScanResult) => void;
}

const BOX_COLORS = {
  HEALTHY: '#22c55e',
  CRITICAL: '#ef4444',
  INFECTED: '#f59e0b',
} as const;

export const AvocadoUnit: React.FC<AvocadoUnitProps> = ({
  result,
  phase,
  heatmapEnabled,
  onSelect,
}) => {
  const boxColor = BOX_COLORS[result.status];
  const showBox = phase === 'boxed' || phase === 'complete';
  const isScanning = phase === 'scanning';
  const isComplete = phase === 'complete';

  const { rotationDeg, scaleFactor } = useMemo(() => {
    const rand = createSeededRandom(result.seed);
    return {
      rotationDeg: Math.round((rand() - 0.5) * 16),
      scaleFactor: 0.94 + rand() * 0.12,
    };
  }, [result.seed]);

  const imageSrc = result.customImageUrl ?? '/avocados/healthy.jpg';
  const isCustomPhoto = Boolean(result.customImageUrl);

  const imageFilter = useMemo(() => {
    if (isCustomPhoto || result.status === 'HEALTHY') {
      return 'contrast(1.06) brightness(0.98)';
    }
    if (result.status === 'CRITICAL') {
      return 'contrast(1.12) brightness(0.84) saturate(0.75) sepia(0.22)';
    }
    return 'contrast(1.08) brightness(0.92) saturate(0.88) sepia(0.14)';
  }, [isCustomPhoto, result.status]);

  return (
    <motion.div
      key={`${result.unitId}-${result.seed}`}
      initial={{ opacity: 0, x: 18 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="flex flex-col"
    >
      {/* Optical Inspection Frame */}
      <button
        type="button"
        disabled={!isComplete}
        onClick={() => isComplete && onSelect(result)}
        className={`group relative flex h-44 w-full items-center justify-center overflow-hidden rounded-lg border border-slate-800/90 bg-[#0b1017] p-2 text-left transition ${
          isComplete ? 'cursor-pointer hover:border-cyan-400/60' : 'cursor-default'
        }`}
      >
        {/* Subtle HUD crosshairs */}
        <div className="pointer-events-none absolute inset-0 z-10 opacity-20">
          <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-cyan-500/40" />
          <div className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-cyan-500/40" />
        </div>

        {/* Unit Tag */}
        <span className="absolute left-2.5 top-2 z-20 rounded bg-slate-950/75 px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-widest text-cyan-400/90">
          CAM-{result.unitId}
        </span>

        {/* Inspect Hint on Hover */}
        {isComplete && (
          <span className="absolute bottom-2 right-2 z-30 inline-flex items-center gap-1 rounded bg-slate-950/85 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-cyan-300 opacity-0 transition group-hover:opacity-100">
            <ZoomIn className="h-3 w-3" />
            INSPECT
          </span>
        )}

        {/* Real Avocado Photo + Disease Lesion Overlay + Optional Heatmap */}
        <div
          className="relative flex h-40 w-40 items-center justify-center"
          style={{
            transform: `rotate(${rotationDeg}deg) scale(${scaleFactor})`,
          }}
        >
          <img
            src={imageSrc}
            alt={`Avocado Unit ${result.unitId} - ${result.status}`}
            className="h-full w-full rounded-md object-cover select-none"
            style={{ filter: imageFilter }}
            draggable={false}
          />

          {/* Procedural Disease Overlay on top of the real photo (skipped for custom uploaded photos) */}
          {!isCustomPhoto && result.status !== 'HEALTHY' && (
            <svg
              viewBox="0 0 100 100"
              className="pointer-events-none absolute inset-0 h-full w-full mix-blend-multiply"
              aria-hidden="true"
            >
              <defs>
                <radialGradient id={`necrosis-${result.unitId}-${result.seed}`}>
                  <stop offset="0%" stopColor="#140905" stopOpacity="0.95" />
                  <stop offset="55%" stopColor="#2d150b" stopOpacity="0.8" />
                  <stop offset="100%" stopColor="#3b2012" stopOpacity="0" />
                </radialGradient>
                <radialGradient id={`scab-${result.unitId}-${result.seed}`}>
                  <stop offset="0%" stopColor="#c27828" stopOpacity="0.92" />
                  <stop offset="60%" stopColor="#854d0e" stopOpacity="0.78" />
                  <stop offset="100%" stopColor="#451a03" stopOpacity="0" />
                </radialGradient>
              </defs>

              {result.disease === 'Stem-end Rot' && (
                <ellipse
                  cx="50"
                  cy="26"
                  rx="16"
                  ry="12"
                  fill={`url(#necrosis-${result.unitId}-${result.seed})`}
                />
              )}

              {result.lesionPoints.map((spot, i) => (
                <ellipse
                  key={i}
                  cx={spot.cx}
                  cy={spot.cy}
                  rx={spot.rx}
                  ry={spot.ry}
                  transform={`rotate(${spot.rot} ${spot.cx} ${spot.cy})`}
                  fill={
                    result.disease === 'Avocado Scab'
                      ? `url(#scab-${result.unitId}-${result.seed})`
                      : `url(#necrosis-${result.unitId}-${result.seed})`
                  }
                />
              ))}
            </svg>
          )}

          {/* Grad-CAM / Thermal Heatmap Overlay */}
          {heatmapEnabled && isComplete && (
            <svg
              viewBox="0 0 100 100"
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <defs>
                <radialGradient id={`heat-${result.unitId}-${result.seed}`}>
                  <stop offset="0%" stopColor="#ef4444" stopOpacity="0.85" />
                  <stop offset="45%" stopColor="#f59e0b" stopOpacity="0.55" />
                  <stop offset="80%" stopColor="#22d3ee" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                </radialGradient>
                <radialGradient id={`heat-healthy-${result.unitId}-${result.seed}`}>
                  <stop offset="0%" stopColor="#22c55e" stopOpacity="0.28" />
                  <stop offset="70%" stopColor="#06b6d4" stopOpacity="0.12" />
                  <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                </radialGradient>
              </defs>

              {result.lesionPoints.length === 0 ? (
                <ellipse
                  cx="50"
                  cy="52"
                  rx="24"
                  ry="32"
                  fill={`url(#heat-healthy-${result.unitId}-${result.seed})`}
                />
              ) : (
                result.lesionPoints.map((spot, i) => (
                  <circle
                    key={i}
                    cx={spot.cx}
                    cy={spot.cy}
                    r={Math.max(spot.rx, spot.ry) * 2.5}
                    fill={`url(#heat-${result.unitId}-${result.seed})`}
                  />
                ))
              )}
            </svg>
          )}
        </div>

        {/* Laser Scan Line */}
        {isScanning && (
          <div className="animate-scan-beam pointer-events-none absolute left-3 right-3 z-20 h-0.5 bg-cyan-400 shadow-[0_0_12px_2px_rgba(34,211,238,0.85)]" />
        )}

        {/* Bounding Box with Corner Brackets */}
        {showBox && (
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.22 }}
            className="pointer-events-none absolute inset-3.5 z-20"
          >
            <span
              className="absolute left-0 top-0 h-4 w-4 border-l-2 border-t-2"
              style={{ borderColor: boxColor }}
            />
            <span
              className="absolute right-0 top-0 h-4 w-4 border-r-2 border-t-2"
              style={{ borderColor: boxColor }}
            />
            <span
              className="absolute bottom-0 left-0 h-4 w-4 border-b-2 border-l-2"
              style={{ borderColor: boxColor }}
            />
            <span
              className="absolute bottom-0 right-0 h-4 w-4 border-b-2 border-r-2"
              style={{ borderColor: boxColor }}
            />

            <span
              className="absolute -top-2 right-1 rounded px-1.5 py-0.5 font-mono text-[9px] font-bold text-slate-950"
              style={{ backgroundColor: boxColor }}
            >
              {result.confidence.toFixed(0)}%
            </span>
          </motion.div>
        )}
      </button>

      {/* Floating Info Card */}
      <StatusCard result={result} phase={phase} />
    </motion.div>
  );
};
