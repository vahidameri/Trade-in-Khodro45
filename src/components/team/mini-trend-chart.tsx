"use client";

import { LineChart, Line, ResponsiveContainer, YAxis } from "recharts";

export function MiniTrendChart({ points }: { points: { actual: number; ideal: number }[] }) {
  if (points.length < 2) {
    return <div className="flex h-14 items-center justify-center text-xs text-slate-300">داده ناکافی</div>;
  }

  return (
    <div className="h-14 w-full" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 4, right: 4, left: 4, bottom: 4 }}>
          <YAxis domain={[0, 100]} hide />
          <Line type="monotone" dataKey="ideal" stroke="#cbd5e1" strokeDasharray="4 3" dot={false} strokeWidth={1.5} />
          <Line type="monotone" dataKey="actual" stroke="#4f46e5" dot={false} strokeWidth={2} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
