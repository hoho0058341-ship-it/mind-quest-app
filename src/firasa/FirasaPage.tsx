import { useState } from 'react';
import { ArrowRight, Check, RotateCcw, Share2 } from 'lucide-react';
import { createFirasaQuiz, FIRASA_DIMENSIONS } from './situations';
import { scoreFirasa } from './scoring';
import type { FirasaQuestion, FirasaResult } from '../personality/types';
import { saveFirasaResult } from '../services/personalityStorage';
import { shareText } from '../services/share';

interface FirasaPageProps {
  onBack: () => void;
  onResult: (result: FirasaResult) => void;
}

const DIMENSIONS = Object.keys(FIRASA_DIMENSIONS) as (keyof typeof FIRASA_DIMENSIONS)[];
const OPTION_LETTERS = ['أ', 'ب', 'ج', 'د'];
const FIRASA_BADGE_IDS: Record<string, string> = {
  'عين ثاقبة': 'firasa_sharp_eye',
  'حدس ذهبي': 'firasa_golden_intuition',
  'فراسة متقدمة': 'firasa_advanced',
};

export function FirasaPage({ onBack, onResult }: FirasaPageProps) {
  const [questions, setQuestions] = useState<FirasaQuestion[]>(() => createFirasaQuiz());
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [showExplanation, setShowExplanation] = useState(false);
  const [result, setResult] = useState<FirasaResult | null>(null);
  const [notice, setNotice] = useState('');
  const question = questions[index];
  const complete = (answerList: string[]) => {
    const nextResult = scoreFirasa(questions, answerList);
    try {
      saveFirasaResult(nextResult);
    } catch {
      setNotice('تعذر حفظ النتيجة على هذا الجهاز. تحقق من مساحة التخزين.');
    }
    setResult(nextResult);
    onResult(nextResult);
  };

  const selectAnswer = (answer: string) => {
    if (showExplanation || result) return;
    const nextAnswers = [...answers, answer];
    setAnswers(nextAnswers);
    setShowExplanation(true);
  };

  const nextQuestion = () => {
    if (index + 1 === questions.length) {
      complete(answers);
      return;
    }
    setIndex(index + 1);
    setShowExplanation(false);
  };

  const restart = () => {
    setIndex(0);
    setQuestions(createFirasaQuiz());
    setAnswers([]);
    setResult(null);
    setShowExplanation(false);
    setNotice('');
  };

  const handleShare = async () => {
    if (!result) return;
    try {
      const method = await shareText(
        `👁️ ميزان العقل — اختبار فراسة ترفيهي\nالنتيجة: ${result.score}/100 (${result.classification})\n${DIMENSIONS.map((dimension) => `${FIRASA_DIMENSIONS[dimension]}: ${result.dimensions[dimension]}%`).join('\n')}\n${result.advice}`,
      );
      setNotice(method === 'copied' ? 'نُسخت النتيجة للمشاركة.' : 'تم فتح المشاركة.');
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      setNotice(error instanceof Error ? error.message : 'تعذرت مشاركة النتيجة.');
    }
  };

  return (
    <main className="min-h-screen w-full px-4 sm:px-6 pt-6 pb-28">
      <div className="max-w-3xl mx-auto">
        <button type="button" onClick={onBack} className="mb-5 inline-flex items-center gap-2 text-sm text-[#CBD5E1] hover:text-white">
          <ArrowRight className="w-4 h-4" /> رجوع
        </button>
        <header className="mb-6">
          <p className="text-sm text-[#A78BFA]">ميزان العقل · فراسة</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">لاحظ، استنتج، وتحقق</h1>
          <p className="mt-2 text-sm leading-6 text-[#CBD5E1]">30 سؤالاً تدريبياً في قراءة المواقف والحدس والملاحظة والتعبيرات.</p>
        </header>
        <aside className="mb-5 rounded-xl border border-[#FBBF24]/30 bg-[#F59E0B]/10 p-4 text-xs leading-6 text-[#FDE68A]">
          اختبار ترفيهي/تدريبي لتنمية الملاحظة والحدس، وليس تقييماً علمياً أو حكماً على الأشخاص.
        </aside>

        {!result && (
          <section className="glass-panel rounded-2xl p-5 sm:p-7">
            <div className="flex items-center justify-between gap-3 text-xs text-[#CBD5E1]">
              <span>{FIRASA_DIMENSIONS[question.dimension]}</span><span>{index + 1} / {questions.length}</span>
            </div>
            <div className="mt-3 h-2 rounded-full bg-white/10" role="progressbar" aria-valuenow={index + 1} aria-valuemin={0} aria-valuemax={questions.length}>
              <div className="h-full rounded-full bg-gradient-to-l from-[#8B5CF6] to-[#3B82F6]" style={{ width: `${((index + 1) / questions.length) * 100}%` }} />
            </div>
            <h2 className="mt-7 font-display text-xl font-bold leading-8 text-white">{question.prompt}</h2>
            <div className="mt-5 grid gap-2">
              {question.options.map((option, optionIndex) => (
                <button key={option.id} type="button" disabled={showExplanation} onClick={() => selectAnswer(option.id)} className="min-h-12 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-right text-sm text-[#E2E8F0] hover:border-[#8B5CF6]/60 hover:bg-[#7C3AED]/15 disabled:cursor-default disabled:opacity-70">
                  <span className="ml-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-xs font-bold text-[#C4B5FD]">{OPTION_LETTERS[optionIndex]}</span>
                  {option.text}
                </button>
              ))}
            </div>
            {showExplanation && (
              <div className="mt-4 rounded-xl border border-[#34D399]/20 bg-[#34D399]/8 p-4">
                <div className="flex items-center gap-2 text-sm font-bold text-[#6EE7B7]"><Check className="w-4 h-4" /> تفسير موجز</div>
                <p className="mt-2 text-sm leading-6 text-[#CBD5E1]">{question.explanation}</p>
                <button type="button" onClick={nextQuestion} className="mt-4 min-h-11 rounded-xl bg-[#7C3AED] px-5 text-sm font-bold text-white">
                  {index + 1 === questions.length ? 'عرض النتيجة' : 'السؤال التالي'}
                </button>
              </div>
            )}
          </section>
        )}

        {result && (
          <section className="glass-panel rounded-2xl p-5 sm:p-7">
            <div className="flex items-center gap-2 text-[#34D399]"><Check className="w-5 h-5" /><span className="text-sm font-bold">اكتمل التدريب</span></div>
            <div className="mt-4 rounded-xl border border-[#8B5CF6]/30 bg-[#7C3AED]/12 p-5 text-center">
              <div className="font-display text-4xl font-bold text-white">{result.score}<span className="text-lg text-[#C4B5FD]">/100</span></div>
              <div className="mt-1 text-sm text-[#CBD5E1]">تصنيفك: {result.classification}</div>
            </div>
            <div className="mt-5 space-y-3">
              {DIMENSIONS.map((dimension) => (
                <div key={dimension}>
                  <div className="mb-1 flex justify-between text-xs text-[#CBD5E1]"><span>{FIRASA_DIMENSIONS[dimension]}</span><span>{result.dimensions[dimension]}%</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-l from-[#8B5CF6] to-[#34D399]" style={{ width: `${result.dimensions[dimension]}%` }} /></div>
                </div>
              ))}
            </div>
            <p className="mt-5 text-sm leading-6 text-[#CBD5E1]"><strong className="text-white">نصيحة:</strong> {result.advice}</p>
            {result.badges.length > 0 && <p className="mt-3 text-sm text-[#FDE68A]">الأوسمة المكتسبة: {result.badges.join(' · ')}</p>}
            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" onClick={handleShare} className="min-h-11 rounded-xl bg-[#7C3AED] px-4 text-sm font-bold text-white inline-flex items-center gap-2"><Share2 className="w-4 h-4" /> مشاركة</button>
              <button type="button" onClick={restart} className="min-h-11 rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-semibold text-white inline-flex items-center gap-2"><RotateCcw className="w-4 h-4" /> إعادة التدريب</button>
            </div>
          </section>
        )}
        {notice && <p role="status" className="mt-4 text-sm text-[#FDE68A]">{notice}</p>}
      </div>
    </main>
  );
}

export { FIRASA_BADGE_IDS };
