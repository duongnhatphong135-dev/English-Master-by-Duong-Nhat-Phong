import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookMarked,
  CheckCircle2,
  Clock,
  HelpCircle,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import { EXERCISE_QUESTIONS, GRAMMAR_TOPICS } from '../data/grammar';
import {
  ExerciseQuestion,
  ExerciseType,
  QuizAttempt,
  QuizQuestionResult,
  UserProgress,
} from '../types/learning';
import { speakEnglish } from '../utils/speech';

interface GrammarPracticeProps {
  selectedTopicId: string;
  onSelectTopic: (topicId: string) => void;
  progress: UserProgress;
  onCompleteQuiz: (attempt: QuizAttempt) => void;
  initialMode?: 'practice' | 'exam';
  examTriggerKey?: number;
}

function normalizeAnswer(val: string): string {
  return val.trim().toLowerCase().replace(/\s+/g, ' ');
}

function checkIsCorrect(q: ExerciseQuestion, userAnswer: string): boolean {
  const normalized = normalizeAnswer(userAnswer);
  if (!normalized) return false;

  if (q.type === 'fill-blank' && q.acceptedAnswers && q.acceptedAnswers.length > 0) {
    return q.acceptedAnswers.some((ans) => normalizeAnswer(ans) === normalized);
  }
  return normalizeAnswer(q.correctAnswer) === normalized;
}

function getExerciseTypeLabel(type: ExerciseType): string {
  if (type === 'multiple-choice') return 'Trắc nghiệm';
  if (type === 'fill-blank') return 'Điền từ vào chỗ trống';
  return 'Sắp xếp thành câu';
}

function getPerformanceLabel(pct: number): {
  title: string;
  toneClass: string;
} {
  if (pct >= 85) {
    return { title: 'Xuất sắc · Nắm vững kiến thức', toneClass: 'text-emerald-700' };
  }
  if (pct >= 65) {
    return { title: 'Khá tốt · Tiến bộ rõ rệt', toneClass: 'text-blue-700' };
  }
  return { title: 'Cần củng cố thêm phần lý thuyết', toneClass: 'text-amber-700' };
}

