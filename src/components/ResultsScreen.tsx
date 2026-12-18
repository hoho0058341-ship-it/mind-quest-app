import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Home, RotateCcw, X } from 'lucide-react';
import { formatSecondsArabic } from '../game/engine';
import type { IQProfileReportData } from '../game/iqProfile';
import { CATEGORY_LABELS } from '../game/questions';
import type { GameRunSummary, IQQuestion, PersistedStats } from '../game/types';
import { IQProfileReport } from './IQProfileReport';

interface ResultsScreenProps {
  summary: GameRunSummary;
  profileReport: IQProfileReportData;
  questions: IQQuestion[];
  stats: PersistedStats;
  dailyStreak: number;
  unlockedBadges: string[];
  onRestart: () => void;
  onHome: () => void;
}

export function ResultsScreen({
  summary,
  profileReport,
  questions,
  stats,
  dailyStreak,
  unlockedBadges,
  onRestart,
  onHome,
}: ResultsScreenProps) {
  const [showReview, setShowReview] = useState(false);
  const questionMap = new Map(questions.map((q) => [q.id, q]));
  const isNewBestIQ = summary.estimatedIQ >= stats.bestIQ && stats.gamesPlayed > 1;

  return (
    <main className="min-h-screen w-full py-8 sm:py-12 px-4 sm:px-6">
      <div className="w-full max-w-4xl mx-auto space-y-6 animate-panel-enter">
        {/* Top headline bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs sm:text-sm text-[#94A3B8] tabular-nums">
              نمط {summary.modeLabel} · {summary.totalQuestions} سؤالاً · {formatSecondsArabic(summary.totalTimeSeconds)}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              تقرير القدرات الذهنية
              {isNewBestIQ && (
                <span className="text-sm font-semibold text-[#FBBF24] mr-2.5">· رقم قياسي جديد</span>
              )}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              data-start="true"
              onClick={onRestart}
              className="min-h-[48px] px-6 py-2.5 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] hover:opacity-95 text-white font-semibold transition-opacity inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>إعادة الاختبار</span>
            </button>
            <button
              type="button"
              onClick={onHome}
              className="min-h-[48px] px-5 py-2.5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-white font-semibold transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Home className="w-4 h-4" />
              <span>الرئيسية</span>
            </button>
          </div>
        </div>

        {/* Full Smart IQ Profile Report (Radar Chart + Progress Bars + Badges + Share) */}
        <IQProfileReport
          report={profileReport}
          streak={dailyStreak}
          unlockedBadges={unlockedBadges}
        />

        {/* Per-category accuracy summary */}
        <section className="glass-panel rounded-2xl p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <h2 className="font-display text-xl font-bold text-white">الأداء حسب نوع السؤال</h2>
            <span className="text-xs text-[#94A3B8] tabular-nums">
              أطول سلسلة صحيحة: <strong className="text-[#FBBF24]">{summary.bestStreak}</strong>
            </span>
          </div>
          <div className="space-y-4">
            {summary.categories.map((cat) => (
              <div key={cat.category}>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="font-semibold text-[#E2E8F0]">{cat.label}</span>
                  <span className="text-[#94A3B8] tabular-nums">
                    {cat.correct} من {cat.total} · {cat.accuracy}%
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      cat.accuracy >= 75
                        ? 'bg-gradient-to-l from-[#10B981] to-[#34D399]'
                        : cat.accuracy >= 45
                          ? 'bg-gradient-to-l from-[#7C3AED] to-[#3B82F6]'
                          : 'bg-gradient-to-l from-[#F59E0B] to-[#F97316]'
                    }`}
                    style={{ width: `${cat.accuracy}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-6 pt-4 border-t border-white/10 text-xs text-[#94A3B8]">
            ملاحظة: الرقم المعروض هو مؤشر قدرات تدريبي وتفاعلي يعتمد على الدقة وزمن الحل ومستوى الصعوبة، وليس بديلاً عن التقييم النفسي السريري.
          </p>
        </section>

        {/* Expandable Answer Review */}
        <section className="glass-panel rounded-2xl overflow-hidden">
          <button
            type="button"
            onClick={() => setShowReview((prev) => !prev)}
            aria-expanded={showReview}
            className="w-full px-6 sm:px-8 py-5 flex items-center justify-between text-right hover:bg-white/5 transition-colors cursor-pointer"
          >
            <div>
              <h2 className="font-display text-xl font-bold text-white">مراجعة الإجابات والتفسيرات</h2>
              <p className="mt-0.5 text-xs text-[#94A3B8]">
                اطلع على القاعدة المنطقية لكل سؤال في هذه المحاولة
              </p>
            </div>
            {showReview ? (
              <ChevronUp className="w-5 h-5 text-[#CBD5E1] shrink-0" />
            ) : (
              <ChevronDown className="w-5 h-5 text-[#CBD5E1] shrink-0" />
            )}
          </button>

          {showReview && (
            <div className="border-t border-white/10 divide-y divide-white/10">
              {summary.records.map((rec, idx) => {
                const q = questionMap.get(rec.questionId);
                if (!q) return null;
                const userAnswerText =
                  rec.selectedIndex === null ? 'انتهى الوقت' : q.options[rec.selectedIndex];
                const rightAnswerText = q.options[rec.correctIndex];

                return (
                  <div key={rec.questionId} className="px-6 sm:px-8 py-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="text-xs text-[#94A3B8] tabular-nums">
                          السؤال {idx + 1} · {CATEGORY_LABELS[q.category]} · {formatSecondsArabic(rec.timeSpent)}
                        </div>
                        <p className="mt-1 text-sm sm:text-base font-semibold text-white">
                          {q.prompt}
                        </p>
                      </div>
                      <div
                        className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 whitespace-nowrap ${
                          rec.isCorrect ? 'text-[#34D399]' : 'text-[#F87171]'
                        }`}
                      >
                        {rec.isCorrect ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
                        <span>{rec.isCorrect ? 'صحيح' : 'خطأ'}</span>
                      </div>
                    </div>

                    <div className="mt-2.5 flex flex-wrap gap-x-6 gap-y-1 text-xs sm:text-sm text-[#CBD5E1]">
                      <span>
                        إجابتك: <strong className="text-white">{userAnswerText}</strong>
                      </span>
                      {!rec.isCorrect && (
                        <span>
                          الإجابة الصحيحة: <strong className="text-[#34D399]">{rightAnswerText}</strong>
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">
                      {q.explanation}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
