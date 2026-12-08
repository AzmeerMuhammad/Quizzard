from datetime import timedelta

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from accounts.models import User
from attempts.models import Answer, Attempt
from attempts.services import grade_and_close_attempt
from quizzes.models import Option, Question, Quiz


class Command(BaseCommand):
    help = "Seed demo teachers, students, quizzes, and sample attempts (idempotent)."

    @transaction.atomic
    def handle(self, *args, **options):
        now = timezone.now()

        maya, _ = User.objects.get_or_create(
            email="maya@quizzard.edu",
            defaults={"name": "Prof. Maya Lin", "role": User.ROLE_TEACHER},
        )
        maya.set_password("password123")
        maya.save()

        omar, _ = User.objects.get_or_create(
            email="omar@quizzard.edu",
            defaults={"name": "Dr. Omar Farooq", "role": User.ROLE_TEACHER},
        )
        omar.set_password("password123")
        omar.save()

        aisha, _ = User.objects.get_or_create(
            email="aisha@student.edu",
            defaults={"name": "Aisha Khan", "role": User.ROLE_STUDENT},
        )
        aisha.set_password("password123")
        aisha.save()

        liam, _ = User.objects.get_or_create(
            email="liam@student.edu",
            defaults={"name": "Liam Carter", "role": User.ROLE_STUDENT},
        )
        liam.set_password("password123")
        liam.save()

        sofia, _ = User.objects.get_or_create(
            email="sofia@student.edu",
            defaults={"name": "Sofia Patel", "role": User.ROLE_STUDENT},
        )
        sofia.set_password("password123")
        sofia.save()

        User.objects.filter(
            pk__in=[maya.pk, omar.pk, aisha.pk, liam.pk, sofia.pk]
        ).update(email_verified=True)

        # Quiz 1: Web Fundamentals & HTTP (published, active)
        q1, created_q1 = Quiz.objects.get_or_create(
            teacher=maya,
            title="Web Fundamentals & HTTP",
            defaults={
                "subject": "Web Development",
                "description": "Covers HTTP status codes, REST semantics, browser caching, and CORS fundamentals.",
                "duration_minutes": 10,
                "pass_percentage": 60,
                "opens_at": now - timedelta(days=3),
                "closes_at": now + timedelta(days=7),
                "is_published": True,
            },
        )
        if created_q1:
            self._add_questions(
                q1,
                [
                    (
                        "Which HTTP status code best represents a conflict such as a duplicate quiz attempt?",
                        2,
                        [
                            ("400 Bad Request", False),
                            ("401 Unauthorized", False),
                            ("409 Conflict", True),
                            ("422 Unprocessable Entity", False),
                        ],
                    ),
                    (
                        "Which HTTP method is idempotent and typically used to replace a resource or upsert answers?",
                        2,
                        [
                            ("POST", False),
                            ("PUT", True),
                            ("CONNECT", False),
                            ("TRACE", False),
                        ],
                    ),
                    (
                        "Where should a client look for the authoritative quiz deadline?",
                        2,
                        [
                            ("Browser localStorage", False),
                            ("The server response timestamp", True),
                            ("A client-side setInterval counter", False),
                            ("CSS animation duration", False),
                        ],
                    ),
                    (
                        "Which header carries a Django REST Framework Token credential?",
                        2,
                        [
                            ("X-Auth-User", False),
                            ("Authorization: Token <key>", True),
                            ("Cookie: drf_key", False),
                            ("Accept-Token", False),
                        ],
                    ),
                    (
                        "What triggers a CORS preflight OPTIONS request in a browser?",
                        2,
                        [
                            ("Every GET request to the same origin", False),
                            ("Loading an image from a CDN", False),
                            (
                                "A cross-origin request with custom headers like Authorization or JSON Content-Type",
                                True,
                            ),
                            ("Pressing browser refresh", False),
                        ],
                    ),
                ],
            )

        # Quiz 2: SQL Joins, Indexes & Transactions (published, active)
        q2, created_q2 = Quiz.objects.get_or_create(
            teacher=maya,
            title="SQL Joins, Indexes & Transactions",
            defaults={
                "subject": "Databases",
                "description": "Test your understanding of PostgreSQL constraints, ACID transactions, and query performance.",
                "duration_minutes": 8,
                "pass_percentage": 50,
                "opens_at": now - timedelta(days=2),
                "closes_at": now + timedelta(days=10),
                "is_published": True,
            },
        )
        if created_q2:
            self._add_questions(
                q2,
                [
                    (
                        "Which constraint guarantees at the database level that a student can only attempt a quiz once?",
                        2,
                        [
                            ("CHECK (attempt_count = 1)", False),
                            ("UNIQUE (student_id, quiz_id)", True),
                            ("FOREIGN KEY ON DELETE CASCADE", False),
                            ("NOT NULL", False),
                        ],
                    ),
                    (
                        "What does SELECT ... FOR UPDATE accomplish inside a transaction?",
                        2,
                        [
                            ("Deletes stale rows automatically", False),
                            (
                                "Locks selected rows against concurrent writers until commit",
                                True,
                            ),
                            ("Skips index scanning", False),
                            ("Converts a view into a table", False),
                        ],
                    ),
                    (
                        "Which SQL join returns all rows from the left table and matching rows from the right table?",
                        2,
                        [
                            ("INNER JOIN", False),
                            ("LEFT OUTER JOIN", True),
                            ("CROSS JOIN", False),
                        ],
                    ),
                    (
                        "Why are B-tree indexes added to foreign keys and frequently filtered columns?",
                        2,
                        [
                            ("To encrypt column values at rest", False),
                            (
                                "To speed up lookups and joins without scanning every row",
                                True,
                            ),
                            ("To reduce disk storage to zero", False),
                        ],
                    ),
                ],
            )

        # Quiz 3: Expired quiz
        q3, created_q3 = Quiz.objects.get_or_create(
            teacher=omar,
            title="Python Data Structures Midterm",
            defaults={
                "subject": "Computer Science",
                "description": "Closed quiz window from last week covering dictionaries, complexity, and generators.",
                "duration_minutes": 15,
                "pass_percentage": 60,
                "opens_at": now - timedelta(days=10),
                "closes_at": now - timedelta(days=1),
                "is_published": True,
            },
        )
        if created_q3:
            self._add_questions(
                q3,
                [
                    (
                        "What is the average-case lookup time complexity of a Python dict?",
                        2,
                        [("O(1)", True), ("O(log n)", False), ("O(n)", False)],
                    ),
                    (
                        "Which keyword yields values lazily one at a time from a Python generator function?",
                        2,
                        [("return", False), ("yield", True), ("emit", False)],
                    ),
                    (
                        "Which built-in collection stores unique, unordered hashable items?",
                        2,
                        [("list", False), ("tuple", False), ("set", True)],
                    ),
                ],
            )

        # Quiz 4: Draft quiz
        q4, created_q4 = Quiz.objects.get_or_create(
            teacher=maya,
            title="React State & Hooks Workshop",
            defaults={
                "subject": "Frontend",
                "description": "Draft quiz on useEffect cleanup, stale closures, and custom hooks.",
                "duration_minutes": 12,
                "pass_percentage": 65,
                "is_published": False,
            },
        )
        if created_q4:
            self._add_questions(
                q4,
                [
                    (
                        "Why should countdown timers compute remaining seconds from an absolute deadline timestamp?",
                        2,
                        [
                            (
                                "Background tabs throttle intervals, so counting ticks drifts from real time",
                                True,
                            ),
                            ("JavaScript Date.now() only works in Chrome", False),
                            ("React forbids setInterval inside hooks", False),
                        ],
                    ),
                    (
                        "What does returning a function from useEffect do?",
                        2,
                        [
                            (
                                "Runs cleanup before re-running the effect or unmounting",
                                True,
                            ),
                            ("Memoizes the component props", False),
                            ("Throws a warning in StrictMode", False),
                        ],
                    ),
                ],
            )

        # Seed sample attempts so analytics charts have data (Aisha leaves Quiz 1 open to take)
        self._seed_attempt(
            liam, q1, now - timedelta(hours=20), [True, True, True, True, False]
        )
        self._seed_attempt(
            sofia, q1, now - timedelta(hours=15), [True, False, True, True, False]
        )
        self._seed_attempt(
            aisha, q2, now - timedelta(hours=30), [True, True, True, True]
        )
        self._seed_attempt(
            liam, q2, now - timedelta(hours=26), [True, False, True, False]
        )
        self._seed_attempt(
            sofia, q2, now - timedelta(hours=22), [True, True, False, True]
        )
        self._seed_attempt(aisha, q3, now - timedelta(hours=40), [True, True, False])

        self.stdout.write(
            self.style.SUCCESS("Seeded demo teachers, students, quizzes, and attempts.")
        )

    def _add_questions(self, quiz, items):
        for order, (text, marks, options) in enumerate(items, start=1):
            question = Question.objects.create(
                quiz=quiz,
                order=order,
                text=text,
                marks=marks,
            )
            Option.objects.bulk_create(
                [
                    Option(question=question, text=opt_text, is_correct=is_corr)
                    for opt_text, is_corr in options
                ]
            )

    def _seed_attempt(self, student, quiz, started_at, correctness_pattern):
        if Attempt.objects.filter(student=student, quiz=quiz).exists():
            return
        deadline = started_at + timedelta(minutes=quiz.duration_minutes)
        submitted_at = started_at + timedelta(
            minutes=max(1, quiz.duration_minutes // 2)
        )
        attempt = Attempt.objects.create(
            student=student,
            quiz=quiz,
            started_at=started_at,
            deadline=deadline,
            status=Attempt.STATUS_IN_PROGRESS,
        )
        questions = list(quiz.questions.prefetch_related("options").all())
        for idx, q in enumerate(questions):
            want_correct = (
                correctness_pattern[idx] if idx < len(correctness_pattern) else False
            )
            opts = list(q.options.all())
            chosen = next((o for o in opts if o.is_correct == want_correct), opts[0])
            Answer.objects.create(attempt=attempt, question=q, selected_option=chosen)
        grade_and_close_attempt(attempt, submitted_at=submitted_at, is_late=False)
