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

export default function QuestionDifficulty({ data = [] }) {
  const chartData = data.map((item, idx) => ({
    ...item,
    label: `Q${idx + 1}`,
  }));

  return (
    <div style={{ width: "100%", height: 280 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          margin={{ top: 10, right: 12, left: -12, bottom: 8 }}
        >
          <CartesianGrid
            stroke="#D8CFC0"
            strokeDasharray="3 3"
            vertical={false}
          />
          <XAxis
            dataKey="label"
            tick={{
              fill: "#16161D",
              fontSize: 12,
              fontFamily: "JetBrains Mono",
            }}
            axisLine={{ stroke: "#16161D", strokeWidth: 2 }}
            tickLine={false}
          />
          <YAxis
            domain={[0, 100]}
            unit="%"
            tick={{
              fill: "#16161D",
              fontSize: 11,
              fontFamily: "JetBrains Mono",
            }}
            axisLine={{ stroke: "#16161D", strokeWidth: 2 }}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: "#FFD9CC" }}
            contentStyle={{
              backgroundColor: "#FFFFFF",
              border: "2px solid #16161D",
              borderRadius: "10px",
              boxShadow: "3px 3px 0 #16161D",
              fontFamily: "DM Sans",
              fontWeight: 600,
              maxWidth: "280px",
              whiteSpace: "normal",
            }}
            formatter={(val) => [`${val}% answered correctly`, "Accuracy"]}
            labelFormatter={(_, payload) => payload?.[0]?.payload?.text || ""}
          />
          <Bar
            dataKey="percent_correct"
            stroke="#16161D"
            strokeWidth={2}
            radius={[6, 6, 0, 0]}
          >
            {chartData.map((entry, idx) => {
              const fill =
                entry.percent_correct >= 70
                  ? "#2BB594"
                  : entry.percent_correct >= 40
                    ? "#FFC83D"
                    : "#E5484D";
              return <Cell key={entry.question_id || idx} fill={fill} />;
            })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
