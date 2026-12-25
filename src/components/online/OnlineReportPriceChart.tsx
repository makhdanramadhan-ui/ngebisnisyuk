"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatRupiah } from "@/lib/client/format";
import { tx, useLocale } from "@/lib/client/locale";

type PriceChartDatum = {
  name: string;
  price: number;
  isUser: boolean;
};

export function OnlineReportPriceChart({ data }: { data: PriceChartDatum[] }) {
  const { locale } = useLocale();
  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 20, left: 10, bottom: 4 }}>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="color-mix(in oklab, var(--line) 12%, transparent)"
            horizontal={false}
          />
          <XAxis
            type="number"
            tick={{ fill: "var(--muted)", fontSize: 11 }}
            tickFormatter={(v) => `${Math.round(Number(v) / 1000)}${tx(locale, "rb", "k")}`}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={130}
            tick={{ fill: "var(--body)", fontSize: 11 }}
          />
          <Tooltip
            cursor={{ fill: "color-mix(in oklab, var(--line) 6%, transparent)" }}
            contentStyle={{
              backgroundColor: "var(--surface)",
              color: "var(--strong)",
              borderRadius: 12,
              border: "1px solid color-mix(in oklab, var(--line) 14%, transparent)",
              fontSize: 12,
            }}
            formatter={(value) => [formatRupiah(Number(value)), tx(locale, "Harga", "Price")]}
          />
          <Bar dataKey="price" radius={[0, 6, 6, 0]} barSize={18}>
            {data.map((entry, idx) => (
              <Cell key={idx} fill={entry.isUser ? "var(--chart-1)" : "var(--chart-4)"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
