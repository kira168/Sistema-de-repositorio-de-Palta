import React from 'react';
import { Sliders, CheckCircle2, AlertTriangle, Trash2 } from 'lucide-react';
import { DetectionThresholds, SortingGateCounts } from '../engine/detectionEngine';

interface PackingAndControlsBarProps {
  gates: SortingGateCounts;
  thresholds: DetectionThresholds;
  onThresholdsChange: (next: DetectionThresholds) => void;
}

export const PackingAndControlsBar: React.FC<PackingAndControlsBarProps> = ({
  gates,
  thresholds,
  onThresholdsChange,
}) => {
  const total = Math.max(1, gates.approved + gates.isolated + gates.discarded);

  return (
    <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      {/* Sorting Gates */}
      <div className="hud-panel rounded-xl p-4 xl:col-span-6">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-mono text-xs font-bold uppercase tracking-widest text-cyan-300">
            AUTOMATED SORTING GATES // OUTPUT BINS
          </h3>
          <span className="font-mono text-[11px] text-slate-400">LIVE DIVERTERS</span>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 p-3">
            <div className="flex items-center gap-1.5 text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              <span className="font-mono text-[11px] font-bold">GATE A: APPROVE</span>
            </div>
            <div className="mt-1.5 flex items-baseline justify-between font-mono">
              <span className="text-2xl font-bold text-slate-50">{gates.approved}</span>
              <span className="text-xs text-emerald-300">
                {((gates.approved / total) * 100).toFixed(0)}%
              </span>
            </div>
            <span className="text-[10px] text-slate-400">Export / Fresh Market</span>
          </div>

          <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 p-3">
            <div className="flex items-center gap-1.5 text-amber-300">
              <AlertTriangle className="h-4 w-4" />
              <span className="font-mono text-[11px] font-bold">GATE B: ISOLATE</span>
            </div>
            <div className="mt-1.5 flex items-baseline justify-between font-mono">
              <span className="text-2xl font-bold text-slate-50">{gates.isolated}</span>
              <span className="text-xs text-amber-300">
                {((gates.isolated / total) * 100).toFixed(0)}%
              </span>
            </div>
            <span className="text-[10px] text-slate-400">Quarantine / Pulp</span>
          </div>

          <div className="rounded-lg border border-red-500/35 bg-red-500/10 p-3">
            <div className="flex items-center gap-1.5 text-red-300">
              <Trash2 className="h-4 w-4" />
              <span className="font-mono text-[11px] font-bold">GATE C: DISCARD</span>
            </div>
            <div className="mt-1.5 flex items-baseline justify-between font-mono">
              <span className="text-2xl font-bold text-slate-50">{gates.discarded}</span>
              <span className="text-xs text-red-300">
                {((gates.discarded / total) * 100).toFixed(0)}%
              </span>
            </div>
            <span className="text-[10px] text-slate-400">Bio-Waste / Reject</span>
          </div>
        </div>
      </div>

      {/* Threshold Calibration */}
      <div className="hud-panel rounded-xl p-4 xl:col-span-6">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Sliders className="h-3.5 w-3.5 text-cyan-400" />
            <h3 className="font-mono text-xs font-bold uppercase tracking-widest text-cyan-300">
              INSPECTION THRESHOLD CALIBRATION
            </h3>
          </div>
          <span className="font-mono text-[11px] text-slate-400">QA TOLERANCE</span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
            <div className="flex items-center justify-between font-mono text-[11px]">
              <span className="text-slate-400">MIN CONFIDENCE</span>
              <span className="font-bold text-cyan-300">{thresholds.minConfidence}%</span>
            </div>
            <input
              type="range"
              min={85}
              max={99}
              step={1}
              value={thresholds.minConfidence}
              onChange={(e) =>
                onThresholdsChange({ ...thresholds, minConfidence: Number(e.target.value) })
              }
              className="mt-2 h-1.5 w-full cursor-pointer accent-cyan-400"
            />
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
            <div className="flex items-center justify-between font-mono text-[11px]">
              <span className="text-slate-400">MAX DECAY AREA</span>
              <span className="font-bold text-amber-300">{thresholds.maxDecayArea}%</span>
            </div>
            <input
              type="range"
              min={5}
              max={35}
              step={1}
              value={thresholds.maxDecayArea}
              onChange={(e) =>
                onThresholdsChange({ ...thresholds, maxDecayArea: Number(e.target.value) })
              }
              className="mt-2 h-1.5 w-full cursor-pointer accent-amber-400"
            />
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
            <div className="flex items-center justify-between font-mono text-[11px]">
              <span className="text-slate-400">ALARM LIMIT</span>
              <span className="font-bold text-red-300">{thresholds.alarmThresholdPct}%</span>
            </div>
            <input
              type="range"
              min={15}
              max={60}
              step={5}
              value={thresholds.alarmThresholdPct}
              onChange={(e) =>
                onThresholdsChange({
                  ...thresholds,
                  alarmThresholdPct: Number(e.target.value),
                })
              }
              className="mt-2 h-1.5 w-full cursor-pointer accent-red-400"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
