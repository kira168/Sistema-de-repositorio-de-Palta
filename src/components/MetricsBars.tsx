import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { ScanResult, UnitScanPhase } from '../engine/detectionEngine';

interface MetricsBarsProps {
  units: ScanResult[];
  phases: UnitScanPhase[];
}

export const MetricsBars: React.FC<MetricsBarsProps> = ({ units, phases }) => {
  const chartData = units.map((u, idx) => {
    const ready = phases[idx] === 'complete';
    return {
      unit: `U-${u.unitId}`,
      greenness: ready ? u.colorIndex : 0,
      roughness: ready ? u.surfaceRoughness : 0,
    };
  });

  return (
    <div className="hud-panel flex flex-col rounded-xl p-4">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="font-mono text-xs font-bold uppercase tracking-widest text-cyan-300">
          COLOR &amp; TEXTURE METRICS
        </h3>
        <span className="font-mono text-[11px] text-slate-400">PER UNIT</span>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.12)" />
            <XAxis
              dataKey="unit"
              tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
              axisLine={{ stroke: 'rgba(34, 211, 238, 0.2)' }}
            />
            <YAxis
              domain={[0, 100]}
              tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
              axisLine={{ stroke: 'rgba(34, 211, 238, 0.2)' }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'rgba(10, 18, 32, 0.95)',
                border: '1px solid rgba(34, 211, 238, 0.35)',
                borderRadius: '8px',
                fontSize: '12px',
                color: '#f1f5f9',
              }}
            />
            <Legend
              wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }}
            />
            <Bar
              dataKey="greenness"
              name="Greenness Index"
              fill="#22c55e"
              radius={[4, 4, 0, 0]}
              maxBarSize={24}
            />
            <Bar
              dataKey="roughness"
              name="Surface Roughness"
              fill="#f59e0b"
              radius={[4, 4, 0, 0]}
              maxBarSize={24}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
