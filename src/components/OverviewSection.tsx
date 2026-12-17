import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  RotateCw,
  Volume2,
} from 'lucide-react';
import { GRAMMAR_TOPICS } from '../data/grammar';
import { VOCAB_DECKS } from '../data/vocabulary';
import { AppTab, UserProgress, VocabCard } from '../types/learning';
import { speakEnglish } from '../utils/speech';
import { computeStreakDays } from '../utils/storage';

interface OverviewSectionProps {
  allCards: VocabCard[];
  progress: UserProgress;
  onNavigate: (tab: AppTab) => void;
  onOpenDeck: (deckId: string) => void;
  onOpenGrammarTopic: (topicId: string) => void;
}

export function OverviewSection({
  allCards,
  progress,
  onNavigate,
  onOpenDeck,
  onOpenGrammarTopic,
}: OverviewSectionProps) {
  const [previewFlipped, setPreviewFlipped] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const previewCard = allCards[0];
  const masteredCount = progress.masteredCardIds.length;
  const totalCards = allCards.length;
  const streakDays = computeStreakDays(progress.dailyActivity);

  const totalQuizzes = progress.quizHistory.length;
  const averageAccuracy =
    totalQuizzes > 0
      ? Math.round(
          progress.quizHistory.reduce((acc, q) => acc + q.percentage, 0) / totalQuizzes
        )
      : 0;

  const totalQuestionsAnswered = progress.quizHistory.reduce(
    (acc, q) => acc + q.total,
    0
  );

  const handleSpeakPreview = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!previewCard) return;
    speakEnglish(previewCard.word, {
      accent: 'en-US',
      rate: 1,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
  };

  return (
    <div className="space-y-12">
      {/* Hero Split Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch pt-2">
        <div className="lg:col-span-7 flex flex-col justify-between bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 shadow-xs">
          <div className="space-y-5">
            <p className="text-xs font-medium text-blue-700 tracking-wide">
              Lộ trình từ vựng · Ngữ pháp thực hành · Thống kê tự động
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.15] text-balance">
              Làm chủ tiếng Anh qua Flashcard phát âm và bài tập thông minh
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
              Ghi nhớ từ vựng theo ngữ cảnh với giọng đọc chuẩn Anh – Mỹ, rèn luyện chắc
              chắn các chuyên đề ngữ pháp trọng tâm và theo dõi tiến bộ từng ngày.
            </p>
          </div>

          <div className="pt-8 space-y-6">
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('flashcards')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
              >
                <span>Bắt đầu học Flashcard</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('grammar')}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <span>Luyện tập ngữ pháp</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 border-t border-slate-100 pt-5">
              <span>{totalCards} từ vựng chọn lọc</span>
              <span aria-hidden="true">·</span>
              <span>Phát âm US & UK trực tiếp</span>
              <span aria-hidden="true">·</span>
              <span>{GRAMMAR_TOPICS.length} chuyên đề ngữ pháp</span>
              <span aria-hidden="true">·</span>
              <span>Tự động chấm điểm chi tiết</span>
            </div>
          </div>
        </div>

        {/* Right Hero Anchor: Live Interactive Mini Flashcard */}
        <div className="lg:col-span-5 flex flex-col bg-slate-100/70 border border-slate-200 rounded-2xl p-6 sm:p-8 justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-4">
            <span className="font-medium text-slate-700">Thẻ học tương tác mẫu</span>
            <span>Nhấn thẻ để lật mặt</span>
          </div>

          {previewCard && (
            <div className="perspective-1200 w-full flex-1 min-h-[260px] flex">
              <div
                role="button"
                tabIndex={0}
                onClick={() => setPreviewFlipped((v) => !v)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setPreviewFlipped((v) => !v);
                  }
                }}
                aria-label="Thẻ từ vựng mẫu, nhấn để lật mặt"
                className={`relative w-full min-h-[260px] preserve-3d transition-transform duration-500 cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  previewFlipped ? 'rotate-y-180' : ''
                }`}
              >
                {/* Front */}
                <div className="absolute inset-0 backface-hidden bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between shadow-sm">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>
                      {previewCard.partOfSpeech} · Cấp độ {previewCard.level}
                    </span>
                    <RotateCw className="w-4 h-4 text-slate-400" aria-hidden="true" />
                  </div>

                  <div className="flex flex-col items-center text-center gap-3 my-auto py-4">
                    {/* Crisp SVG Apple Illustration for the iconic "apple" starter card */}
                    <svg
                      viewBox="0 0 64 64"
                      className="w-14 h-14"
                      aria-hidden="true"
                    >
                      <path
                        d="M32 16c0-5 4-9 9-10 0 5-4 9-9 10z"
                        fill="#10B981"
                      />
                      <path
                        d="M32 16c0-4-2-7-4-9"
                        stroke="#78350F"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        fill="none"
                      />
                      <path
                        d="M32 19c-9-3-18 3-18 15 0 11 8 22 14 22 2.5 0 3.5-1 4-1s1.5 1 4 1c6 0 14-11 14-22 0-12-9-18-18-15z"
                        fill="#EF4444"
                      />
                      <path
                        d="M22 26c-2 3-2.5 7-1.5 10"
                        stroke="#FCA5A5"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        fill="none"
                      />
                    </svg>
                    <div className="space-y-1">
                      <h2 className="font-display text-3xl font-bold text-slate-900 tracking-tight">
                        {previewCard.word}
                      </h2>
                      <p className="font-mono text-sm text-slate-500">
                        {previewCard.ipa}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={handleSpeakPreview}
                      className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" aria-hidden="true" />
                      <span>{isSpeaking ? 'Đang phát âm...' : 'Nghe phát âm'}</span>
                    </button>
                    <span className="text-xs text-slate-400">Xem nghĩa →</span>
                  </div>
                </div>

                {/* Back */}
                <div className="absolute inset-0 backface-hidden rotate-y-180 bg-slate-900 text-white rounded-xl p-6 flex flex-col justify-between shadow-sm">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Nghĩa tiếng Việt & Ví dụ</span>
                    <RotateCw className="w-4 h-4 text-slate-400" aria-hidden="true" />
                  </div>

                  <div className="space-y-3 my-auto">
                    <p className="font-display text-2xl font-bold text-white">
                      {previewCard.meaningVi}
                    </p>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      {previewCard.definitionEn}
                    </p>
                    <div className="pt-2 border-t border-slate-800 space-y-1">
                      <p className="text-sm text-sky-300 font-medium">
                        “{previewCard.exampleEn}”
                      </p>
                      <p className="text-xs text-slate-400">{previewCard.exampleVi}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-400 pt-2">
                    <span>{previewCard.collocations.join(' · ')}</span>
                    <span>Quay lại</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Full-width 4-Column Live KPI Strip */}
      <section
        aria-label="Tóm tắt tiến độ học tập"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Từ vựng đã thuộc</p>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
            {masteredCount}
            <span className="text-base font-medium text-slate-400">/{totalCards}</span>
          </p>
          <p className="mt-1 text-xs text-emerald-700 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sẵn sàng ôn tập</span>
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Điểm trung bình bài tập</p>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
            {totalQuizzes > 0 ? `${averageAccuracy}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {totalQuizzes > 0
              ? `Từ ${totalQuizzes} lượt kiểm tra`
              : 'Chưa có bài kiểm tra'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Câu hỏi đã hoàn thành</p>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
            {totalQuestionsAnswered}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Trắc nghiệm · Điền từ · Ghép câu
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Chuỗi ngày học tập</p>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
            {streakDays} <span className="text-base font-medium text-slate-500">ngày</span>
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Tổng {progress.totalMinutesStudied} phút tích lũy
          </p>
        </div>
      </section>

      {/* Quick Access Modules: Vocab Decks & Grammar Tracks */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Vocabulary Decks */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <BookOpen className="w-5 h-5 text-blue-600" aria-hidden="true" />
              <h2 className="font-display text-xl font-bold text-slate-900">
                Bộ thẻ từ vựng theo chủ đề
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('flashcards')}
              className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Mở tất cả →
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {VOCAB_DECKS.map((deck) => {
              const deckCards = allCards.filter((c) => c.deckId === deck.id);
              const deckMastered = deckCards.filter((c) =>
                progress.masteredCardIds.includes(c.id)
              ).length;
              const pct =
                deckCards.length > 0
                  ? Math.round((deckMastered / deckCards.length) * 100)
                  : 0;

              return (
                <button
                  key={deck.id}
                  type="button"
                  onClick={() => onOpenDeck(deck.id)}
                  className="w-full py-3.5 flex items-center justify-between gap-4 text-left hover:bg-slate-50 -mx-2 px-2 rounded-lg transition-colors cursor-pointer group"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-slate-900 group-hover:text-blue-700 transition-colors">
                      {deck.title}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {deckCards.length} thẻ · Trình độ {deck.levelRange}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="w-20 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-xs font-mono text-slate-600 tabular-nums w-9 text-right">
                      {pct}%
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Grammar Topics */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <GraduationCap className="w-5 h-5 text-blue-600" aria-hidden="true" />
              <h2 className="font-display text-xl font-bold text-slate-900">
                Chuyên đề ngữ pháp & Bài tập
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('grammar')}
              className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Vào luyện tập →
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {GRAMMAR_TOPICS.map((topic) => {
              const latestAttempt = progress.quizHistory.find(
                (q) => q.topicId === topic.id
              );

              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => onOpenGrammarTopic(topic.id)}
                  className="w-full py-3.5 flex items-center justify-between gap-4 text-left hover:bg-slate-50 -mx-2 px-2 rounded-lg transition-colors cursor-pointer group"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-slate-900 group-hover:text-blue-700 transition-colors">
                      {topic.title}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {topic.englishTitle} · {topic.level}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    {latestAttempt ? (
                      <span className="text-xs font-mono font-semibold text-emerald-700 tabular-nums">
                        {latestAttempt.score}/{latestAttempt.total} ({latestAttempt.percentage}%)
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">Chưa làm</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
