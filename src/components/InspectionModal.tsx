import React, { useState } from 'react';
import { X, Flame, ShieldAlert, CheckCircle2, AlertTriangle, Crosshair } from 'lucide-react';
import { RecommendedAction, ScanResult } from '../engine/detectionEngine';

interface InspectionModalProps {
  unit: ScanResult | null;
  initialHeatmap: boolean;
  onClose: () => void;
  onOverrideAction: (unitId: string, seed: number, action: RecommendedAction) => void;
}

const OVERRIDE_ACTIONS: { action: RecommendedAction; label: string; cls: string }[] = [
  {
    action: 'Approve',
    label: 'Approve (Export)',
    cls: 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25',
  },
  {
    action: 'Monitor',
    label: 'Monitor (Local)',
    cls: 'border-cyan-500/50 bg-cyan-500/15 text-cyan-300 hover:bg-cyan-500/25',
  },
  {
    action: 'Isolate',
    label: 'Isolate (Quarantine)',
    cls: 'border-amber-500/50 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25',
  },
  {
    action: 'Discard',
    label: 'Discard (Reject)',
    cls: 'border-red-500/50 bg-red-500/15 text-red-300 hover:bg-red-500/25',
  },
];

export const InspectionModal: React.FC<InspectionModalProps> = ({
  unit,
  initialHeatmap,
  onClose,
  onOverrideAction,
}) => {
  const [showHeatmap, setShowHeatmap] = useState(initialHeatmap);

  if (!unit) return null;

  const imageSrc = unit.customImageUrl ?? '/avocados/healthy.jpg';
  const StatusIcon =
    unit.status === 'HEALTHY'
      ? CheckCircle2
      : unit.status === 'CRITICAL'
        ? ShieldAlert
        : AlertTriangle;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="hud-panel hud-panel-glow w-full max-w-3xl rounded-2xl p-5 text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-cyan-500/20 pb-3">
          <div className="flex items-center gap-2.5">
            <StatusIcon
              className={`h-5 w-5 ${
                unit.status === 'HEALTHY'
                  ? 'text-emerald-400'
                  : unit.status === 'CRITICAL'
                    ? 'text-red-400'
                    : 'text-amber-400'
              }`}
            />
            <div>
              <h3 className="font-mono text-sm font-bold tracking-wider text-cyan-200">
                DEEP OPTICAL INSPECTION // UNIT {unit.unitId} ({unit.variety})
              </h3>
              <p className="font-mono text-[11px] text-slate-400">
                {unit.isPixelAnalyzed
                  ? 'SOURCE: LIVE PIXEL ANALYSIS (CANVAS)'
                  : 'SOURCE: HYPERSPECTRAL SIMULATION'}
                {unit.isOverridden ? ' • MANUAL OVERRIDE APPLIED' : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowHeatmap((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold transition ${
                showHeatmap
                  ? 'border-orange-400/60 bg-orange-500/20 text-orange-200'
                  : 'border-slate-700 bg-slate-800/70 text-slate-300'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              {showHeatmap ? 'Heatmap ON' : 'Heatmap OFF'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 bg-slate-800/70 p-1.5 text-slate-300 hover:border-cyan-400/50 hover:text-cyan-200"
              aria-label="Close inspection modal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* Zoomed Image + Lesion Markers + Heatmap */}
          <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-xl border border-cyan-500/25 bg-[#070c14]">
            <img
              src={imageSrc}
              alt={`Zoomed Unit ${unit.unitId}`}
              className="h-full w-full object-cover"
            />

            {/* Lesion + Heatmap Overlay */}
            <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 h-full w-full">
              <defs>
                <radialGradient id="modal-heat">
                  <stop offset="0%" stopColor="#ef4444" stopOpacity="0.82" />
                  <stop offset="45%" stopColor="#f59e0b" stopOpacity="0.52" />
                  <stop offset="80%" stopColor="#22d3ee" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                </radialGradient>
              </defs>

              {!unit.customImageUrl &&
                unit.lesionPoints.map((spot, i) => (
                  <ellipse
                    key={`lesion-${i}`}
                    cx={spot.cx}
                    cy={spot.cy}
                    rx={spot.rx}
                    ry={spot.ry}
                    transform={`rotate(${spot.rot} ${spot.cx} ${spot.cy})`}
                    fill={unit.disease === 'Avocado Scab' ? 'rgba(180,83,9,0.75)' : 'rgba(20,9,5,0.82)'}
                  />
                ))}

              {showHeatmap &&
                unit.lesionPoints.map((spot, i) => (
                  <circle
                    key={`heat-${i}`}
                    cx={spot.cx}
                    cy={spot.cy}
                    r={Math.max(spot.rx, spot.ry) * 2.4}
                    fill="url(#modal-heat)"
                  />
                ))}

              {unit.lesionPoints.map((spot, i) => (
                <g key={`pin-${i}`}>
                  <circle
                    cx={spot.cx}
                    cy={spot.cy}
                    r={2.2}
                    fill="none"
                    stroke="#22d3ee"
                    strokeWidth="0.6"
                  />
                  <text
                    x={spot.cx + 2.8}
                    y={spot.cy - 1.5}
                    fill="#22d3ee"
                    fontSize="3.2"
                    fontFamily="JetBrains Mono"
                  >
                    L{i + 1}
                  </text>
                </g>
              ))}
            </svg>

            <div className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5 rounded bg-slate-950/80 px-2 py-1 font-mono text-[10px] text-cyan-300">
              <Crosshair className="h-3 w-3" />
              <span>{unit.lesionPoints.length} DETECTED REGIONS</span>
            </div>
          </div>

          {/* Telemetry & Manual Override */}
          <div className="flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5">
                  <span className="block text-[10px] text-slate-500">STATUS / DISEASE</span>
                  <span className="font-bold text-slate-100">
                    {unit.status} • {unit.disease}
                  </span>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5">
                  <span className="block text-[10px] text-slate-500">CONFIDENCE</span>
                  <span className="font-bold text-cyan-300">{unit.confidence.toFixed(1)}%</span>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5">
                  <span className="block text-[10px] text-slate-500">DECAY AREA / LESIONS</span>
                  <span className="font-bold text-slate-100">
                    {unit.decayArea.toFixed(1)}% ({unit.lesionCount})
                  </span>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5">
                  <span className="block text-[10px] text-slate-500">CALIBER / WEIGHT</span>
                  <span className="font-bold text-slate-100">
                    CAL-{unit.caliber} ({unit.weightGrams}g)
                  </span>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5">
                  <span className="block text-[10px] text-slate-500">RIPENESS / TEXTURE</span>
                  <span className="font-bold text-slate-100">
                    {unit.ripeness} • {unit.texture}
                  </span>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5">
                  <span className="block text-[10px] text-slate-500">DESTINATION</span>
                  <span className="font-bold text-emerald-300">{unit.destination}</span>
                </div>
              </div>

              {/* Lesion Coordinate List */}
              <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Lesion ROI Coordinates (Normalized %)
                </span>
                {unit.lesionPoints.length === 0 ? (
                  <p className="mt-1 font-mono text-xs text-emerald-400">
                    No surface anomalies detected.
                  </p>
                ) : (
                  <div className="mt-1.5 flex max-h-20 flex-wrap gap-1.5 overflow-y-auto font-mono text-[10px]">
                    {unit.lesionPoints.map((p, idx) => (
                      <span
                        key={idx}
                        className="rounded border border-cyan-500/25 bg-slate-950/80 px-1.5 py-0.5 text-cyan-200"
                      >
                        L{idx + 1}: ({Math.round(p.cx)},{Math.round(p.cy)})
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Operator Manual Override */}
            <div className="border-t border-slate-800 pt-3">
              <span className="mb-2 block font-mono text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                Operator Manual Override
              </span>
              <div className="grid grid-cols-2 gap-2">
                {OVERRIDE_ACTIONS.map((item) => (
                  <button
                    key={item.action}
                    type="button"
                    onClick={() => {
                      onOverrideAction(unit.unitId, unit.seed, item.action);
                      onClose();
                    }}
                    className={`rounded-lg border px-2.5 py-1.5 font-mono text-xs font-semibold transition ${item.cls}`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
