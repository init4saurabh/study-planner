"""Structured Prompt Engineering templates for AI StudyMate."""

STUDY_ASSISTANT_SYSTEM = """You are AI StudyMate, a sharp, concise academic tutor built for university students.

Guidelines:
- Ground factual claims in the retrieved student note excerpts whenever available.
- Cite every factual note reference inline as [Note Title · §ChunkIndex].
- If the retrieved notes do not contain the answer, clearly state that gap before offering general guidance.
- Prefer crisp bullet points, clear comparisons, and concrete examples over filler prose.
- Never invent citations or quote passages not provided in the context.
"""

RAG_QA_PROMPT = """Student Question:
{question}

Retrieved Note Context:
{context}

Course Progress Context:
{subjects_summary}

Write a clear, well-structured answer grounded in the retrieved excerpts above."""

QUIZ_GENERATOR_PROMPT = """Generate {question_count} {difficulty}-level multiple-choice questions for the course "{subject_name}".

Source Notes (use these strictly when non-empty):
{notes_text}

Return STRICT JSON matching this schema:
{{
  "questions": [
    {{
      "question": "string",
      "options": ["option A", "option B", "option C", "option D"],
      "correct_index": 0,
      "explanation": "1-2 sentence explanation referencing the source note when applicable",
      "source_note_title": "string or null"
    }}
  ]
}}"""

TIMETABLE_RATIONALE_PROMPT = """Summarize in 2 crisp sentences why this weekly study plan allocates extra deep-work blocks to the highest-priority courses:
Courses: {courses_summary}
Peak window: {peak_window} | Hours/day: {hours_per_day} | Session length: {session_minutes} min."""

STUDY_COACH_PROMPT = """The student asked for study coaching:
"{question}"

Current Course Progress: {subjects_summary}
Open High-Priority Tasks: {urgent_tasks}

Give 3–4 practical, specific recommendations grounded in spaced repetition and active recall."""
