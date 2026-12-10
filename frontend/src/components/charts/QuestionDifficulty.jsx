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
            stroke="#dedfd8"
            strokeDasharray="3 3"
            vertical={false}
          />
          <XAxis
            dataKey="label"
            tick={{
              fill: "#252c29",
              fontSize: 12,
              fontFamily: "JetBrains Mono",
            }}
            axisLine={{ stroke: "#252c29", strokeWidth: 1 }}
            tickLine={false}
          />
          <YAxis
            domain={[0, 100]}
            unit="%"
            tick={{
              fill: "#252c29",
              fontSize: 11,
              fontFamily: "JetBrains Mono",
            }}
            axisLine={{ stroke: "#252c29", strokeWidth: 1 }}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: "#f4eee6" }}
            contentStyle={{
              backgroundColor: "#FFFFFF",
              border: "1px solid #dedfd8",
              borderRadius: "10px",
              boxShadow: "none",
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
            stroke="#dedfd8"
            strokeWidth={2}
            radius={[6, 6, 0, 0]}
          >
            {chartData.map((entry, idx) => {
              const fill =
                entry.percent_correct >= 70
                  ? "#6f987d"
                  : entry.percent_correct >= 40
                    ? "#c6a45a"
                    : "#ad3443";
              return <Cell key={entry.question_id || idx} fill={fill} />;
            })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
