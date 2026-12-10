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
            stroke="#dedfd8"
            strokeDasharray="3 3"
            vertical={false}
          />
          <XAxis
            dataKey="range"
            tick={{
              fill: "#252c29",
              fontSize: 11,
              fontFamily: "JetBrains Mono",
            }}
            axisLine={{ stroke: "#252c29", strokeWidth: 1 }}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{
              fill: "#252c29",
              fontSize: 12,
              fontFamily: "JetBrains Mono",
            }}
            axisLine={{ stroke: "#252c29", strokeWidth: 1 }}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: "#edf2ef" }}
            contentStyle={{
              backgroundColor: "#FFFFFF",
              border: "1px solid #dedfd8",
              borderRadius: "10px",
              boxShadow: "none",
              fontFamily: "DM Sans",
              fontWeight: 600,
            }}
            formatter={(val) => [`${val} student(s)`, "Count"]}
            labelFormatter={(label) => `Score: ${label}%`}
          />
          <Bar
            dataKey="count"
            fill="#285b4b"
            stroke="#dedfd8"
            strokeWidth={2}
            radius={[6, 6, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
