import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export default function ScoreDistribution({ data = [] }) {
  return (
    <div style={{ width: "100%", height: 280 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 10, right: 12, left: -16, bottom: 8 }}
        >
          <CartesianGrid
            stroke="#D8CFC0"
            strokeDasharray="3 3"
            vertical={false}
          />
          <XAxis
            dataKey="range"
            tick={{
              fill: "#16161D",
              fontSize: 11,
              fontFamily: "JetBrains Mono",
            }}
            axisLine={{ stroke: "#16161D", strokeWidth: 2 }}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{
              fill: "#16161D",
              fontSize: 12,
              fontFamily: "JetBrains Mono",
            }}
            axisLine={{ stroke: "#16161D", strokeWidth: 2 }}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: "#CFE0FF" }}
            contentStyle={{
              backgroundColor: "#FFFFFF",
              border: "2px solid #16161D",
              borderRadius: "10px",
              boxShadow: "3px 3px 0 #16161D",
              fontFamily: "DM Sans",
              fontWeight: 600,
            }}
            formatter={(val) => [`${val} student(s)`, "Count"]}
            labelFormatter={(label) => `Score: ${label}%`}
          />
          <Bar
            dataKey="count"
            fill="#2F5BFF"
            stroke="#16161D"
            strokeWidth={2}
            radius={[6, 6, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
