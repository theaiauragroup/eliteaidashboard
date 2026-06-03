"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { Stage, STAGE_LABELS } from "@/lib/mock-data";
import { formatCurrency } from "@/lib/utils";

const COLORS: Record<Stage, string> = {
  new: "#8a8a93",
  qualified: "#00d2ef",
  demo_booked: "#625fff",
  agreement_sent: "#3080ff",
  signed: "#00c758",
  in_development: "#155dfc",
  active: "#00c758",
  lost: "#fb2c36",
};

type TooltipPayload = {
  active?: boolean;
  payload?: { payload: { name: string; value: number; count: number; stage: Stage } }[];
};

function CustomTooltip({ active, payload }: TooltipPayload) {
  if (!active || !payload || !payload.length) return null;
  const d = payload[0].payload;
  return (
    <div
      style={{
        background: "#131316",
        border: `1px solid ${COLORS[d.stage]}`,
        padding: "10px 14px",
        minWidth: 180,
        fontFamily: "var(--font-geist-mono)",
        boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
      }}
    >
      <div
        style={{
          fontSize: 10,
          textTransform: "uppercase",
          letterSpacing: "0.16em",
          color: COLORS[d.stage],
          marginBottom: 6,
        }}
      >
        {d.name}
      </div>
      <div
        style={{
          fontSize: 20,
          color: "#fafafa",
          fontWeight: 700,
          letterSpacing: "-0.03em",
          fontFeatureSettings: '"tnum"',
          marginBottom: 2,
        }}
      >
        {formatCurrency(d.value)}
      </div>
      <div style={{ fontSize: 11, color: "#8a8a93" }}>
        {d.count} {d.count === 1 ? "deal" : "deals"}
      </div>
    </div>
  );
}

export function PipelineChart({
  data,
}: {
  data: { stage: Stage; count: number; value: number }[];
}) {
  const chartData = data.map((d) => ({
    name: STAGE_LABELS[d.stage],
    value: d.value,
    count: d.count,
    stage: d.stage,
  }));

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          margin={{ top: 20, right: 10, left: 0, bottom: 0 }}
        >
          <XAxis
            dataKey="name"
            tick={{ fill: "#8a8a93", fontSize: 10, fontFamily: "var(--font-geist-mono)" }}
            axisLine={{ stroke: "#232328" }}
            tickLine={false}
            interval={0}
            angle={-15}
            textAnchor="end"
            height={50}
          />
          <YAxis
            tick={{ fill: "#8a8a93", fontSize: 10, fontFamily: "var(--font-geist-mono)" }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) =>
              v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`
            }
          />
          <Tooltip
            cursor={{ fill: "rgba(48, 128, 255, 0.08)" }}
            content={<CustomTooltip />}
            wrapperStyle={{ outline: "none" }}
          />
          <Bar dataKey="value" radius={[0, 0, 0, 0]}>
            {chartData.map((entry) => (
              <Cell key={entry.stage} fill={COLORS[entry.stage]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