export function GrammarPractice({
  selectedTopicId,
  onSelectTopic,
  progress,
  onCompleteQuiz,
  initialMode = 'practice',
  examTriggerKey = 0,
}: GrammarPracticeProps) {
  const [mode, setMode] = useState<'practice' | 'exam'>(initialMode);
  const [showTheory, setShowTheory] = useState<boolean>(true);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checkedQuestions, setCheckedQuestions] = useState<Record<string, boolean>>({});
  const [revealedHints, setRevealedHints] = useState<Record<string, boolean>>({});
  const [submittedAttempt, setSubmittedAttempt] = useState<QuizAttempt | null>(null);
  const [retrySubsetIds, setRetrySubsetIds] = useState<string[] | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const isMixedExam = selectedTopicId === 'mixed';

  const currentTopic = useMemo(
    () => GRAMMAR_TOPICS.find((t) => t.id === selectedTopicId) ?? GRAMMAR_TOPICS[0],
    [selectedTopicId]
  );

  const activeQuestions = useMemo(() => {
    let base: ExerciseQuestion[];
    if (isMixedExam) {
      // Pick 2 questions from each topic (12 total, or 10 deterministic mixed)
      base = GRAMMAR_TOPICS.flatMap((topic) =>
        EXERCISE_QUESTIONS.filter((q) => q.topicId === topic.id).slice(0, 2)
      );
    } else {
      base = EXERCISE_QUESTIONS.filter((q) => q.topicId === selectedTopicId);
    }

    if (retrySubsetIds && retrySubsetIds.length > 0) {
      const subset = base.filter((q) => retrySubsetIds.includes(q.id));
      if (subset.length > 0) return subset;
    }
    return base;
  }, [isMixedExam, selectedTopicId, retrySubsetIds]);

  // Reset exercise state when topic or quick-exam trigger changes
  useEffect(() => {
    setAnswers({});
    setCheckedQuestions({});
    setRevealedHints({});
    setSubmittedAttempt(null);
    setRetrySubsetIds(null);
    setElapsedSeconds(0);
    if (examTriggerKey > 0 && selectedTopicId === 'mixed') {
      setMode('exam');
      setShowTheory(false);
    }
  }, [selectedTopicId, examTriggerKey]);

  // Live timer while quiz is active
  useEffect(() => {
    if (submittedAttempt) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [submittedAttempt]);

  const answeredCount = activeQuestions.filter(
    (q) => (answers[q.id] ?? '').trim().length > 0
  ).length;

  const handleAnswerChange = (questionId: string, value: string) => {
    if (submittedAttempt) return;
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleSentenceTokenClick = (q: ExerciseQuestion, token: string, indexInPool: number) => {
    if (submittedAttempt) return;
    // Track selected tokens using indices serialized or rebuild cleanly
    const currentText = answers[q.id] ?? '';
    const currentWords = currentText ? currentText.split(' ').filter(Boolean) : [];
    const nextWords = [...currentWords, token];
    // Mark using a hidden token-index list? Better: compare counts so duplicate words like "I" work accurately!
    void indexInPool;
    handleAnswerChange(q.id, nextWords.join(' '));
  };

  const handleRemoveLastOrWord = (q: ExerciseQuestion, removeIndex: number) => {
    if (submittedAttempt) return;
    const currentWords = (answers[q.id] ?? '').split(' ').filter(Boolean);
    currentWords.splice(removeIndex, 1);
    handleAnswerChange(q.id, currentWords.join(' '));
  };

  const handleCheckSingle = (questionId: string) => {
    setCheckedQuestions((prev) => ({ ...prev, [questionId]: true }));
  };

  const handleSubmitAll = () => {
    const results: QuizQuestionResult[] = activeQuestions.map((q) => {
      const userAns = answers[q.id] ?? '';
      return {
        questionId: q.id,
        prompt:
          q.type === 'fill-blank'
            ? `${q.sentenceBefore ?? ''} [___] ${q.sentenceAfter ?? ''}`.trim()
            : q.prompt,
        type: q.type,
        userAnswer: userAns.trim() || '(Chưa trả lời)',
        correctAnswer: q.correctAnswer,
        isCorrect: checkIsCorrect(q, userAns),
        explanationVi: q.explanationVi,
      };
    });

    const score = results.filter((r) => r.isCorrect).length;
    const total = results.length;
    const percentage = total > 0 ? Math.round((score / total) * 100) : 0;

    const attempt: QuizAttempt = {
      id: `quiz-${Date.now()}`,
      topicId: isMixedExam ? 'mixed' : currentTopic.id,
      topicTitle: isMixedExam ? 'Kiểm tra tổng hợp ngữ pháp' : currentTopic.title,
      mode,
      score,
      total,
      percentage,
      durationSeconds: Math.max(1, elapsedSeconds),
      completedAt: new Date().toISOString(),
      results,
    };

    setSubmittedAttempt(attempt);
    onCompleteQuiz(attempt);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetQuiz = (subsetIds: string[] | null = null) => {
    setAnswers({});
    setCheckedQuestions({});
    setRevealedHints({});
    setSubmittedAttempt(null);
    setRetrySubsetIds(subsetIds);
    setElapsedSeconds(0);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-8">
      {/* Header & Mode Switch */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-blue-700">
            Ngữ pháp trọng tâm · Tự động chấm điểm & giải thích chi tiết
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            {isMixedExam ? 'Kiểm tra tổng hợp ngữ pháp' : currentTopic.title}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {isMixedExam
              ? 'Tổng hợp 12 câu hỏi thuộc 6 chuyên đề: Trắc nghiệm, Điền từ và Sắp xếp câu.'
              : `${currentTopic.englishTitle} · Trình độ ${currentTopic.level}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
          <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setMode('practice');
                handleResetQuiz(null);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                mode === 'practice'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Luyện tập từng câu
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('exam');
                handleResetQuiz(null);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                mode === 'exam'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Thi chấm điểm
            </button>
          </div>

          {!isMixedExam && (
            <button
              type="button"
              onClick={() => setShowTheory((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
            >
              <BookMarked className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
              <span>{showTheory ? 'Ẩn lý thuyết' : 'Xem lý thuyết'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Topic Selection Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => onSelectTopic('mixed')}
          className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            isMixedExam
              ? 'bg-blue-700 text-white'
              : 'bg-blue-50 text-blue-800 border border-blue-200 hover:bg-blue-100'
          }`}
        >
          Kiểm tra tổng hợp (12 câu)
        </button>

        {GRAMMAR_TOPICS.map((topic) => {
          const isActive = selectedTopicId === topic.id;
          const latest = progress.quizHistory.find((h) => h.topicId === topic.id);
          return (
            <button
              key={topic.id}
              type="button"
              onClick={() => onSelectTopic(topic.id)}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {topic.title}
              {latest ? ` (${latest.percentage}%)` : ''}
            </button>
          );
        })}
      </div>

      {/* Auto-Graded Result Report Banner (if submitted) */}
      {submittedAttempt && (
        <section
          aria-live="polite"
          className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-6">
            <div className="space-y-1">
              <p className="text-xs font-medium text-slate-500">
                Kết quả chấm điểm tự động · {submittedAttempt.topicTitle}
              </p>
              <h2
                className={`font-display text-2xl sm:text-3xl font-bold ${
                  getPerformanceLabel(submittedAttempt.percentage).toneClass
                }`}
              >
                {getPerformanceLabel(submittedAttempt.percentage).title}
              </h2>
            </div>

            <div className="flex items-center gap-6 shrink-0">
              <div className="text-right">
                <p className="text-xs text-slate-500">Điểm số</p>
                <p className="font-display text-3xl font-bold text-slate-900 tabular-nums">
                  {submittedAttempt.score}/{submittedAttempt.total}{' '}
                  <span className="text-lg font-mono text-blue-700">
                    ({submittedAttempt.percentage}%)
                  </span>
                </p>
              </div>
              <div className="text-right border-l border-slate-200 pl-6">
                <p className="text-xs text-slate-500">Thời gian</p>
                <p className="font-mono text-xl font-semibold text-slate-800 tabular-nums">
                  {formatTimer(submittedAttempt.durationSeconds)}
                </p>
              </div>
            </div>
          </div>

          {/* Breakdown by Question Type */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {(['multiple-choice', 'fill-blank', 'sentence-order'] as ExerciseType[]).map(
              (type) => {
                const items = submittedAttempt.results.filter((r) => r.type === type);
                const correct = items.filter((r) => r.isCorrect).length;
                return (
                  <div
                    key={type}
                    className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between"
                  >
                    <span className="text-xs font-medium text-slate-700">
                      {getExerciseTypeLabel(type)}
                    </span>
                    <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                      {items.length > 0 ? `${correct}/${items.length}` : '—'}
                    </span>
                  </div>
                );
              }
            )}
          </div>

          {/* Detailed Question Review */}
          <div className="space-y-3">
            <h3 className="font-display text-base font-bold text-slate-900">
              Chi tiết đáp án & giải thích
            </h3>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {submittedAttempt.results.map((res, idx) => (
                <div key={res.questionId} className="p-4 sm:p-5 bg-white space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-900">
                      <span className="font-mono text-slate-400 mr-2">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      {res.prompt}
                    </p>
                    {res.isCorrect ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        Chính xác
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 shrink-0">
                        <XCircle className="w-4 h-4" aria-hidden="true" />
                        Chưa đúng
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                    <span
                      className={
                        res.isCorrect
                          ? 'text-emerald-700 font-medium'
                          : 'text-rose-700 font-medium'
                      }
                    >
                      Bạn chọn: <span className="font-mono">{res.userAnswer}</span>
                    </span>
                    {!res.isCorrect && (
                      <span className="text-emerald-700 font-medium">
                        Đáp án đúng:{' '}
                        <span className="font-mono">{res.correctAnswer}</span>
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 rounded-lg p-3">
                    {res.explanationVi}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {submittedAttempt.results.some((r) => !r.isCorrect) && (
              <button
                type="button"
                onClick={() =>
                  handleResetQuiz(
                    submittedAttempt.results
                      .filter((r) => !r.isCorrect)
                      .map((r) => r.questionId)
                  )
                }
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl cursor-pointer transition-colors"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>
                  Làm lại {submittedAttempt.results.filter((r) => !r.isCorrect).length} câu sai
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => handleResetQuiz(null)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer transition-colors"
            >
              <span>Làm lại toàn bộ bài</span>
            </button>
          </div>
        </section>
      )}

      {/* Main Content Split: Theory Guide + Exercise Workspace */}
      {!submittedAttempt && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Concise Grammar Theory Panel */}
          {!isMixedExam && showTheory && (
            <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Tóm tắt kiến thức trọng tâm
                </h2>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                  {currentTopic.summary}
                </p>
              </div>

              <div className="space-y-4">
                {currentTopic.rules.map((rule) => (
                  <div
                    key={rule.label}
                    className="border border-slate-200 rounded-xl p-4 space-y-2.5 bg-slate-50/60"
                  >
                    <p className="text-xs font-bold text-slate-900">{rule.label}</p>
                    <p className="font-mono text-xs sm:text-sm text-blue-800 bg-white border border-slate-200 rounded-lg px-3 py-2">
                      {rule.formula}
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed">{rule.usage}</p>
                    <div className="pt-2 border-t border-slate-200/70 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-900">
                          “{rule.exampleEn}”
                        </p>
                        <button
                          type="button"
                          onClick={() => speakEnglish(rule.exampleEn)}
                          aria-label="Nghe câu ví dụ ngữ pháp"
                          className="p-1 text-slate-500 hover:text-blue-700 cursor-pointer shrink-0"
                        >
                          <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <p className="text-xs text-slate-500">{rule.exampleVi}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="border border-amber-200 bg-amber-50/70 rounded-xl p-4 space-y-1.5">
                <p className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-amber-700" aria-hidden="true" />
                  Lỗi thường gặp cần tránh
                </p>
                <p className="text-xs text-rose-700 line-through">
                  {currentTopic.commonMistake.wrong}
                </p>
                <p className="text-xs font-semibold text-emerald-800">
                  {currentTopic.commonMistake.right}
                </p>
                <p className="text-xs text-slate-600">{currentTopic.commonMistake.reason}</p>
              </div>
            </aside>
          )}

          {/* Exercise List */}
          <div
            className={`${
              !isMixedExam && showTheory ? 'lg:col-span-7' : 'lg:col-span-12'
            } space-y-5`}
          >
            {/* Status Bar */}
            <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-xs text-slate-600">
                <span className="font-semibold text-slate-900 tabular-nums">
                  Đã trả lời {answeredCount}/{activeQuestions.length} câu
                </span>
                {retrySubsetIds && (
                  <span className="text-amber-700 font-medium">
                    · Đang ôn lại câu sai
                  </span>
                )}
              </div>

              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-600 tabular-nums">
                  <Clock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  {formatTimer(elapsedSeconds)}
                </span>
                <button
                  type="button"
                  onClick={() => handleResetQuiz(null)}
                  className="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  Làm mới
                </button>
              </div>
            </div>

            {/* Question Cards */}
            <div className="space-y-5">
              {activeQuestions.map((q, index) => {
                const userAnswer = answers[q.id] ?? '';
                const isChecked = checkedQuestions[q.id] ?? false;
                const isCorrect = checkIsCorrect(q, userAnswer);
                const hintOpen = revealedHints[q.id] ?? false;

                return (
                  <article
                    key={q.id}
                    className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span>
                        Câu {index + 1} / {activeQuestions.length} ·{' '}
                        {getExerciseTypeLabel(q.type)}
                      </span>
                      {q.hint && (
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedHints((prev) => ({
                              ...prev,
                              [q.id]: !prev[q.id],
                            }))
                          }
                          className="inline-flex items-center gap-1 text-blue-700 hover:underline cursor-pointer"
                        >
                          <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{hintOpen ? 'Ẩn gợi ý' : 'Gợi ý'}</span>
                        </button>
                      )}
                    </div>

                    <h3 className="text-base font-semibold text-slate-900 leading-relaxed">
                      {q.prompt}
                    </h3>

                    {hintOpen && q.hint && (
                      <p className="text-xs text-blue-800 bg-blue-50 border border-blue-100 rounded-lg px-3.5 py-2">
                        Gợi ý: {q.hint}
                      </p>
                    )}

                    {/* Type 1: Multiple Choice */}
                    {q.type === 'multiple-choice' && q.options && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {q.options.map((opt, optIdx) => {
                          const selected = userAnswer === opt;
                          const optionLetter = ['A', 'B', 'C', 'D'][optIdx] ?? '';

                          let stateStyle =
                            'bg-white border-slate-200 text-slate-800 hover:border-blue-400 hover:bg-blue-50/40';
                          if (selected && !isChecked) {
                            stateStyle =
                              'bg-blue-50 border-blue-600 text-blue-900 ring-1 ring-blue-600';
                          } else if (isChecked && opt === q.correctAnswer) {
                            stateStyle =
                              'bg-emerald-50 border-emerald-600 text-emerald-900';
                          } else if (isChecked && selected && opt !== q.correctAnswer) {
                            stateStyle = 'bg-rose-50 border-rose-500 text-rose-900';
                          }

                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => handleAnswerChange(q.id, opt)}
                              className={`w-full text-left px-4 py-3 border rounded-xl text-sm font-medium transition-colors flex items-center gap-3 cursor-pointer ${stateStyle}`}
                            >
                              <span className="font-mono text-xs font-bold text-slate-400 w-5 shrink-0">
                                {optionLetter}.
                              </span>
                              <span>{opt}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Type 2: Fill in the blank */}
                    {q.type === 'fill-blank' && (
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm sm:text-base text-slate-800 leading-loose">
                        <span>{q.sentenceBefore} </span>
                        <input
                          type="text"
                          value={userAnswer}
                          onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                          placeholder="nhập đáp án..."
                          aria-label={`Điền đáp án câu ${index + 1}`}
                          className="inline-block w-40 sm:w-48 mx-1 px-3 py-1 bg-white border border-slate-300 rounded-lg font-mono text-sm text-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                        <span> {q.sentenceAfter}</span>
                      </div>
                    )}

                    {/* Type 3: Sentence Order */}
                    {q.type === 'sentence-order' && q.tokens && (
                      <div className="space-y-3">
                        {/* Constructed Sentence Area */}
                        <div className="min-h-[56px] bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-wrap items-center gap-2">
                          {userAnswer.trim().length === 0 ? (
                            <span className="text-xs text-slate-400">
                              Nhấn vào các từ bên dưới theo đúng thứ tự để ghép câu...
                            </span>
                          ) : (
                            userAnswer
                              .split(' ')
                              .filter(Boolean)
                              .map((word, wIdx) => (
                                <button
                                  key={`${word}-${wIdx}`}
                                  type="button"
                                  onClick={() => handleRemoveLastOrWord(q, wIdx)}
                                  className="px-3 py-1.5 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer transition-colors"
                                >
                                  {word}
                                </button>
                              ))
                          )}
                        </div>

                        {/* Available Word Bank */}
                        <div className="flex flex-wrap items-center gap-2">
                          {(() => {
                            const usedWords = userAnswer.split(' ').filter(Boolean);
                            const usedCounts = new Map<string, number>();
                            usedWords.forEach((w) =>
                              usedCounts.set(w, (usedCounts.get(w) ?? 0) + 1)
                            );

                            return q.tokens.map((tok, tIdx) => {
                              const remainingUsed = usedCounts.get(tok) ?? 0;
                              const isUsed = remainingUsed > 0;
                              if (isUsed) {
                                usedCounts.set(tok, remainingUsed - 1);
                              }

                              return (
                                <button
                                  key={`${tok}-${tIdx}`}
                                  type="button"
                                  disabled={isUsed}
                                  onClick={() => handleSentenceTokenClick(q, tok, tIdx)}
                                  className={`px-3 py-1.5 text-sm font-medium border rounded-lg transition-colors ${
                                    isUsed
                                      ? 'bg-slate-100 border-slate-200 text-slate-300 cursor-not-allowed'
                                      : 'bg-white border-slate-300 text-slate-800 hover:border-blue-500 hover:bg-blue-50 cursor-pointer'
                                  }`}
                                >
                                  {tok}
                                </button>
                              );
                            });
                          })()}

                          {userAnswer.trim().length > 0 && (
                            <button
                              type="button"
                              onClick={() => handleAnswerChange(q.id, '')}
                              className="text-xs font-medium text-slate-500 hover:text-slate-800 ml-2 cursor-pointer"
                            >
                              Xóa làm lại
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Instant Check in Practice Mode */}
                    {mode === 'practice' && (
                      <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                        <button
                          type="button"
                          disabled={!userAnswer.trim()}
                          onClick={() => handleCheckSingle(q.id)}
                          className="px-4 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer"
                        >
                          Kiểm tra câu này
                        </button>

                        {isChecked && (
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                              isCorrect ? 'text-emerald-700' : 'text-rose-700'
                            }`}
                          >
                            {isCorrect ? (
                              <>
                                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                                Chính xác
                              </>
                            ) : (
                              <>
                                <XCircle className="w-4 h-4" aria-hidden="true" />
                                Chưa đúng · Đáp án: {q.correctAnswer}
                              </>
                            )}
                          </span>
                        )}
                      </div>
                    )}

                    {mode === 'practice' && isChecked && (
                      <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-3.5 leading-relaxed">
                        {q.explanationVi}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>

            {/* Submit & Auto-Grade CTA */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Hoàn tất bài tập và lưu kết quả vào bảng thống kê
                </p>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  Bạn đã trả lời {answeredCount}/{activeQuestions.length} câu hỏi.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSubmitAll}
                className="px-6 py-3 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Nộp bài & Chấm điểm tự động
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
