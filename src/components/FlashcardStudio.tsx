import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Plus,
  RotateCcw,
  RotateCw,
  Shuffle,
  Volume2,
  X,
} from 'lucide-react';
import { VOCAB_DECKS } from '../data/vocabulary';
import {
  AccentType,
  SpeechSpeed,
  UserProgress,
  VocabCard,
} from '../types/learning';
import { isSpeechSupported, speakEnglish } from '../utils/speech';

interface FlashcardStudioProps {
  allCards: VocabCard[];
  progress: UserProgress;
  selectedDeckId: string;
  onSelectDeck: (deckId: string) => void;
  onMarkCard: (cardId: string, status: 'mastered' | 'review') => void;
  onAddCustomCard: (card: VocabCard) => void;
}

type CardFilter = 'all' | 'unlearned' | 'review' | 'mastered';

export function FlashcardStudio({
  allCards,
  progress,
  selectedDeckId,
  onSelectDeck,
  onMarkCard,
  onAddCustomCard,
}: FlashcardStudioProps) {
  const [filter, setFilter] = useState<CardFilter>('all');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [accent, setAccent] = useState<AccentType>('en-US');
  const [speed, setSpeed] = useState<SpeechSpeed>(1);
  const [speakingTarget, setSpeakingTarget] = useState<'word' | 'example' | null>(null);
  const [shuffledOrder, setShuffledOrder] = useState<string[] | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // Add card form state
  const [newWord, setNewWord] = useState('');
  const [newIpa, setNewIpa] = useState('');
  const [newPos, setNewPos] = useState('noun');
  const [newMeaning, setNewMeaning] = useState('');
  const [newExampleEn, setNewExampleEn] = useState('');
  const [newExampleVi, setNewExampleVi] = useState('');
  const [formError, setFormError] = useState('');

  const speechAvailable = isSpeechSupported();

  const filteredCards = useMemo(() => {
    const byDeck =
      selectedDeckId === 'all'
        ? allCards
        : allCards.filter((c) => c.deckId === selectedDeckId);

    const byStatus = byDeck.filter((c) => {
      if (filter === 'mastered') return progress.masteredCardIds.includes(c.id);
      if (filter === 'review') return progress.reviewCardIds.includes(c.id);
      if (filter === 'unlearned') {
        return (
          !progress.masteredCardIds.includes(c.id) &&
          !progress.reviewCardIds.includes(c.id)
        );
      }
      return true;
    });

    if (!shuffledOrder) return byStatus;

    const orderMap = new Map(shuffledOrder.map((id, idx) => [id, idx]));
    return [...byStatus].sort(
      (a, b) => (orderMap.get(a.id) ?? 999) - (orderMap.get(b.id) ?? 999)
    );
  }, [allCards, selectedDeckId, filter, progress, shuffledOrder]);

  useEffect(() => {
    setCurrentIndex(0);
    setIsFlipped(false);
  }, [selectedDeckId, filter]);

  const safeIndex =
    filteredCards.length > 0 ? Math.min(currentIndex, filteredCards.length - 1) : 0;
  const currentCard = filteredCards[safeIndex];

  const deckInfo = useMemo(() => {
    if (selectedDeckId === 'all') {
      return {
        title: 'Tất cả bộ từ vựng',
        subtitle: 'Tổng hợp toàn bộ từ vựng và thẻ cá nhân của bạn',
      };
    }
    const found = VOCAB_DECKS.find((d) => d.id === selectedDeckId);
    return found ?? { title: 'Chủ đề từ vựng', subtitle: '' };
  }, [selectedDeckId]);

  const handleSpeak = useCallback(
    (text: string, target: 'word' | 'example') => {
      speakEnglish(text, {
        accent,
        rate: speed,
        onStart: () => setSpeakingTarget(target),
        onEnd: () => setSpeakingTarget(null),
        onError: () => setSpeakingTarget(null),
      });
    },
    [accent, speed]
  );

  const handleNext = useCallback(() => {
    if (filteredCards.length === 0) return;
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev + 1) % filteredCards.length);
  }, [filteredCards.length]);

  const handlePrev = useCallback(() => {
    if (filteredCards.length === 0) return;
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev - 1 + filteredCards.length) % filteredCards.length);
  }, [filteredCards.length]);

  const handleRate = useCallback(
    (status: 'mastered' | 'review') => {
      if (!currentCard) return;
      onMarkCard(currentCard.id, status);
      if (filteredCards.length > 1) {
        setIsFlipped(false);
        setCurrentIndex((prev) => (prev + 1) % filteredCards.length);
      }
    },
    [currentCard, filteredCards.length, onMarkCard]
  );

  // Keyboard shortcuts for smooth desktop study
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showAddModal) return;
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setIsFlipped((v) => !v);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key.toLowerCase() === 'a' && currentCard) {
        e.preventDefault();
        handleSpeak(currentCard.word, 'word');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showAddModal, handleNext, handlePrev, handleSpeak, currentCard]);

  const handleShuffle = () => {
    const ids = filteredCards.map((c) => c.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    setShuffledOrder(ids);
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  const handleSubmitNewCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWord.trim() || !newMeaning.trim()) {
      setFormError('Vui lòng nhập từ tiếng Anh và nghĩa tiếng Việt.');
      return;
    }

    const targetDeck = selectedDeckId === 'all' ? 'daily' : selectedDeckId;
    const card: VocabCard = {
      id: `custom-${Date.now()}`,
      deckId: targetDeck,
      word: newWord.trim(),
      ipa: newIpa.trim() || '/.../',
      partOfSpeech: newPos,
      level: 'B1',
      meaningVi: newMeaning.trim(),
      definitionEn: newExampleEn.trim()
        ? 'Personal study flashcard added to your vocabulary deck.'
        : 'Thẻ từ vựng cá nhân do bạn tự tạo.',
      exampleEn:
        newExampleEn.trim() || `I practiced using the word "${newWord.trim()}" today.`,
      exampleVi:
        newExampleVi.trim() || `Tôi đã luyện tập sử dụng từ "${newWord.trim()}" hôm nay.`,
      collocations: ['từ vựng tự thêm'],
      isCustom: true,
    };

    onAddCustomCard(card);
    setNewWord('');
    setNewIpa('');
    setNewMeaning('');
    setNewExampleEn('');
    setNewExampleVi('');
    setFormError('');
    setShowAddModal(false);
    setFilter('all');
  };

  const deckCardsAll =
    selectedDeckId === 'all'
      ? allCards
      : allCards.filter((c) => c.deckId === selectedDeckId);
  const deckMasteredCount = deckCardsAll.filter((c) =>
    progress.masteredCardIds.includes(c.id)
  ).length;
  const deckCompletionPct =
    deckCardsAll.length > 0
      ? Math.round((deckMasteredCount / deckCardsAll.length) * 100)
      : 0;

  return (
    <div className="space-y-8">
      {/* Header & Add Card Action */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-blue-700">
            Học từ vựng chủ động · Phát âm chuẩn bản xứ
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            {deckInfo.title}
          </h1>
          <p className="text-sm text-slate-600 mt-1">{deckInfo.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-blue-600" aria-hidden="true" />
          <span>Thêm từ mới</span>
        </button>
      </div>

      {/* Deck Selector Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => {
            onSelectDeck('all');
            setShuffledOrder(null);
          }}
          className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            selectedDeckId === 'all'
              ? 'bg-slate-900 text-white'
              : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          Tất cả ({allCards.length})
        </button>
        {VOCAB_DECKS.map((deck) => {
          const count = allCards.filter((c) => c.deckId === deck.id).length;
          const isActive = selectedDeckId === deck.id;
          return (
            <button
              key={deck.id}
              type="button"
              onClick={() => {
                onSelectDeck(deck.id);
                setShuffledOrder(null);
              }}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {deck.title} ({count})
            </button>
          );
        })}
      </div>

      {/* Study Stage + Sidebar Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Interactive Flashcard Stage */}
        <div className="lg:col-span-8 study-stage-grid border border-slate-200 rounded-2xl p-5 sm:p-8 space-y-6">
          {/* Toolbar: Status Filter + Accent & Speed */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg">
              {(
                [
                  { id: 'all', label: 'Tất cả' },
                  { id: 'unlearned', label: 'Chưa học' },
                  { id: 'review', label: 'Cần ôn' },
                  { id: 'mastered', label: 'Đã thuộc' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filter === tab.id
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div
                className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg"
                title="Chọn giọng phát âm"
              >
                <button
                  type="button"
                  onClick={() => setAccent('en-US')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                    accent === 'en-US'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  US
                </button>
                <button
                  type="button"
                  onClick={() => setAccent('en-GB')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                    accent === 'en-GB'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  UK
                </button>
              </div>

              <div
                className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg"
                title="Tốc độ đọc"
              >
                {([0.75, 1, 1.15] as SpeechSpeed[]).map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => setSpeed(spd)}
                    className={`px-2 py-1 text-xs font-mono rounded-md cursor-pointer transition-colors tabular-nums ${
                      speed === spd
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {spd}x
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleShuffle}
                aria-label="Xáo trộn thẻ"
                title="Xáo trộn thứ tự thẻ"
                className="p-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg cursor-pointer transition-colors"
              >
                <Shuffle className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* 3D Flip Card */}
          {currentCard ? (
            <div className="space-y-5">
              <div className="perspective-1200 w-full">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setIsFlipped((v) => !v)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setIsFlipped((v) => !v);
                    }
                  }}
                  aria-label={`Thẻ từ ${currentCard.word}, nhấn để lật xem nghĩa`}
                  className={`relative w-full min-h-[340px] sm:min-h-[370px] preserve-3d transition-transform duration-500 cursor-pointer rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    isFlipped ? 'rotate-y-180' : ''
                  }`}
                >
                  {/* Card Front */}
                  <div className="absolute inset-0 backface-hidden bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between shadow-sm">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>
                        {currentCard.partOfSpeech} · Cấp độ {currentCard.level}
                        {currentCard.isCustom ? ' · Thẻ của bạn' : ''}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-slate-400">
                        <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Nhấn để lật</span>
                      </span>
                    </div>

                    <div className="my-auto flex flex-col items-center text-center gap-4 py-4">
                      <h2 className="font-display text-4xl sm:text-5xl font-bold text-slate-900 tracking-tight">
                        {currentCard.word}
                      </h2>
                      <p className="font-mono text-base sm:text-lg text-slate-500">
                        {currentCard.ipa}
                      </p>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSpeak(currentCard.word, 'word');
                        }}
                        disabled={!speechAvailable}
                        className="mt-2 inline-flex items-center gap-2.5 px-5 py-2.5 text-sm font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 disabled:opacity-50 rounded-xl transition-colors cursor-pointer"
                      >
                        <Volume2 className="w-4 h-4" aria-hidden="true" />
                        <span>
                          {speakingTarget === 'word'
                            ? 'Đang phát âm...'
                            : `Phát âm (${accent === 'en-US' ? 'Mỹ' : 'Anh'})`}
                        </span>
                        {speakingTarget === 'word' && (
                          <span
                            aria-hidden="true"
                            className="inline-flex items-end gap-0.5 h-3.5"
                          >
                            <span className="w-0.5 h-full bg-blue-600 rounded-full animate-voice-bar-1" />
                            <span className="w-0.5 h-full bg-blue-600 rounded-full animate-voice-bar-2" />
                            <span className="w-0.5 h-full bg-blue-600 rounded-full animate-voice-bar-3" />
                          </span>
                        )}
                      </button>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-500 pt-4 border-t border-slate-100">
                      <span className="tabular-nums">
                        Thẻ {safeIndex + 1} / {filteredCards.length}
                      </span>
                      <span>
                        {progress.masteredCardIds.includes(currentCard.id) ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Đã thuộc
                          </span>
                        ) : progress.reviewCardIds.includes(currentCard.id) ? (
                          <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                            Đang ôn lại
                          </span>
                        ) : (
                          <span>Từ mới</span>
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Card Back */}
                  <div className="absolute inset-0 backface-hidden rotate-y-180 bg-slate-900 text-white rounded-2xl p-6 sm:p-8 flex flex-col justify-between shadow-sm">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>
                        {currentCard.word} · {currentCard.ipa}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Mặt trước</span>
                      </span>
                    </div>

                    <div className="my-auto space-y-4 py-3">
                      <div>
                        <p className="text-xs text-slate-400">Nghĩa tiếng Việt</p>
                        <h3 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
                          {currentCard.meaningVi}
                        </h3>
                      </div>

                      <p className="text-sm text-slate-300 leading-relaxed">
                        {currentCard.definitionEn}
                      </p>

                      <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-4 space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-sm font-medium text-sky-300 leading-relaxed">
                            “{currentCard.exampleEn}”
                          </p>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSpeak(currentCard.exampleEn, 'example');
                            }}
                            aria-label="Nghe câu ví dụ"
                            className="p-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg shrink-0 cursor-pointer transition-colors"
                          >
                            <Volume2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                        <p className="text-xs text-slate-300">{currentCard.exampleVi}</p>
                      </div>
                    </div>

                    <div className="text-xs text-slate-400 pt-3 border-t border-slate-800">
                      Cụm từ hay gặp: {currentCard.collocations.join(' · ')}
                    </div>
                  </div>
                </div>
              </div>

              {/* Navigation & Spaced Repetition Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    <span>Trước</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer"
                  >
                    <span>Tiếp</span>
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleRate('review')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-amber-800 bg-amber-50 border border-amber-200 hover:bg-amber-100 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    <span>Cần ôn lại</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRate('mastered')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>Đã thuộc</span>
                  </button>
                </div>
              </div>

              <p className="text-xs text-slate-500 hidden sm:block">
                Phím tắt: Space để lật thẻ · A để nghe phát âm · Mũi tên Trái/Phải để chuyển thẻ
              </p>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
              <p className="font-display text-lg font-semibold text-slate-900">
                Không có thẻ nào trong bộ lọc này
              </p>
              <p className="text-sm text-slate-500">
                Hãy chuyển sang mục “Tất cả” hoặc thêm từ vựng mới của riêng bạn.
              </p>
              <button
                type="button"
                onClick={() => setFilter('all')}
                className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
              >
                Xem tất cả thẻ
              </button>
            </div>
          )}
        </div>

        {/* Right Side: Deck Progress & Word Directory */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Tiến độ bộ thẻ</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {deckMasteredCount}/{deckCardsAll.length} ({deckCompletionPct}%)
              </span>
            </div>
            <div className="mt-2 w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-600 rounded-full transition-all"
                style={{ width: `${deckCompletionPct}%` }}
              />
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h2 className="font-display text-base font-bold text-slate-900 mb-3">
              Danh sách từ ({filteredCards.length})
            </h2>
            <div className="max-h-[400px] overflow-y-auto divide-y divide-slate-100 pr-1">
              {filteredCards.map((card, index) => {
                const isSelected = index === safeIndex;
                const isMastered = progress.masteredCardIds.includes(card.id);
                const isReview = progress.reviewCardIds.includes(card.id);

                return (
                  <div
                    key={card.id}
                    className={`py-2.5 px-2.5 rounded-lg flex items-center justify-between gap-2 transition-colors ${
                      isSelected ? 'bg-blue-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentIndex(index);
                        setIsFlipped(false);
                      }}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <p
                        className={`text-sm font-semibold truncate ${
                          isSelected ? 'text-blue-700' : 'text-slate-900'
                        }`}
                      >
                        {card.word}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {card.meaningVi}
                      </p>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isMastered && (
                        <CheckCircle2
                          className="w-4 h-4 text-emerald-600"
                          aria-label="Đã thuộc"
                        />
                      )}
                      {isReview && (
                        <RotateCcw
                          className="w-4 h-4 text-amber-600"
                          aria-label="Cần ôn lại"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => handleSpeak(card.word, 'word')}
                        aria-label={`Nghe phát âm từ ${card.word}`}
                        className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-white rounded-md cursor-pointer"
                      >
                        <Volume2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>
      </div>

      {/* Add Custom Word Modal */}
      {showAddModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-card-title"
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 id="add-card-title" className="font-display text-xl font-bold text-slate-900">
                Thêm thẻ từ vựng mới
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Đóng hộp thoại"
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmitNewCard} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Từ tiếng Anh *
                  </label>
                  <input
                    type="text"
                    value={newWord}
                    onChange={(e) => setNewWord(e.target.value)}
                    placeholder="Ví dụ: articulate"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Phiên âm IPA (tuỳ chọn)
                  </label>
                  <input
                    type="text"
                    value={newIpa}
                    onChange={(e) => setNewIpa(e.target.value)}
                    placeholder="/ɑːˈtɪk.jə.lət/"
                    className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Từ loại
                  </label>
                  <select
                    value={newPos}
                    onChange={(e) => setNewPos(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="noun">noun</option>
                    <option value="verb">verb</option>
                    <option value="adjective">adjective</option>
                    <option value="adverb">adverb</option>
                    <option value="phrase">phrase</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nghĩa tiếng Việt *
                  </label>
                  <input
                    type="text"
                    value={newMeaning}
                    onChange={(e) => setNewMeaning(e.target.value)}
                    placeholder="Ví dụ: diễn đạt rõ ràng, lưu loát"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Câu ví dụ tiếng Anh
                </label>
                <input
                  type="text"
                  value={newExampleEn}
                  onChange={(e) => setNewExampleEn(e.target.value)}
                  placeholder="She is able to articulate complex ideas clearly."
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Dịch nghĩa câu ví dụ
                </label>
                <input
                  type="text"
                  value={newExampleVi}
                  onChange={(e) => setNewExampleVi(e.target.value)}
                  placeholder="Cô ấy có thể diễn đạt các ý tưởng phức tạp một cách rõ ràng."
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              {formError && (
                <p className="text-xs font-medium text-rose-600">{formError}</p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
                >
                  Lưu thẻ từ vựng
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
