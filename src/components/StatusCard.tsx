import React from 'react';
import { CheckCircle2, AlertTriangle, ShieldAlert, ScanLine } from 'lucide-react';
import { ScanResult, UnitScanPhase } from '../engine/detectionEngine';

interface StatusCardProps {
  result: ScanResult;
  phase: UnitScanPhase;
}

const STATUS_STYLES = {
  HEALTHY: {
    border: 'border-emerald-500/40',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
    accent: 'text-emerald-400',
    glow: 'shadow-[0_0_18px_rgba(34,197,94,0.12)]',
    action: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  },
  CRITICAL: {
    border: 'border-red-500/45',
    badge: 'bg-red-500/15 text-red-300 border-red-500/40',
    accent: 'text-red-400',
    glow: 'shadow-[0_0_18px_rgba(239,68,68,0.16)]',
    action: 'bg-red-500/20 text-red-300 border-red-500/40',
  },
  INFECTED: {
    border: 'border-amber-500/45',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
    accent: 'text-amber-400',
    glow: 'shadow-[0_0_18px_rgba(245,158,11,0.14)]',
    action: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  },
} as const;

export const StatusCard: React.FC<StatusCardProps> = ({ result, phase }) => {
  if (phase !== 'complete') {
    return (
      <div className="mt-2 rounded-lg border border-cyan-500/30 bg-slate-900/80 p-3 backdrop-blur-md">
        <div className="flex items-center justify-between border-b border-cyan-500/20 pb-2">
          <span className="font-mono text-xs font-semibold text-cyan-300">
            UNIT {result.unitId}
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-cyan-400 animate-pulse">
            <ScanLine className="h-3 w-3" />
            {phase === 'boxed' ? 'CLASSIFYING...' : 'SCANNING...'}
          </span>
        </div>
        <div className="mt-2.5 space-y-2">
          <div className="h-2.5 w-3/4 animate-pulse rounded bg-cyan-500/15" />
          <div className="grid grid-cols-2 gap-1.5">
            <div className="h-6 animate-pulse rounded bg-slate-800/80" />
            <div className="h-6 animate-pulse rounded bg-slate-800/80" />
            <div className="h-6 animate-pulse rounded bg-slate-800/80" />
            <div className="h-6 animate-pulse rounded bg-slate-800/80" />
          </div>
        </div>
      </div>
    );
  }

  const style = STATUS_STYLES[result.status];
  const StatusIcon =
    result.status === 'HEALTHY'
      ? CheckCircle2
      : result.status === 'CRITICAL'
        ? ShieldAlert
        : AlertTriangle;

  return (
    <div
      className={`mt-2 rounded-lg border bg-slate-950/85 p-3 backdrop-blur-md transition-all duration-300 ${style.border} ${style.glow}`}
    >
      {/* Card Header */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
        <div className="flex items-center gap-1.5">
          <StatusIcon className={`h-4 w-4 shrink-0 ${style.accent}`} />
          <span className="font-mono text-xs font-bold tracking-wide text-slate-100">
            UNIT {result.unitId}
          </span>
          {result.isOverridden && (
            <span className="rounded bg-cyan-500/20 px-1 py-0.5 font-mono text-[8px] font-bold text-cyan-300">
              OVR
            </span>
          )}
        </div>
        <span
          className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wider ${style.badge}`}
        >
          {result.status}
        </span>
      </div>

      {/* Disease & Severity */}
      <div className="mt-2 flex items-center justify-between text-xs">
        <div>
          <span className="block text-[10px] uppercase tracking-wider text-slate-500">
            Disease
          </span>
          <span className="font-semibold text-slate-100">{result.disease}</span>
        </div>
        <div className="text-right">
          <span className="block text-[10px] uppercase tracking-wider text-slate-500">
            Severity
          </span>
          <span className={`font-mono font-semibold ${style.accent}`}>{result.severity}</span>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="mt-2.5 grid grid-cols-2 gap-1.5 font-mono text-[11px]">
        <div className="rounded bg-slate-900/90 px-2 py-1">
          <span className="block text-[9px] text-slate-500">CONFIDENCE</span>
          <span className="font-semibold text-cyan-300">{result.confidence.toFixed(1)}%</span>
        </div>
        <div className="rounded bg-slate-900/90 px-2 py-1">
          <span className="block text-[9px] text-slate-500">LESIONS</span>
          <span className="font-semibold text-slate-200">{result.lesionCount}</span>
        </div>
        <div className="rounded bg-slate-900/90 px-2 py-1">
          <span className="block text-[9px] text-slate-500">DECAY AREA</span>
          <span className="font-semibold text-slate-200">{result.decayArea.toFixed(1)}%</span>
        </div>
        <div className="rounded bg-slate-900/90 px-2 py-1">
          <span className="block text-[9px] text-slate-500">CAL / WEIGHT</span>
          <span className="font-semibold text-slate-200">
            C{result.caliber} • {result.weightGrams}g
          </span>
        </div>
      </div>

      {/* Ripeness & Destination */}
      <div className="mt-2 flex items-center justify-between text-[11px]">
        <span className="text-slate-400">
          {result.ripeness} • <strong className="font-mono text-slate-200">{result.texture}</strong>
        </span>
        <span className="font-mono text-[10px] font-semibold text-cyan-300">
          {result.destination}
        </span>
      </div>

      {/* Color Index & Action */}
      <div className="mt-2 flex items-center justify-between border-t border-slate-800/80 pt-2 text-[11px]">
        <span className="font-mono text-slate-400">
          Color Idx: <strong className="text-slate-200">{result.colorIndex}</strong>
        </span>
        <span className={`rounded border px-2 py-0.5 font-mono text-[10px] font-bold ${style.action}`}>
          {result.action.toUpperCase()}
        </span>
      </div>
    </div>
  );
};
