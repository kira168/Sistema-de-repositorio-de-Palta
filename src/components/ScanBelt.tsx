import React from 'react';
import { ScanResult, UnitScanPhase } from '../engine/detectionEngine';
import { AvocadoUnit } from './AvocadoUnit';

interface ScanBeltProps {
  units: ScanResult[];
  phases: UnitScanPhase[];
  isRunning: boolean;
  manualMode: boolean;
  heatmapEnabled: boolean;
  onSelectUnit: (unit: ScanResult) => void;
}

export const ScanBelt: React.FC<ScanBeltProps> = ({
  units,
  phases,
  isRunning,
  manualMode,
  heatmapEnabled,
  onSelectUnit,
}) => {
  const isBeltMoving = isRunning && !manualMode;

  return (
    <section className="hud-panel rounded-xl p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
          <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-cyan-300">
            CONVEYOR OPTICAL SCAN BELT // 5-CHANNEL ARRAY
          </h2>
        </div>
        <span className="font-mono text-[11px] text-slate-400">
          CLICK ANY SCANNED UNIT FOR DEEP INSPECTION &amp; OVERRIDE
        </span>
      </div>

      <div
        className={`relative rounded-xl border border-cyan-500/20 bg-slate-900/60 p-3 sm:p-4 belt-track ${
          isBeltMoving ? '' : 'belt-track-paused'
        }`}
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {units.map((unit, idx) => (
            <AvocadoUnit
              key={`${unit.unitId}-${unit.seed}`}
              result={unit}
              phase={phases[idx] ?? 'complete'}
              heatmapEnabled={heatmapEnabled}
              onSelect={onSelectUnit}
            />
          ))}
        </div>
      </div>
    </section>
  );
};
