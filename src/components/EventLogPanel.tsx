import React from 'react';
import { Terminal, BellRing } from 'lucide-react';
import { LogEntry } from '../engine/detectionEngine';

interface EventLogPanelProps {
  logs: LogEntry[];
  infectionRatePct: number;
  alarmThresholdPct: number;
}

export const EventLogPanel: React.FC<EventLogPanelProps> = ({
  logs,
  infectionRatePct,
  alarmThresholdPct,
}) => {
  const isAlarmActive = infectionRatePct >= alarmThresholdPct;

  return (
    <section className="hud-panel rounded-xl p-4">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-cyan-400" />
          <h3 className="font-mono text-xs font-bold uppercase tracking-widest text-cyan-300">
            REAL-TIME TELEMETRY &amp; EVENT LOG
          </h3>
        </div>

        {isAlarmActive ? (
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/60 bg-red-500/20 px-2.5 py-1 font-mono text-[11px] font-bold text-red-200 animate-pulse">
            <BellRing className="h-3.5 w-3.5 text-red-400" />
            BATCH INFECTION ALARM: {infectionRatePct.toFixed(1)}% (&ge; {alarmThresholdPct}%)
          </div>
        ) : (
          <span className="font-mono text-[11px] text-emerald-400">
            INFECTION RATE: {infectionRatePct.toFixed(1)}% (NOMINAL &lt; {alarmThresholdPct}%)
          </span>
        )}
      </div>

      <div className="max-h-32 space-y-1 overflow-y-auto rounded-lg border border-slate-800/90 bg-slate-950/80 p-2.5 font-mono text-[11px]">
        {logs.length === 0 ? (
          <div className="text-slate-500">Awaiting optical sensor events...</div>
        ) : (
          logs.map((entry) => {
            const color =
              entry.level === 'critical'
                ? 'text-red-300'
                : entry.level === 'warning'
                  ? 'text-amber-300'
                  : 'text-emerald-300';
            return (
              <div key={entry.id} className="flex flex-wrap items-baseline gap-2">
                <span className="text-slate-500">[{entry.timestamp}]</span>
                <span className="text-cyan-400">
                  B#{String(entry.batchNumber).padStart(3, '0')}
                </span>
                <span className="text-slate-300">U-{entry.unitId}</span>
                <span className={color}>{entry.message}</span>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
