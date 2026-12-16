import React from 'react';
import { Cpu, Activity, Thermometer, Timer } from 'lucide-react';
import { SystemTelemetry } from '../engine/detectionEngine';

interface FooterMetricsProps {
  telemetry: SystemTelemetry;
  batchNumber: number;
  progress: number;
  nextScanSeconds: number;
  manualMode: boolean;
}

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const FooterMetrics: React.FC<FooterMetricsProps> = ({
  telemetry,
  batchNumber,
  progress,
  nextScanSeconds,
  manualMode,
}) => {
  return (
    <footer className="hud-panel rounded-xl px-4 py-3 sm:px-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* System Telemetry */}
        <div className="flex flex-wrap items-center gap-4 font-mono text-xs">
          <span className="font-bold tracking-wider text-cyan-300">SYSTEM METRICS:</span>

          <div className="flex items-center gap-1.5 text-slate-300">
            <Cpu className="h-3.5 w-3.5 text-cyan-400" />
            <span className="text-slate-500">CPU</span>
            <span className="font-semibold text-slate-100">{telemetry.cpu}%</span>
          </div>

          <span className="text-slate-700">|</span>

          <div className="flex items-center gap-1.5 text-slate-300">
            <Activity className="h-3.5 w-3.5 text-emerald-400" />
            <span className="text-slate-500">GPU</span>
            <span className="font-semibold text-slate-100">{telemetry.gpu}%</span>
          </div>

          <span className="text-slate-700">|</span>

          <div className="flex items-center gap-1.5 text-slate-300">
            <Thermometer className="h-3.5 w-3.5 text-amber-400" />
            <span className="text-slate-500">TEMP</span>
            <span className="font-semibold text-slate-100">{telemetry.temp}°C</span>
          </div>
        </div>

        {/* Batch Progress Bar */}
        <div className="flex flex-1 items-center gap-3 lg:max-w-md">
          <span className="shrink-0 font-mono text-xs font-semibold text-cyan-200">
            PROCESSING BATCH {String(batchNumber).padStart(3, '0')}…
          </span>
          <div className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-slate-800/90 border border-cyan-500/20">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all duration-300 shadow-[0_0_10px_rgba(34,211,238,0.6)]"
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="w-10 text-right font-mono text-xs font-bold text-cyan-300">
            {progress}%
          </span>
        </div>

        {/* Next Scan Countdown */}
        <div className="flex items-center gap-2 font-mono text-xs">
          <Timer className="h-4 w-4 text-cyan-400" />
          <span className="text-slate-400">NEXT SCAN:</span>
          <span className="rounded border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 font-bold text-cyan-300">
            {manualMode ? 'MANUAL' : formatCountdown(nextScanSeconds)}
          </span>
        </div>
      </div>
    </footer>
  );
};
