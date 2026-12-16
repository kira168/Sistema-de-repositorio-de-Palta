import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { SpectrumPoint } from '../engine/detectionEngine';

interface SpectrumChartProps {
  data: SpectrumPoint[];
}

export const SpectrumChart: React.FC<SpectrumChartProps> = ({ data }) => {
  return (
    <div className="hud-panel flex flex-col rounded-xl p-4">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="font-mono text-xs font-bold uppercase tracking-widest text-cyan-300">
          OPTICAL SPECTRUM ANALYSIS
        </h3>
        <span className="font-mono text-[11px] text-slate-400">400–700 nm</span>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.12)" />
            <XAxis
              dataKey="wavelength"
              tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
              axisLine={{ stroke: 'rgba(34, 211, 238, 0.2)' }}
              tickFormatter={(v) => `${v}`}
            />
            <YAxis
              domain={[0, 100]}
              tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
              axisLine={{ stroke: 'rgba(34, 211, 238, 0.2)' }}
              tickFormatter={(v) => `${v}%`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'rgba(10, 18, 32, 0.95)',
                border: '1px solid rgba(34, 211, 238, 0.35)',
                borderRadius: '8px',
                fontSize: '12px',
                color: '#f1f5f9',
              }}
              labelFormatter={(wl) => `Wavelength: ${wl} nm`}
              formatter={(value: number, name: string) => [`${value}%`, name]}
            />
            <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
            <Line
              type="monotone"
              dataKey="healthyReflectance"
              name="Healthy Skin"
              stroke="#22c55e"
              strokeWidth={2.5}
              dot={{ r: 2.5, fill: '#22c55e' }}
              activeDot={{ r: 5 }}
            />
            <Line
              type="monotone"
              dataKey="diseasedReflectance"
              name="Diseased Skin"
              stroke="#ef4444"
              strokeWidth={2.5}
              dot={{ r: 2.5, fill: '#ef4444' }}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
