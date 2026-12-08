import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { getRecommendations } from "../../api/aiApi";
import QuizCard from "../quiz/QuizCard";
import Card from "../ui/Card";
export default function FocusAreas() {
  const [data, setData] = useState(null),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    getRecommendations()
      .then((data) => {
        if (active) setData(data);
      })
      .catch((error) => {
        if (active) setError(error.message);
      });
    return () => {
      active = false;
    };
  }, []);
  return (
    <section className="my-4">
      <h2>Recommended for you</h2>
      {error && <p role="alert">{error}</p>}
      {!data && !error && <p role="status">Finding quizzes…</p>}
      <div className="row g-3">
        {data?.recommended_quizzes.map((quiz, i) => (
          <div key={quiz.id} className="col-12 col-md-6">
            <p className="small fw-bold">{quiz.reason}</p>
            <QuizCard quiz={quiz} index={i} />
          </div>
        ))}
      </div>
      {data?.recommended_quizzes.length === 0 && (
        <p>You’ve explored all available quizzes. Check back soon.</p>
      )}
      <Card className="p-3 mt-4">
        <h2 className="h4">Focus areas</h2>
        {data?.focus_areas.length > 0 ? (
          <>
            <p>Your weakest subject is highlighted in coral.</p>
            <div style={{ height: 260 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.focus_areas}>
                  <XAxis dataKey="subject" />
                  <YAxis domain={[0, 100]} />
                  <Tooltip />
                  <Bar dataKey="average_percentage" name="Average %">
                    {data.focus_areas.map((row, i) => (
                      <Cell
                        key={row.subject}
                        fill={i === 0 ? "#FF6B4A" : "#2F5BFF"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </>
        ) : (
          <p>Complete a quiz to discover your focus areas.</p>
        )}
      </Card>
    </section>
  );
}
