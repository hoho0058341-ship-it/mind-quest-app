import { useState } from 'react';
import { Award, BookOpen, CheckCircle2, Coins, Flame, Home, Trash2, Trophy, X } from 'lucide-react';
import { formatSecondsArabic } from '../game/engine';
import { BADGE_DEFS, DOMAIN_LABELS } from '../game/iqProfile';
import { computePlayerLevel, type SuiteStats } from '../game/suite';
import type { PersistedStats } from '../game/types';
import type { FirasaResult, PersonalityResult } from '../personality/types';

interface InsightsModalProps {
  iqStats: PersistedStats;
  suiteStats: SuiteStats;
  personalityResults: PersonalityResult[];
  firasaResults: FirasaResult[];
  asPage?: boolean;
  onClose: () => void;
  onOpenPersonality: () => void;
  onOpenFirasa: () => void;
  onClearAll: () => void;
  onClearMistake: (id: string) => void;
}

export function InsightsModal({
  iqStats,
  suiteStats,
  personalityResults,
  firasaResults,
  asPage = false,
  onClose,
  onOpenPersonality,
  onOpenFirasa,
  onClearAll,
  onClearMistake,
}: InsightsModalProps) {
  const [tab, setTab] = useState<'profile' | 'achievements' | 'mistakes' | 'history'>('profile');
  const [confirmClear, setConfirmClear] = useState(false);
  const level = computePlayerLevel(suiteStats.totalXP);
  const totalAnswers = iqStats.history.reduce((sum, item) => sum + item.totalQuestions, 0);
  const correctAnswers = iqStats.history.reduce((sum, item) => sum + item.correctCount, 0);
  const totalAnswerTime = iqStats.history.reduce((sum, item) => sum + item.totalTimeSeconds, 0);
  const overallAccuracy = totalAnswers ? Math.round((correctAnswers / totalAnswers) * 100) : 0;
  const averageAnswerTime = totalAnswers ? totalAnswerTime / totalAnswers : 0;
  const domainEntries = Object.entries(suiteStats.domainScores) as [
    keyof typeof suiteStats.domainScores,
    number,
  ][];

  const panel = (
    <div
      className={`w-full max-w-3xl mx-auto glass-panel rounded-2xl p-5 sm:p-8 animate-panel-enter ${
        asPage ? '' : 'max-h-[88vh] overflow-y-auto'
      }`}
    >
      <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <h2 id="insights-title" className="font-display text-2xl font-bold text-white">
            الإحصائيات والأوسمة
          </h2>
          <p className="mt-1 text-sm text-[#CBD5E1] tabular-nums">
            المستوى {level.level} · {level.title} · {level.currentLevelXP} من {level.nextLevelXP} خبرة
          </p>
        </div>
        {asPage ? (
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-3.5 rounded-xl border border-white/12 bg-white/6 hover:bg-white/12 text-xs sm:text-sm font-semibold text-[#E2E8F0] inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Home className="w-4 h-4 text-[#A78BFA]" />
            <span>رجوع للرئيسية</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="w-10 h-10 rounded-xl border border-white/10 bg-white/8 text-[#CBD5E1] hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Summary KPI Grid */}
      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="glass-subtle rounded-xl p-3 text-center">
          <Trophy className="w-4 h-4 text-[#A78BFA] mx-auto" />
          <div className="mt-1 font-display text-xl font-bold text-white tabular-nums">
            {iqStats.bestIQ > 0 ? iqStats.bestIQ : '—'}
          </div>
          <div className="text-[11px] text-[#94A3B8]">أعلى مؤشر ذكاء</div>
        </div>
        <div className="glass-subtle rounded-xl p-3 text-center">
          <Coins className="w-4 h-4 text-[#FBBF24] mx-auto" />
          <div className="mt-1 font-display text-xl font-bold text-[#FDE68A] tabular-nums">
            {suiteStats.coins}
          </div>
          <div className="text-[11px] text-[#94A3B8]">العملات</div>
        </div>
        <div className="glass-subtle rounded-xl p-3 text-center">
          <Flame className="w-4 h-4 text-[#FB923C] mx-auto" />
          <div className="mt-1 font-display text-xl font-bold text-white tabular-nums">
            {suiteStats.dailyStreak}
          </div>
          <div className="text-[11px] text-[#94A3B8]">سلسلة الأيام</div>
        </div>
        <div className="glass-subtle rounded-xl p-3 text-center">
          <Award className="w-4 h-4 text-[#34D399] mx-auto" />
          <div className="mt-1 font-display text-xl font-bold text-white tabular-nums">
            {suiteStats.totalSolved}
          </div>
          <div className="text-[11px] text-[#94A3B8]">أسئلة محلولة</div>
        </div>
      </div>

      {/* XP Progress Bar */}
      <div className="mt-4">
        <div className="flex items-center justify-between text-xs text-[#CBD5E1] mb-1.5 tabular-nums">
          <span>تقدّم المستوى الحالي</span>
          <span>{level.progressPercent}%</span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-l from-[#8B5CF6] to-[#3B82F6] transition-all duration-300"
            style={{ width: `${level.progressPercent}%` }}
          />
        </div>
      </div>

      <section className="mt-5 space-y-3" aria-label="ملخص الأداء">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="glass-subtle rounded-xl p-3 text-center">
            <div className="font-display text-xl font-bold text-[#6EE7B7] tabular-nums">{overallAccuracy}%</div>
            <div className="text-[11px] text-[#94A3B8]">الدقة الإجمالية</div>
          </div>
          <div className="glass-subtle rounded-xl p-3 text-center">
            <div className="font-display text-xl font-bold text-[#93C5FD] tabular-nums">
              {averageAnswerTime ? `${averageAnswerTime.toFixed(1)} ث` : '—'}
            </div>
            <div className="text-[11px] text-[#94A3B8]">متوسط زمن الإجابة</div>
          </div>
          <div className="glass-subtle rounded-xl p-3 text-center">
            <div className="font-display text-xl font-bold text-[#FDE68A] tabular-nums">
              {suiteStats.bestStreakOverall}
            </div>
            <div className="text-[11px] text-[#94A3B8]">أفضل سلسلة إجابات</div>
          </div>
        </div>
        <div className="glass-subtle rounded-xl p-4 space-y-3">
          <div className="text-sm font-bold text-white">نقاط القوة حسب المجال</div>
          {domainEntries.map(([domain, score]) => (
            <div key={domain}>
              <div className="mb-1 flex justify-between text-xs text-[#CBD5E1]">
                <span>{DOMAIN_LABELS[domain]}</span>
                <span className="tabular-nums">{score}%</span>
              </div>
              <div
                className="h-2 overflow-hidden rounded-full bg-white/10"
                role="progressbar"
                aria-label={DOMAIN_LABELS[domain]}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={score}
              >
                <div
                  className="h-full rounded-full bg-gradient-to-l from-[#8B5CF6] to-[#34D399] transition-all"
                  style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Tabs */}
      <div className="mt-5 flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white/5 border border-white/10">
        {(
          [
            { id: 'profile', label: 'ملفك الشخصي' },
            { id: 'achievements', label: `الأوسمة (${suiteStats.unlockedAchievements.length} من ${BADGE_DEFS.length})` },
            { id: 'mistakes', label: `بنك الأخطاء (${suiteStats.mistakes.length})` },
            { id: 'history', label: `السجل (${iqStats.history.length})` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`min-h-[40px] px-4 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              tab === t.id
                ? 'bg-gradient-to-l from-[#7C3AED] to-[#2563EB] text-white'
                : 'text-[#CBD5E1] hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <section className="mt-5 space-y-4" aria-label="ملفك الشخصي">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={onOpenPersonality} className="min-h-10 rounded-xl bg-[#7C3AED] px-4 text-xs font-bold text-white">اختبارات الشخصية</button>
            <button type="button" onClick={onOpenFirasa} className="min-h-10 rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-semibold text-white">اختبار فراسة</button>
          </div>
          <div className="glass-subtle rounded-xl p-4">
            <h3 className="font-display font-bold text-white">آخر نتائج الشخصية</h3>
            {personalityResults.length === 0 ? (
              <p className="mt-2 text-sm text-[#94A3B8]">لم تكمل اختبارات شخصية بعد.</p>
            ) : (
              <div className="mt-2 divide-y divide-white/10">
                {personalityResults.slice(0, 5).map((result) => (
                  <div key={result.id} className="flex items-center justify-between gap-3 py-3">
                    <div><div className="text-sm font-semibold text-white">{result.title}</div><div className="text-xs text-[#94A3B8]">{new Date(result.completedAt).toLocaleDateString('ar')}</div></div>
                    <div className="text-sm font-bold text-[#C4B5FD]">{result.result}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="glass-subtle rounded-xl p-4">
            <h3 className="font-display font-bold text-white">آخر نتائج الفراسة</h3>
            {firasaResults.length === 0 ? (
              <p className="mt-2 text-sm text-[#94A3B8]">لم تكمل اختبار الفراسة بعد.</p>
            ) : (
              <div className="mt-2 divide-y divide-white/10">
                {firasaResults.slice(0, 5).map((result) => (
                  <div key={result.id} className="flex items-center justify-between gap-3 py-3">
                    <div><div className="text-sm font-semibold text-white">{result.classification}</div><div className="text-xs text-[#94A3B8]">{new Date(result.completedAt).toLocaleDateString('ar')}</div></div>
                    <div className="text-sm font-bold text-[#6EE7B7]">{result.score}/100</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {tab === 'achievements' && (
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {BADGE_DEFS.map((ach) => {
            const unlocked = suiteStats.unlockedAchievements.includes(ach.id);
            return (
              <div
                key={ach.id}
                className={`rounded-xl border p-4 flex items-start gap-3 ${
                  unlocked
                    ? 'bg-[#7C3AED]/18 border-[#8B5CF6]/45'
                    : 'bg-[#0F172A]/75 border-white/10'
                }`}
              >
                {unlocked ? (
                  <CheckCircle2 className="w-5 h-5 text-[#A78BFA] shrink-0 mt-0.5" />
                ) : (
                  <Award className="w-5 h-5 text-[#64748B] shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <div className={`font-display font-bold text-sm ${unlocked ? 'text-white' : 'text-[#CBD5E1]'}`}>
                    {ach.title}
                  </div>
                  <p className={`mt-0.5 text-xs leading-relaxed ${unlocked ? 'text-[#E2E8F0]' : 'text-[#94A3B8]'}`}>
                    {ach.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'mistakes' && (
        <div className="mt-5">
          {suiteStats.mistakes.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#94A3B8]">
              لا توجد أخطاء محفوظة حالياً. أي سؤال تخطئه سيُحفظ هنا لمراجعته بسهولة.
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {suiteStats.mistakes.map((m) => (
                <div key={m.id} className="py-4 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs text-[#A78BFA] font-medium">
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>الإجابة الصحيحة: {m.correctAnswer}</span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-white">{m.prompt}</p>
                    <p className="mt-1 text-xs text-[#CBD5E1] leading-relaxed">{m.explanation}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onClearMistake(m.id)}
                    className="text-xs font-semibold text-[#34D399] hover:underline shrink-0 cursor-pointer"
                  >
                    أتقنته ✓
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'history' && (
        <div className="mt-5">
          {iqStats.history.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#94A3B8]">
              لم تُكمل أي اختبار ذكاء بعد.
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {iqStats.history.map((item) => (
                <div key={item.id} className="py-3.5 flex items-center justify-between gap-4 text-sm">
                  <div>
                    <div className="font-semibold text-white">
                      {item.modeLabel} · {item.tierLabel}
                    </div>
                    <div className="text-xs text-[#94A3B8] tabular-nums">
                      {item.correctCount} من {item.totalQuestions} صحيح · {formatSecondsArabic(item.totalTimeSeconds)}
                    </div>
                  </div>
                  <div className="text-left tabular-nums">
                    <div className="font-display text-lg font-bold text-[#A78BFA]">{item.estimatedIQ}</div>
                    <div className="text-xs text-[#94A3B8]">{item.totalScore} نقطة</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between gap-3">
        {!confirmClear ? (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="text-xs font-medium text-[#FCA5A5] hover:underline inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>تصفير التقدم</span>
          </button>
        ) : (
          <div className="flex items-center gap-3 text-xs">
            <span className="text-[#CBD5E1]">تأكيد المسح النهائي؟</span>
            <button
              type="button"
              onClick={() => {
                onClearAll();
                setConfirmClear(false);
              }}
              className="font-semibold text-[#F87171] hover:underline cursor-pointer"
            >
              نعم، امسح
            </button>
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="text-[#94A3B8] cursor-pointer"
            >
              إلغاء
            </button>
          </div>
        )}

        {!asPage && (
          <button
            type="button"
            onClick={onClose}
            className="mr-auto min-h-[42px] px-6 rounded-xl bg-white/10 hover:bg-white/16 text-white text-sm font-semibold cursor-pointer"
          >
            إغلاق
          </button>
        )}
      </div>
    </div>
  );

  if (asPage) {
    return (
      <main className="min-h-screen w-full px-4 sm:px-6 pt-5 pb-28">
        {panel}
      </main>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="insights-title"
    >
      {panel}
    </div>
  );
}
