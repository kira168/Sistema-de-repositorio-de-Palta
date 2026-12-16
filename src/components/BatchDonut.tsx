import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { BatchStats } from '../engine/detectionEngine';

interface BatchDonutProps {
  stats: BatchStats;
}

const COLORS = ['#22c55e', '#ef4444', '#f59e0b'];

export const BatchDonut: React.FC<BatchDonutProps> = ({ stats }) => {
  const total = Math.max(1, stats.totalScanned);
  const data = [
    { name: 'Healthy', value: stats.healthyCount, pct: ((stats.healthyCount / total) * 100).toFixed(1) },
    {
      name: 'Anthracnose & Rot',
      value: stats.criticalCount,
      pct: ((stats.criticalCount / total) * 100).toFixed(1),
    },
    { name: 'Avocado Scab', value: stats.scabCount, pct: ((stats.scabCount / total) * 100).toFixed(1) },
  ];

  return (
    <div className="hud-panel flex flex-col rounded-xl p-4">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="font-mono text-xs font-bold uppercase tracking-widest text-cyan-300">
          BATCH HEALTH DISTRIBUTION
        </h3>
        <span className="font-mono text-[11px] text-slate-400">CUMULATIVE</span>
      </div>

      <div className="relative h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={54}
              outerRadius={78}
              paddingAngle={3}
              dataKey="value"
              stroke="none"
            >
              {data.map((entry, idx) => (
                <Cell key={entry.name} fill={COLORS[idx]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: 'rgba(10, 18, 32, 0.95)',
                border: '1px solid rgba(34, 211, 238, 0.35)',
                borderRadius: '8px',
                fontSize: '12px',
                color: '#f1f5f9',
              }}
              formatter={(value: number, name: string) => [
                `${value} units (${((value / total) * 100).toFixed(1)}%)`,
                name,
              ]}
            />
          </PieChart>
        </ResponsiveContainer>

        {/* Center Total Overlay */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-2xl font-bold text-slate-50">
            {stats.totalScanned}
          </span>
          <span className="font-mono text-[10px] uppercase tracking-widest text-cyan-300/80">
            SCANNED
          </span>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-2 grid grid-cols-3 gap-2 border-t border-slate-800/80 pt-3 text-center">
        {data.map((item, idx) => (
          <div key={item.name} className="rounded-lg bg-slate-900/70 px-2 py-1.5">
            <div className="flex items-center justify-center gap-1.5">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: COLORS[idx] }}
              />
              <span className="truncate text-[10px] font-medium text-slate-300">
                {item.name}
              </span>
            </div>
            <div className="mt-0.5 font-mono text-xs font-bold text-slate-100">
              {item.pct}%{' '}
              <span className="text-[10px] font-normal text-slate-400">({item.value})</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
