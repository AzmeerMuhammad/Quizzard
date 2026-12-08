/**
 * LocalStorage-backed mock database for Phase 1.
 * Seeded with 2 teachers, 3 students, 4 quizzes (varied subjects, 1 expired, 1 draft),
 * and sample attempts so analytics charts and student history render rich data out of the box.
 */

const DB_KEY = "qf_mock_db_v1";

function hoursAgo(h) {
  return new Date(Date.now() - h * 3600 * 1000).toISOString();
}

function hoursFromNow(h) {
  return new Date(Date.now() + h * 3600 * 1000).toISOString();
}

function createSeedDb() {
  return {
    nextId: 500,
    users: [
      {
        id: 1,
        name: "Prof. Maya Lin",
        email: "maya@quizzard.edu",
        password: "password123",
        role: "teacher",
      },
      {
        id: 2,
        name: "Dr. Omar Farooq",
        email: "omar@quizzard.edu",
        password: "password123",
        role: "teacher",
      },
      {
        id: 3,
        name: "Aisha Khan",
        email: "aisha@student.edu",
        password: "password123",
        role: "student",
      },
      {
        id: 4,
        name: "Liam Carter",
        email: "liam@student.edu",
        password: "password123",
        role: "student",
      },
      {
        id: 5,
        name: "Sofia Patel",
        email: "sofia@student.edu",
        password: "password123",
        role: "student",
      },
    ],
    tokens: {
      "mock-token-1": 1,
      "mock-token-2": 2,
      "mock-token-3": 3,
      "mock-token-4": 4,
      "mock-token-5": 5,
    },
    quizzes: [
      {
        id: 101,
        teacher_id: 1,
        teacher_name: "Prof. Maya Lin",
        title: "Web Fundamentals & HTTP",
        subject: "Web Development",
        description:
          "Covers HTTP status codes, REST semantics, browser caching, and CORS fundamentals.",
        duration_minutes: 10,
        pass_percentage: 60,
        opens_at: hoursAgo(72),
        closes_at: hoursFromNow(168),
        is_published: true,
        created_at: hoursAgo(96),
        updated_at: hoursAgo(72),
        questions: [
          {
            id: 201,
            order: 1,
            text: "Which HTTP status code best represents a conflict such as a duplicate quiz attempt?",
            marks: 2,
            options: [
              { id: 301, text: "400 Bad Request", is_correct: false },
              { id: 302, text: "401 Unauthorized", is_correct: false },
              { id: 303, text: "409 Conflict", is_correct: true },
              { id: 304, text: "422 Unprocessable Entity", is_correct: false },
            ],
          },
          {
            id: 202,
            order: 2,
            text: "Which HTTP method is idempotent and typically used to replace a resource or upsert answers?",
            marks: 2,
            options: [
              { id: 305, text: "POST", is_correct: false },
              { id: 306, text: "PUT", is_correct: true },
              { id: 307, text: "CONNECT", is_correct: false },
              { id: 308, text: "TRACE", is_correct: false },
            ],
          },
          {
            id: 203,
            order: 3,
            text: "Where should a client look for the authoritative quiz deadline?",
            marks: 2,
            options: [
              { id: 309, text: "Browser localStorage", is_correct: false },
              {
                id: 310,
                text: "The server response timestamp",
                is_correct: true,
              },
              {
                id: 311,
                text: "A client-side setInterval counter",
                is_correct: false,
              },
              { id: 312, text: "CSS animation duration", is_correct: false },
            ],
          },
          {
            id: 204,
            order: 4,
            text: "Which header carries a Django REST Framework Token credential?",
            marks: 2,
            options: [
              { id: 313, text: "X-Auth-User", is_correct: false },
              { id: 314, text: "Authorization: Token <key>", is_correct: true },
              { id: 315, text: "Cookie: drf_key", is_correct: false },
              { id: 316, text: "Accept-Token", is_correct: false },
            ],
          },
          {
            id: 205,
            order: 5,
            text: "What triggers a CORS preflight OPTIONS request in a browser?",
            marks: 2,
            options: [
              {
                id: 317,
                text: "Every GET request to the same origin",
                is_correct: false,
              },
              {
                id: 318,
                text: "Loading an image from a CDN",
                is_correct: false,
              },
              {
                id: 319,
                text: "A cross-origin request with custom headers like Authorization or JSON Content-Type",
                is_correct: true,
              },
              { id: 320, text: "Pressing browser refresh", is_correct: false },
            ],
          },
        ],
      },
      {
        id: 102,
        teacher_id: 1,
        teacher_name: "Prof. Maya Lin",
        title: "SQL Joins, Indexes & Transactions",
        subject: "Databases",
        description:
          "Test your understanding of PostgreSQL constraints, ACID transactions, and query performance.",
        duration_minutes: 8,
        pass_percentage: 50,
        opens_at: hoursAgo(48),
        closes_at: hoursFromNow(240),
        is_published: true,
        created_at: hoursAgo(60),
        updated_at: hoursAgo(48),
        questions: [
          {
            id: 206,
            order: 1,
            text: "Which constraint guarantees at the database level that a student can only attempt a quiz once?",
            marks: 2,
            options: [
              { id: 321, text: "CHECK (attempt_count = 1)", is_correct: false },
              {
                id: 322,
                text: "UNIQUE (student_id, quiz_id)",
                is_correct: true,
              },
              {
                id: 323,
                text: "FOREIGN KEY ON DELETE CASCADE",
                is_correct: false,
              },
              { id: 324, text: "NOT NULL", is_correct: false },
            ],
          },
          {
            id: 207,
            order: 2,
            text: "What does SELECT ... FOR UPDATE accomplish inside a transaction?",
            marks: 2,
            options: [
              {
                id: 325,
                text: "Deletes stale rows automatically",
                is_correct: false,
              },
              {
                id: 326,
                text: "Locks selected rows against concurrent writers until commit",
                is_correct: true,
              },
              { id: 327, text: "Skips index scanning", is_correct: false },
              {
                id: 328,
                text: "Converts a view into a table",
                is_correct: false,
              },
            ],
          },
          {
            id: 208,
            order: 3,
            text: "Which SQL join returns all rows from the left table and matching rows from the right table?",
            marks: 2,
            options: [
              { id: 329, text: "INNER JOIN", is_correct: false },
              { id: 330, text: "LEFT OUTER JOIN", is_correct: true },
              { id: 331, text: "CROSS JOIN", is_correct: false },
            ],
          },
          {
            id: 209,
            order: 4,
            text: "Why are B-tree indexes added to foreign keys and frequently filtered columns?",
            marks: 2,
            options: [
              {
                id: 332,
                text: "To encrypt column values at rest",
                is_correct: false,
              },
              {
                id: 333,
                text: "To speed up lookups and joins without scanning every row",
                is_correct: true,
              },
              {
                id: 334,
                text: "To reduce disk storage to zero",
                is_correct: false,
              },
            ],
          },
        ],
      },
      {
        id: 103,
        teacher_id: 2,
        teacher_name: "Dr. Omar Farooq",
        title: "Python Data Structures Midterm",
        subject: "Computer Science",
        description:
          "Closed quiz window from last week covering dictionaries, complexity, and generators.",
        duration_minutes: 15,
        pass_percentage: 60,
        opens_at: hoursAgo(240),
        closes_at: hoursAgo(24),
        is_published: true,
        created_at: hoursAgo(260),
        updated_at: hoursAgo(240),
        questions: [
          {
            id: 210,
            order: 1,
            text: "What is the average-case lookup time complexity of a Python dict?",
            marks: 2,
            options: [
              { id: 335, text: "O(1)", is_correct: true },
              { id: 336, text: "O(log n)", is_correct: false },
              { id: 337, text: "O(n)", is_correct: false },
            ],
          },
          {
            id: 211,
            order: 2,
            text: "Which keyword yields values lazily one at a time from a Python generator function?",
            marks: 2,
            options: [
              { id: 338, text: "return", is_correct: false },
              { id: 339, text: "yield", is_correct: true },
              { id: 340, text: "emit", is_correct: false },
            ],
          },
          {
            id: 212,
            order: 3,
            text: "Which built-in collection stores unique, unordered hashable items?",
            marks: 2,
            options: [
              { id: 341, text: "list", is_correct: false },
              { id: 342, text: "tuple", is_correct: false },
              { id: 343, text: "set", is_correct: true },
            ],
          },
        ],
      },
      {
        id: 104,
        teacher_id: 1,
        teacher_name: "Prof. Maya Lin",
        title: "React State & Hooks Workshop",
        subject: "Frontend",
        description:
          "Draft quiz on useEffect cleanup, stale closures, and custom hooks.",
        duration_minutes: 12,
        pass_percentage: 65,
        opens_at: null,
        closes_at: null,
        is_published: false,
        created_at: hoursAgo(12),
        updated_at: hoursAgo(6),
        questions: [
          {
            id: 213,
            order: 1,
            text: "Why should countdown timers compute remaining seconds from an absolute deadline timestamp?",
            marks: 2,
            options: [
              {
                id: 344,
                text: "Background tabs throttle intervals, so counting ticks drifts from real time",
                is_correct: true,
              },
              {
                id: 345,
                text: "JavaScript Date.now() only works in Chrome",
                is_correct: false,
              },
              {
                id: 346,
                text: "React forbids setInterval inside hooks",
                is_correct: false,
              },
            ],
          },
          {
            id: 214,
            order: 2,
            text: "What does returning a function from useEffect do?",
            marks: 2,
            options: [
              {
                id: 347,
                text: "Runs cleanup before re-running the effect or unmounting",
                is_correct: true,
              },
              {
                id: 348,
                text: "Memoizes the component props",
                is_correct: false,
              },
              {
                id: 349,
                text: "Throws a warning in StrictMode",
                is_correct: false,
              },
            ],
          },
        ],
      },
    ],
    // Seeded attempts: Liam & Sofia attempted Quiz 101; Aisha attempted Quiz 102 & 103
    // So Aisha (demo student) still has Quiz 101 AVAILABLE to attempt right away!
    attempts: [
      {
        id: 401,
        student_id: 4,
        quiz_id: 101,
        started_at: hoursAgo(20),
        deadline: hoursAgo(19.83),
        submitted_at: hoursAgo(19.88),
        score: 8,
        total_marks: 10,
        status: "submitted",
        submitted_late: false,
        answers: [
          { question_id: 201, selected_option_id: 303, is_correct: true },
          { question_id: 202, selected_option_id: 306, is_correct: true },
          { question_id: 203, selected_option_id: 310, is_correct: true },
          { question_id: 204, selected_option_id: 314, is_correct: true },
          { question_id: 205, selected_option_id: 317, is_correct: false },
        ],
      },
      {
        id: 402,
        student_id: 5,
        quiz_id: 101,
        started_at: hoursAgo(15),
        deadline: hoursAgo(14.83),
        submitted_at: hoursAgo(14.9),
        score: 6,
        total_marks: 10,
        status: "submitted",
        submitted_late: false,
        answers: [
          { question_id: 201, selected_option_id: 303, is_correct: true },
          { question_id: 202, selected_option_id: 305, is_correct: false },
          { question_id: 203, selected_option_id: 310, is_correct: true },
          { question_id: 204, selected_option_id: 314, is_correct: true },
          { question_id: 205, selected_option_id: 318, is_correct: false },
        ],
      },
      {
        id: 403,
        student_id: 3,
        quiz_id: 102,
        started_at: hoursAgo(30),
        deadline: hoursAgo(29.86),
        submitted_at: hoursAgo(29.92),
        score: 8,
        total_marks: 8,
        status: "submitted",
        submitted_late: false,
        answers: [
          { question_id: 206, selected_option_id: 322, is_correct: true },
          { question_id: 207, selected_option_id: 326, is_correct: true },
          { question_id: 208, selected_option_id: 330, is_correct: true },
          { question_id: 209, selected_option_id: 333, is_correct: true },
        ],
      },
      {
        id: 404,
        student_id: 4,
        quiz_id: 102,
        started_at: hoursAgo(26),
        deadline: hoursAgo(25.86),
        submitted_at: hoursAgo(25.9),
        score: 4,
        total_marks: 8,
        status: "submitted",
        submitted_late: false,
        answers: [
          { question_id: 206, selected_option_id: 322, is_correct: true },
          { question_id: 207, selected_option_id: 325, is_correct: false },
          { question_id: 208, selected_option_id: 330, is_correct: true },
          { question_id: 209, selected_option_id: 332, is_correct: false },
        ],
      },
      {
        id: 405,
        student_id: 5,
        quiz_id: 102,
        started_at: hoursAgo(22),
        deadline: hoursAgo(21.86),
        submitted_at: hoursAgo(21.91),
        score: 6,
        total_marks: 8,
        status: "submitted",
        submitted_late: false,
        answers: [
          { question_id: 206, selected_option_id: 322, is_correct: true },
          { question_id: 207, selected_option_id: 326, is_correct: true },
          { question_id: 208, selected_option_id: 329, is_correct: false },
          { question_id: 209, selected_option_id: 333, is_correct: true },
        ],
      },
      {
        id: 406,
        student_id: 3,
        quiz_id: 103,
        started_at: hoursAgo(40),
        deadline: hoursAgo(39.75),
        submitted_at: hoursAgo(39.85),
        score: 4,
        total_marks: 6,
        status: "submitted",
        submitted_late: false,
        answers: [
          { question_id: 210, selected_option_id: 335, is_correct: true },
          { question_id: 211, selected_option_id: 339, is_correct: true },
          { question_id: 212, selected_option_id: 341, is_correct: false },
        ],
      },
    ],
  };
}

export function loadMockDb() {
  const raw = localStorage.getItem(DB_KEY);
  if (!raw) {
    const seed = createSeedDb();
    localStorage.setItem(DB_KEY, JSON.stringify(seed));
    return seed;
  }
  try {
    return JSON.parse(raw);
  } catch {
    const seed = createSeedDb();
    localStorage.setItem(DB_KEY, JSON.stringify(seed));
    return seed;
  }
}

export function saveMockDb(db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

export function nextMockId(db) {
  db.nextId = (db.nextId || 500) + 1;
  return db.nextId;
}

export function resetMockDb() {
  const seed = createSeedDb();
  saveMockDb(seed);
  return seed;
}

export function mockDelay(ms = 140) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function makeMockError(status, detail, fieldErrors = null) {
  const err = new Error(detail);
  err.response = {
    status,
    data: fieldErrors ? { detail, ...fieldErrors } : { detail },
  };
  return err;
}
