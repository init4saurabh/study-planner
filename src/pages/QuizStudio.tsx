import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ClipboardCheck, CheckCircle2, XCircle, RotateCcw, Loader2, History } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useStore } from '@/store/useStore';
import { createQuiz } from '@/lib/api';
import type { DifficultyLevel, Quiz } from '@/types';
import { cn } from '@/lib/utils';

export default function QuizStudio() {
  const location = useLocation();
  const state = location.state as { subjectId?: string; noteId?: string } | null;

  const { subjects, notes, aiSettings, authToken, addQuiz, addQuizAttempt, quizAttempts } = useStore();

  const [subjectId, setSubjectId] = useState(state?.subjectId ?? subjects[0]?.id ?? '');
  const [sourceNoteId, setSourceNoteId] = useState(state?.noteId ?? '');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('intermediate');
  const [questionCount, setQuestionCount] = useState(5);
  const [generating, setGenerating] = useState(false);

  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const subjectNotes = notes.filter((n) => n.subjectId === subjectId);

  const handleGenerate = async () => {
    setGenerating(true);
    setSubmitted(false);
    setAnswers({});
    try {
      const { quiz, engine } = await createQuiz({
        notes,
        subjects,
        subjectId,
        sourceNoteId: sourceNoteId || undefined,
        difficulty,
        questionCount,
        settings: aiSettings,
        token: authToken,
      });
      addQuiz(quiz);
      setActiveQuiz(quiz);
      toast.success(`Generated ${quiz.questions.length} questions (${engine === 'fastapi' ? 'FastAPI' : 'Local Engine'}).`);
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmit = () => {
    if (!activeQuiz) return;
    const answeredCount = Object.keys(answers).length;
    if (answeredCount < activeQuiz.questions.length) {
      toast.error(`Please answer all ${activeQuiz.questions.length} questions before grading.`);
      return;
    }
    const orderedAnswers = activeQuiz.questions.map((_, i) => answers[i]);
    const score = activeQuiz.questions.reduce(
      (sum, q, i) => sum + (orderedAnswers[i] === q.correctIndex ? 1 : 0),
      0
    );
    const percentage = Math.round((score / activeQuiz.questions.length) * 100);
    addQuizAttempt({
      id: `att-${Date.now()}`,
      quizId: activeQuiz.id,
      quizTitle: activeQuiz.title,
      subjectId: activeQuiz.subjectId,
      score,
      total: activeQuiz.questions.length,
      percentage,
      completedAt: new Date().toISOString().split('T')[0],
      answers: orderedAnswers,
    });
    setSubmitted(true);
    toast.success(`Scored ${score}/${activeQuiz.questions.length} (${percentage}%)`);
  };

  const currentScore =
    submitted && activeQuiz
      ? activeQuiz.questions.reduce(
          (sum, q, i) => sum + (answers[i] === q.correctIndex ? 1 : 0),
          0
        )
      : 0;

  return (
    <div className="space-y-6 pb-10">
      <header className="border-b border-border pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground">
          09 / Active Recall
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight mt-1">
          Quiz Studio
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Generate graded practice quizzes directly from your indexed notes with explanations.
        </p>
      </header>

      {/* Generator panel */}
      <Card>
        <CardContent className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div className="space-y-1.5">
            <label htmlFor="qz-subj" className="font-mono text-[10px] uppercase text-muted-foreground">
              Course
            </label>
            <select
              id="qz-subj"
              value={subjectId}
              onChange={(e) => {
                setSubjectId(e.target.value);
                setSourceNoteId('');
              }}
              className="w-full h-10 bg-background border border-border rounded-md px-3 text-sm"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} · {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="qz-note" className="font-mono text-[10px] uppercase text-muted-foreground">
              Source Note (Optional)
            </label>
            <select
              id="qz-note"
              value={sourceNoteId}
              onChange={(e) => setSourceNoteId(e.target.value)}
              className="w-full h-10 bg-background border border-border rounded-md px-3 text-sm"
            >
              <option value="">All notes in course</option>
              {subjectNotes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.title}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="qz-diff" className="font-mono text-[10px] uppercase text-muted-foreground">
              Difficulty
            </label>
            <select
              id="qz-diff"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
              className="w-full h-10 bg-background border border-border rounded-md px-3 text-sm capitalize"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="qz-count" className="font-mono text-[10px] uppercase text-muted-foreground">
              Questions
            </label>
            <select
              id="qz-count"
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-full h-10 bg-background border border-border rounded-md px-3 text-sm"
            >
              <option value={3}>3 questions</option>
              <option value={5}>5 questions</option>
            </select>
          </div>

          <Button variant="primary" className="h-10" onClick={handleGenerate} disabled={generating}>
            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <ClipboardCheck className="w-4 h-4" />}
            Build Quiz
          </Button>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Quiz runner */}
        <div className="lg:col-span-8 space-y-4">
          {!activeQuiz ? (
            <Card className="p-10 text-center border-dashed">
              <p className="font-serif text-xl font-medium">Ready when you are</p>
              <p className="text-sm text-muted-foreground mt-1">
                Pick a course or note above and click “Build Quiz” to start an active recall check.
              </p>
            </Card>
          ) : (
            <Card>
              <CardHeader className="border-b border-border/70">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle>{activeQuiz.title}</CardTitle>
                    <CardDescription className="mt-0.5 capitalize">
                      {activeQuiz.difficulty} · {activeQuiz.questions.length} questions
                    </CardDescription>
                  </div>
                  {submitted ? (
                    <Badge variant={currentScore / activeQuiz.questions.length >= 0.7 ? 'success' : 'warning'} className="text-xs px-3 py-1">
                      Score: {currentScore}/{activeQuiz.questions.length}
                    </Badge>
                  ) : (
                    <span className="font-mono text-xs text-muted-foreground">
                      {Object.keys(answers).length}/{activeQuiz.questions.length} answered
                    </span>
                  )}
                </div>
                <Progress
                  value={(Object.keys(answers).length / activeQuiz.questions.length) * 100}
                  className="h-1.5 mt-3"
                />
              </CardHeader>

              <CardContent className="p-5 space-y-6">
                {activeQuiz.questions.map((q, qIdx) => {
                  const chosen = answers[qIdx];
                  const isCorrect = chosen === q.correctIndex;
                  return (
                    <div key={q.id} className="space-y-3 pb-5 border-b border-border/70 last:border-0 last:pb-0">
                      <div className="flex items-start gap-2.5">
                        <span className="font-mono text-xs font-semibold text-primary mt-0.5">
                          Q{qIdx + 1}.
                        </span>
                        <p className="text-sm font-medium leading-relaxed">{q.question}</p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-7">
                        {q.options.map((opt, oIdx) => {
                          const selected = chosen === oIdx;
                          const correctOpt = oIdx === q.correctIndex;
                          return (
                            <button
                              key={oIdx}
                              type="button"
                              disabled={submitted}
                              onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                              className={cn(
                                'text-left p-3 rounded-md border text-xs leading-snug transition-colors flex items-start gap-2',
                                !submitted && selected && 'border-primary bg-primary/10 font-medium',
                                !submitted && !selected && 'border-border bg-background hover:border-foreground/40',
                                submitted && correctOpt && 'border-sage bg-sage/10 text-foreground font-medium',
                                submitted && selected && !correctOpt && 'border-destructive bg-destructive/10 text-destructive',
                                submitted && !selected && !correctOpt && 'border-border/60 opacity-60'
                              )}
                            >
                              <span className="font-mono text-[10px] shrink-0 mt-0.5">
                                {String.fromCharCode(65 + oIdx)}.
                              </span>
                              <span className="flex-1">{opt}</span>
                              {submitted && correctOpt && <CheckCircle2 className="w-4 h-4 text-sage shrink-0" />}
                              {submitted && selected && !correctOpt && <XCircle className="w-4 h-4 text-destructive shrink-0" />}
                            </button>
                          );
                        })}
                      </div>

                      {submitted && (
                        <div className={cn('ml-7 p-3 rounded-md border text-xs leading-relaxed', isCorrect ? 'bg-sage/5 border-sage/30' : 'bg-ochre/10 border-ochre/30')}>
                          <span className="font-mono font-semibold uppercase text-[10px] block mb-0.5">
                            {isCorrect ? 'Correct' : 'Review Explanation'}
                          </span>
                          {q.explanation}
                        </div>
                      )}
                    </div>
                  );
                })}

                <div className="flex justify-end gap-2 pt-2">
                  {submitted ? (
                    <Button variant="outline" onClick={handleGenerate}>
                      <RotateCcw className="w-4 h-4" />
                      Generate New Set
                    </Button>
                  ) : (
                    <Button variant="primary" onClick={handleSubmit}>
                      Grade Quiz
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Attempt History */}
        <Card className="lg:col-span-4">
          <CardHeader className="pb-3 border-b border-border/70">
            <CardTitle className="flex items-center gap-2 text-base">
              <History className="w-4 h-4 text-muted-foreground" />
              Recent Attempts
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-2.5">
            {quizAttempts.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-4">No graded quizzes yet.</p>
            ) : (
              quizAttempts.slice(0, 8).map((att) => (
                <div
                  key={att.id}
                  className="p-3 rounded-md bg-background border border-border flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium truncate">{att.quizTitle}</p>
                    <p className="font-mono text-[10px] text-muted-foreground mt-0.5">
                      {att.completedAt} · {att.score}/{att.total}
                    </p>
                  </div>
                  <Badge variant={att.percentage >= 70 ? 'success' : 'warning'} className="tabular-nums shrink-0">
                    {att.percentage}%
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
