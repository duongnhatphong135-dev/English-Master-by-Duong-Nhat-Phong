import { useEffect, useMemo, useState } from 'react';
import { AnalyticsView } from './components/AnalyticsView';
import { FlashcardStudio } from './components/FlashcardStudio';
import { GrammarPractice } from './components/GrammarPractice';
import { Navbar } from './components/Navbar';
import { OverviewSection } from './components/OverviewSection';
import { INITIAL_VOCAB_CARDS } from './data/vocabulary';
import { AppTab, QuizAttempt, UserProgress, VocabCard } from './types/learning';
import {
  addCustomVocabCard,
  createInitialProgress,
  loadProgress,
  recordCardStudyActivity,
  recordQuizAttempt,
  saveProgress,
} from './utils/storage';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('overview');
  const [selectedDeckId, setSelectedDeckId] = useState<string>('daily');
  const [selectedTopicId, setSelectedTopicId] = useState<string>('tenses');
  const [examTriggerKey, setExamTriggerKey] = useState<number>(0);
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const allCards = useMemo(
    () => [...progress.customCards, ...INITIAL_VOCAB_CARDS],
    [progress.customCards]
  );

  const handleMarkCard = (cardId: string, status: 'mastered' | 'review') => {
    setProgress((prev) => recordCardStudyActivity(prev, cardId, status));
  };

  const handleAddCustomCard = (card: VocabCard) => {
    setProgress((prev) => addCustomVocabCard(prev, card));
  };

  const handleCompleteQuiz = (attempt: QuizAttempt) => {
    setProgress((prev) => recordQuizAttempt(prev, attempt));
  };

  const handleOpenDeck = (deckId: string) => {
    setSelectedDeckId(deckId);
    setActiveTab('flashcards');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenGrammarTopic = (topicId: string) => {
    setSelectedTopicId(topicId);
    setActiveTab('grammar');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartQuickExam = () => {
    setSelectedTopicId('mixed');
    setExamTriggerKey((k) => k + 1);
    setActiveTab('grammar');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetProgress = () => {
    const fresh = createInitialProgress();
    setProgress(fresh);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onStartQuickExam={handleStartQuickExam}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {activeTab === 'overview' && (
          <OverviewSection
            allCards={allCards}
            progress={progress}
            onNavigate={setActiveTab}
            onOpenDeck={handleOpenDeck}
            onOpenGrammarTopic={handleOpenGrammarTopic}
          />
        )}

        {activeTab === 'flashcards' && (
          <FlashcardStudio
            allCards={allCards}
            progress={progress}
            selectedDeckId={selectedDeckId}
            onSelectDeck={setSelectedDeckId}
            onMarkCard={handleMarkCard}
            onAddCustomCard={handleAddCustomCard}
          />
        )}

        {activeTab === 'grammar' && (
          <GrammarPractice
            selectedTopicId={selectedTopicId}
            onSelectTopic={setSelectedTopicId}
            progress={progress}
            onCompleteQuiz={handleCompleteQuiz}
            initialMode={selectedTopicId === 'mixed' ? 'exam' : 'practice'}
            examTriggerKey={examTriggerKey}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsView
            allCards={allCards}
            progress={progress}
            onOpenGrammarTopic={handleOpenGrammarTopic}
            onOpenDeck={handleOpenDeck}
            onResetProgress={handleResetProgress}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>English Master · Trợ lý học tiếng Anh cá nhân</span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setActiveTab('flashcards')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Flashcard
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('grammar')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Ngữ pháp
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('analytics')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Thống kê
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
