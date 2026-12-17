import { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  RotateCcw,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { GRAMMAR_TOPICS } from '../data/grammar';
import { VOCAB_DECKS } from '../data/vocabulary';
import { QuizAttempt, UserProgress, VocabCard } from '../types/learning';
import { computeStreakDays, getPastDaysKeys } from '../utils/storage';

interface AnalyticsViewProps {
  allCards: VocabCard[];
  progress: UserProgress;
  onOpenGrammarTopic: (topicId: string) => void;
  onOpenDeck: (deckId: string) => void;
  onResetProgress: () => void;
}

export function AnalyticsView({
  allCards,
  progress,
  onOpenGrammarTopic,
  onOpenDeck,
  onResetProgress,
}: AnalyticsViewProps) {
  const [selectedAttempt, setSelectedAttempt] = useState<QuizAttempt | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const totalCards = allCards.length;
  const masteredCount = progress.masteredCardIds.length;
  const reviewCount = progress.reviewCardIds.length;
  const streakDays = computeStreakDays(progress.dailyActivity);

  const totalQuizzes = progress.quizHistory.length;
  const avgAccuracy =
    totalQuizzes > 0
      ? Math.round(
          progress.quizHistory.reduce((acc, q) => acc + q.percentage, 0) / totalQuizzes
        )
      : 0;

  // 7-day SVG chart data
  const past7Days = getPastDaysKeys(7);
  const chartData = past7Days.map((dateKey) => {
    const entry = progress.dailyActivity[dateKey];
    const cards = entry?.cardsReviewed ?? 0;
    const exercises = entry?.exercisesCompleted ?? 0;
    const [, m, d] = dateKey.split('-');
    return {
      dateKey,
      label: `${d}/${m}`,
      cards,
      exercises,
      total: cards + exercises,
    };
  });

  const maxActivity = Math.max(8, ...chartData.map((d) => d.total));

  const formatDateTime = (iso: string) => {
    try {
      const date = new Date(iso);
      return date.toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-blue-700">
            Phân tích hiệu quả học tập · Lưu trữ tự động
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            Thống kê kết quả học tập
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Theo dõi mức độ ghi nhớ từ vựng, độ chính xác từng chuyên đề ngữ pháp và lịch sử làm bài.
          </p>
        </div>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:text-rose-700 hover:border-rose-200 rounded-lg cursor-pointer self-start sm:self-auto"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Đặt lại dữ liệu</span>
          </button>
        ) : (
          <div className="flex items-center gap-2 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 self-start sm:self-auto">
            <span className="text-xs font-medium text-rose-800">Xóa toàn bộ tiến độ?</span>
            <button
              type="button"
              onClick={() => {
                onResetProgress();
                setConfirmReset(false);
              }}
              className="px-2.5 py-1 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded cursor-pointer"
            >
              Xác nhận
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded cursor-pointer"
            >
              Hủy
            </button>
          </div>
        )}
      </div>

      {/* 4 KPI Summary Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Từ vựng đã thuộc</p>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
            {masteredCount}
            <span className="text-base font-medium text-slate-400">/{totalCards}</span>
          </p>
          <p className="mt-1 text-xs text-amber-700 tabular-nums">
            {reviewCount} thẻ đang đánh dấu ôn lại
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Độ chính xác trung bình</p>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
            {totalQuizzes > 0 ? `${avgAccuracy}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Qua {totalQuizzes} bài kiểm tra
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Chuỗi ngày học liên tiếp</p>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
            {streakDays} <span className="text-base font-medium text-slate-500">ngày</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">Duy trì đều đặn mỗi ngày</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Thời gian tích lũy</p>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
            {progress.totalMinutesStudied}{' '}
            <span className="text-base font-medium text-slate-500">phút</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">Flashcard & Ngữ pháp</p>
        </div>
      </section>

      {/* 7-Day Activity Chart + Grammar Mastery Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 7-Day SVG Activity Chart */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Hoạt động 7 ngày gần nhất
              </h2>
              <p className="text-xs text-slate-500">
                Số lượt thẻ từ vựng và câu hỏi bài tập hoàn thành mỗi ngày
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-blue-600" aria-hidden="true" />
                Flashcard
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600" aria-hidden="true" />
                Bài tập
              </span>
            </div>
          </div>

          <div className="pt-2">
            <svg
              viewBox="0 0 420 190"
              className="w-full h-48 overflow-visible"
              role="img"
              aria-label="Biểu đồ hoạt động học tập 7 ngày gần nhất"
            >
              {/* Horizontal Grid Lines */}
              {[0, 0.5, 1].map((ratio) => {
                const y = 150 - ratio * 120;
                const val = Math.round(ratio * maxActivity);
                return (
                  <g key={ratio}>
                    <line
                      x1="32"
                      y1={y}
                      x2="408"
                      y2={y}
                      stroke="#E2E8F0"
                      strokeDasharray={ratio === 0 ? undefined : '3 3'}
                    />
                    <text
                      x="24"
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-400 text-[10px] font-mono"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              {/* Grouped / Stacked Bars */}
              {chartData.map((day, idx) => {
                const slotWidth = 376 / 7;
                const barWidth = 22;
                const x = 36 + idx * slotWidth + (slotWidth - barWidth) / 2;

                const cardHeight = (day.cards / maxActivity) * 120;
                const exHeight = (day.exercises / maxActivity) * 120;

                const exY = 150 - exHeight;
                const cardY = exY - cardHeight;

                return (
                  <g key={day.dateKey}>
                    {/* Background hover track */}
                    <rect
                      x={x}
                      y={30}
                      width={barWidth}
                      height={120}
                      rx={4}
                      fill="#F8FAFC"
                    />
                    {day.exercises > 0 && (
                      <rect
                        x={x}
                        y={exY}
                        width={barWidth}
                        height={exHeight}
                        rx={day.cards === 0 ? 4 : 0}
                        fill="#059669"
                      />
                    )}
                    {day.cards > 0 && (
                      <rect
                        x={x}
                        y={cardY}
                        width={barWidth}
                        height={cardHeight}
                        rx={4}
                        fill="#2563EB"
                      />
                    )}
                    {day.total > 0 && (
                      <text
                        x={x + barWidth / 2}
                        y={Math.min(cardY, exY) - 6}
                        textAnchor="middle"
                        className="fill-slate-700 text-[10px] font-mono font-semibold"
                      >
                        {day.total}
                      </text>
                    )}
                    <text
                      x={x + barWidth / 2}
                      y={170}
                      textAnchor="middle"
                      className="fill-slate-500 text-[11px] font-mono"
                    >
                      {day.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Grammar Topic Mastery */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Năng lực theo chuyên đề ngữ pháp
            </h2>
            <p className="text-xs text-slate-500">
              Điểm trung bình từ các lần làm bài giúp nhận diện chuyên đề cần ôn lại
            </p>
          </div>

          <div className="space-y-4">
            {GRAMMAR_TOPICS.map((topic) => {
              const attempts = progress.quizHistory.filter(
                (q) => q.topicId === topic.id
              );
              const avg =
                attempts.length > 0
                  ? Math.round(
                      attempts.reduce((acc, a) => acc + a.percentage, 0) /
                        attempts.length
                    )
                  : null;

              return (
                <div key={topic.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => onOpenGrammarTopic(topic.id)}
                      className="font-semibold text-slate-800 hover:text-blue-700 text-left truncate cursor-pointer"
                    >
                      {topic.title}
                    </button>
                    <span className="font-mono text-slate-600 tabular-nums shrink-0">
                      {avg !== null
                        ? `${avg}% · ${attempts.length} lượt`
                        : 'Chưa kiểm tra'}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        avg === null
                          ? 'bg-slate-200'
                          : avg >= 80
                          ? 'bg-emerald-600'
                          : avg >= 60
                          ? 'bg-blue-600'
                          : 'bg-amber-500'
                      }`}
                      style={{ width: `${avg ?? 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Vocabulary Deck Completion */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Tiến độ ghi nhớ theo bộ từ vựng
          </h2>
          <p className="text-xs text-slate-500">
            Nhấn vào một chủ đề để tiếp tục ôn tập các thẻ chưa thuộc
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {VOCAB_DECKS.map((deck) => {
            const cards = allCards.filter((c) => c.deckId === deck.id);
            const mastered = cards.filter((c) =>
              progress.masteredCardIds.includes(c.id)
            ).length;
            const review = cards.filter((c) =>
              progress.reviewCardIds.includes(c.id)
            ).length;
            const pct =
              cards.length > 0 ? Math.round((mastered / cards.length) * 100) : 0;

            return (
              <button
                key={deck.id}
                type="button"
                onClick={() => onOpenDeck(deck.id)}
                className="text-left border border-slate-200 hover:border-blue-400 rounded-xl p-4 space-y-3 transition-colors cursor-pointer bg-slate-50/40 hover:bg-white"
              >
                <p className="font-semibold text-sm text-slate-900">{deck.title}</p>
                <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
                  <span>
                    {mastered}/{cards.length} thuộc
                  </span>
                  {review > 0 && (
                    <span className="text-amber-700 inline-flex items-center gap-1">
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      {review}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Quiz History Table */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-slate-900">
          Lịch sử bài tập & chấm điểm
        </h2>

        {progress.quizHistory.length === 0 ? (
          <div className="border border-dashed border-slate-200 rounded-xl p-8 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700">
              Bạn chưa hoàn thành bài kiểm tra ngữ pháp nào.
            </p>
            <p className="text-xs text-slate-500">
              Hãy vào mục Ngữ pháp hoặc nhấn “Kiểm tra nhanh” ở thanh trên cùng để bắt đầu.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-3 pr-4 font-semibold">Chuyên đề</th>
                  <th className="py-3 px-4 font-semibold">Chế độ</th>
                  <th className="py-3 px-4 font-semibold">Điểm số</th>
                  <th className="py-3 px-4 font-semibold">Độ chính xác</th>
                  <th className="py-3 px-4 font-semibold">Thời gian</th>
                  <th className="py-3 px-4 font-semibold">Hoàn thành</th>
                  <th className="py-3 pl-4 font-semibold text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {progress.quizHistory.map((attempt) => (
                  <tr key={attempt.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 pr-4 font-medium text-slate-900">
                      {attempt.topicTitle}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {attempt.mode === 'exam' ? 'Thi chấm điểm' : 'Luyện tập'}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-slate-900">
                      {attempt.score}/{attempt.total}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums">
                      <span
                        className={`font-semibold ${
                          attempt.percentage >= 80
                            ? 'text-emerald-700'
                            : attempt.percentage >= 60
                            ? 'text-blue-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {attempt.percentage}%
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-slate-600">
                      {attempt.durationSeconds}s
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 tabular-nums">
                      {formatDateTime(attempt.completedAt)}
                    </td>
                    <td className="py-3.5 pl-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedAttempt(attempt)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Xem lại</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Review Attempt Modal */}
      {selectedAttempt && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="attempt-modal-title"
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-xl">
            <div className="p-5 sm:p-6 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <h3
                  id="attempt-modal-title"
                  className="font-display text-lg font-bold text-slate-900"
                >
                  {selectedAttempt.topicTitle}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  Kết quả: {selectedAttempt.score}/{selectedAttempt.total} (
                  {selectedAttempt.percentage}%) ·{' '}
                  {formatDateTime(selectedAttempt.completedAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAttempt(null)}
                aria-label="Đóng chi tiết bài làm"
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto divide-y divide-slate-100 space-y-4">
              {selectedAttempt.results.map((r, i) => (
                <div key={r.questionId} className="pt-4 first:pt-0 space-y-1.5">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-900">
                      {i + 1}. {r.prompt}
                    </p>
                    {r.isCorrect ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        Đúng
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 shrink-0">
                        <XCircle className="w-4 h-4" aria-hidden="true" />
                        Sai
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600">
                    Đáp án của bạn:{' '}
                    <span className="font-mono font-semibold text-slate-900">
                      {r.userAnswer}
                    </span>{' '}
                    {!r.isCorrect && (
                      <>
                        · Đáp án đúng:{' '}
                        <span className="font-mono font-semibold text-emerald-700">
                          {r.correctAnswer}
                        </span>
                      </>
                    )}
                  </p>
                  <p className="text-xs text-slate-500 bg-slate-50 rounded-lg p-2.5">
                    {r.explanationVi}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
