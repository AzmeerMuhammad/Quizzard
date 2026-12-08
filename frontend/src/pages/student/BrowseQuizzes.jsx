import { Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { getStudentQuizzes } from "../../api/quizApi";
import PageShell from "../../components/layout/PageShell";
import QuizCard from "../../components/quiz/QuizCard";
import Badge from "../../components/ui/Badge";
import EmptyState from "../../components/ui/EmptyState";
import { SkeletonCardGrid } from "../../components/ui/Skeleton";
import { useToast } from "../../hooks/useToast";
import { extractApiError } from "../../utils/formatters";

export default function BrowseQuizzes() {
  const { showToast } = useToast();
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [subject, setSubject] = useState("All");
  const [sortBy, setSortBy] = useState("newest");

  useEffect(() => {
    let active = true;
    setLoading(true);
    getStudentQuizzes()
      .then((res) => {
        if (active) setQuizzes(res);
      })
      .catch((err) => {
        if (active)
          showToast(extractApiError(err, "Failed to fetch quizzes."), "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const subjects = useMemo(() => {
    const set = new Set(quizzes.map((q) => q.subject).filter(Boolean));
    return ["All", ...Array.from(set)];
  }, [quizzes]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = quizzes.filter((q) => {
      const matchesSubject = subject === "All" || q.subject === subject;
      const matchesSearch =
        !term ||
        q.title.toLowerCase().includes(term) ||
        q.subject.toLowerCase().includes(term) ||
        (q.description || "").toLowerCase().includes(term);
      return matchesSubject && matchesSearch;
    });

    if (sortBy === "duration_asc") {
      return [...list].sort((a, b) => a.duration_minutes - b.duration_minutes);
    }
    if (sortBy === "marks_desc") {
      return [...list].sort((a, b) => b.total_marks - a.total_marks);
    }
    return list;
  }, [quizzes, search, subject, sortBy]);

  return (
    <PageShell showSidebar>
      <div className="mb-4">
        <Badge tone="lilac" className="mb-2">
          Quiz Catalog
        </Badge>
        <h1 className="h2 mb-1">Browse Published Quizzes</h1>
        <p className="small text-body-secondary m-0">
          Pick a quiz, read the instructions, and beat the clock. Remember: one
          attempt per quiz.
        </p>
      </div>

      {/* Search, Subject Chips & Sort */}
      <div className="qf-card p-3 mb-4">
        <div className="row g-3 align-items-center">
          <div className="col-12 col-md-7">
            <div className="position-relative">
              <Search
                size={18}
                className="position-absolute top-50 translate-middle-y ms-3 text-body-secondary"
              />
              <input
                type="search"
                className="form-control ps-5"
                placeholder="Search by title, subject, or topic..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search quizzes"
              />
            </div>
          </div>

          <div className="col-12 col-md-5">
            <select
              className="form-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort quizzes"
            >
              <option value="newest">Sort: Latest Published</option>
              <option value="duration_asc">Sort: Shortest Time First</option>
              <option value="marks_desc">Sort: Highest Marks</option>
            </select>
          </div>
        </div>

        <div className="d-flex flex-wrap gap-2 mt-3">
          {subjects.map((sub) => (
            <button
              key={sub}
              type="button"
              onClick={() => setSubject(sub)}
              className={`qf-btn qf-btn-sm ${
                subject === sub ? "qf-btn-sun" : "qf-btn-surface"
              }`}
            >
              {sub}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <SkeletonCardGrid count={4} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No matching quizzes"
          description="Try clearing your search term or switching subject filters."
          action={
            <button
              type="button"
              className="qf-btn qf-btn-surface"
              onClick={() => {
                setSearch("");
                setSubject("All");
              }}
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="row g-3">
          {filtered.map((quiz, idx) => (
            <div className="col-12 col-md-6" key={quiz.id}>
              <QuizCard quiz={quiz} index={idx} />
            </div>
          ))}
        </div>
      )}
    </PageShell>
  );
}
