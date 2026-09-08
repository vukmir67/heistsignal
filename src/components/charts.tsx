'use client';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';
import type { Topic } from '@/types/domain';
import { compact } from '@/lib/utils';
export function Sparkline({ data, color = '#c95231' }: { data: Topic['history']; color?: string }) {
  return (
    <svg
      className="sparkline"
      viewBox="0 0 110 34"
      role="img"
      aria-label="View velocity over the last 48 hours"
    >
      <polyline
        points={data
          .map(
            (d, i) =>
              `${i * 13.5},${31 - (d.velocity / Math.max(1, ...data.map((x) => x.velocity))) * 27}`,
          )
          .join(' ')}
        stroke={color}
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
export function MomentumChart({
  topics,
  kind = 'velocity',
}: {
  topics: Topic[];
  kind?: 'velocity' | 'views' | 'videos';
}) {
  const colors = ['#c95231', '#4b7769', '#687791'];
  const data = (topics[0]?.history || []).map((point, i) => ({
    time: point.time,
    ...Object.fromEntries(topics.slice(0, 3).map((t) => [t.name, t.history[i]?.[kind] || 0])),
  }));
  return (
    <div className="chart-frame">
      <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
        {kind === 'videos' ? (
          <BarChart data={data}>
            <CartesianGrid vertical={false} stroke="#e9e9e3" strokeDasharray="3 4" />
            <XAxis
              dataKey="time"
              tickFormatter={(v) =>
                new Date(v).toLocaleTimeString('en', {
                  hour: '2-digit',
                  hour12: false,
                  timeZone: 'UTC',
                })
              }
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#747770', fontSize: 12 }}
            />
            <YAxis
              tick={{ fill: '#747770', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              width={42}
            />
            <Tooltip
              contentStyle={{
                background: '#ffffff',
                border: '1px solid #e4e5de',
                borderRadius: 8,
                color: '#252720',
              }}
            />
            <Bar dataKey={topics[0]?.name || ''} fill={colors[0]} radius={[3, 3, 0, 0]} />
          </BarChart>
        ) : (
          <AreaChart data={data} margin={{ top: 12, right: 8, left: 0, bottom: 0 }}>
            <defs>
              {colors.map((c, i) => (
                <linearGradient key={c} id={`gradient-${kind}-${i}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={c} stopOpacity={0.12} />
                  <stop offset="100%" stopColor={c} stopOpacity={0} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid vertical={false} stroke="#e9e9e3" strokeDasharray="3 4" />
            <XAxis
              dataKey="time"
              minTickGap={35}
              tickFormatter={(v) =>
                new Date(v).toLocaleTimeString('en', {
                  hour: '2-digit',
                  hour12: false,
                  timeZone: 'UTC',
                })
              }
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#747770', fontSize: 12 }}
              dy={8}
            />
            <YAxis
              tickFormatter={compact}
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#747770', fontSize: 12 }}
              width={43}
            />
            <Tooltip
              labelFormatter={(v) =>
                `${new Date(String(v)).toLocaleString('en', { timeZone: 'UTC' })} UTC`
              }
              formatter={(v) => compact(Number(v))}
              contentStyle={{
                background: '#ffffff',
                border: '1px solid #e4e5de',
                borderRadius: 8,
                color: '#252720',
              }}
            />
            {topics.slice(0, 3).map((t, i) => (
              <Area
                key={t.id}
                type="monotone"
                dataKey={t.name}
                stroke={colors[i]}
                strokeWidth={2}
                fill={`url(#gradient-${kind}-${i})`}
                isAnimationActive={false}
              />
            ))}
          </AreaChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
