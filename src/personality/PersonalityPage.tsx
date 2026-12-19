import { useState } from 'react';
import { ArrowRight, Check, RotateCcw, Share2 } from 'lucide-react';
import { PERSONALITY_TESTS } from './tests';
import { scorePersonalityTest } from './scoring';
import type { PersonalityResult, PersonalityTest } from './types';
import { savePersonalityResult } from '../services/personalityStorage';
import { shareText } from '../services/share';

interface PersonalityPageProps {
  onBack: () => void;
  onResult: (result: PersonalityResult) => void;
}

export function PersonalityPage({ onBack, onResult }: PersonalityPageProps) {
  const [test, setTest] = useState<PersonalityTest | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [result, setResult] = useState<PersonalityResult | null>(null);
  const [notice, setNotice] = useState('');
  const question = test?.questions[index];

  const start = (selected: PersonalityTest) => {
    setTest(selected);
    setIndex(0);
    setAnswers([]);
    setResult(null);
    setNotice('');
  };

  const backToTests = () => {
    setTest(null);
    setResult(null);
    setIndex(0);
    setAnswers([]);
    setNotice('');
  };

  const answer = (value: string) => {
    if (!test || !question) return;
    const nextAnswers = [...answers];
    nextAnswers[index] = value;
    setAnswers(nextAnswers);
    if (index + 1 < test.questions.length) {
      setIndex(index + 1);
      return;
    }

    const nextResult = scorePersonalityTest(test.id, nextAnswers);
    try {
      savePersonalityResult(nextResult);
    } catch {
      setNotice('تعذر حفظ النتيجة على هذا الجهاز. تحقق من مساحة التخزين ثم أعد المحاولة.');
    }
    setResult(nextResult);
    onResult(nextResult);
  };

  const handleShare = async () => {
    if (!result) return;
    try {
      const method = await shareText(
        `🧠 ميزان العقل — ${result.title}\nنتيجتي: ${result.result}\n${result.description}\nجرّب اختبار اكتشف شخصيتك.`,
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
        <button type="button" onClick={test ? backToTests : onBack} className="mb-5 inline-flex items-center gap-2 text-sm text-[#CBD5E1] hover:text-white">
          <ArrowRight className="w-4 h-4" /> {test ? 'كل الاختبارات' : 'رجوع'}
        </button>
        <header className="mb-6">
          <p className="text-sm text-[#A78BFA]">ميزان العقل · اكتشف شخصيتك</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">ملفك الشخصي</h1>
          <p className="mt-2 text-sm text-[#CBD5E1]">تأملات ترفيهية تساعدك على فهم تفضيلاتك، وليست تشخيصاً أو تقييماً علمياً.</p>
        </header>

        {!test && (
          <div className="grid gap-3 sm:grid-cols-2">
            {PERSONALITY_TESTS.map((item) => (
              <button key={item.id} type="button" onClick={() => start(item)} className="glass-panel rounded-2xl p-5 text-right hover:border-[#8B5CF6]/50 transition-all">
                <span className="text-3xl">{item.icon}</span>
                <h2 className="mt-3 font-display text-lg font-bold text-white">{item.title}</h2>
                <p className="mt-1 text-sm text-[#CBD5E1]">{item.description}</p>
                <span className="mt-4 inline-block text-xs text-[#A78BFA]">{item.questions.length} سؤالاً · ابدأ الاختبار</span>
              </button>
            ))}
          </div>
        )}

        {test && question && !result && (
          <section className="glass-panel rounded-2xl p-5 sm:p-7">
            <div className="flex items-center justify-between text-xs text-[#CBD5E1]">
              <span>{test.title}</span><span>{index + 1} / {test.questions.length}</span>
            </div>
            <div className="mt-3 h-2 rounded-full bg-white/10" role="progressbar" aria-valuenow={index + 1} aria-valuemin={0} aria-valuemax={test.questions.length}>
              <div className="h-full rounded-full bg-gradient-to-l from-[#8B5CF6] to-[#3B82F6]" style={{ width: `${((index + 1) / test.questions.length) * 100}%` }} />
            </div>
            <h2 className="mt-7 font-display text-xl font-bold text-white">{question.prompt}</h2>
            <div className="mt-5 grid gap-2">
              {question.options.map((option) => (
                <button key={option.value} type="button" onClick={() => answer(option.value)} aria-pressed={answers[index] === option.value} className={`min-h-12 rounded-xl border px-4 py-3 text-right text-sm text-[#E2E8F0] hover:border-[#8B5CF6]/60 hover:bg-[#7C3AED]/15 ${answers[index] === option.value ? 'border-[#8B5CF6] bg-[#7C3AED]/20' : 'border-white/10 bg-white/5'}`}>
                  {option.label}
                </button>
              ))}
            </div>
            {index > 0 && (
              <button type="button" onClick={() => setIndex(index - 1)} className="mt-4 text-xs text-[#94A3B8] hover:text-white">السؤال السابق</button>
            )}
          </section>
        )}

        {result && (
          <section className="glass-panel rounded-2xl p-5 sm:p-7">
            <div className="flex items-center gap-2 text-[#34D399]"><Check className="w-5 h-5" /><span className="text-sm font-bold">اكتمل الاختبار</span></div>
            <h2 className="mt-3 font-display text-2xl font-bold text-white">{result.title}</h2>
            <div className="mt-5 rounded-xl border border-[#8B5CF6]/30 bg-[#7C3AED]/12 p-5 text-center">
              <div className="text-xs text-[#C4B5FD]">نتيجتك</div>
              <div className="mt-1 font-display text-3xl font-bold text-white">{result.result}</div>
              {result.secondary && <div className="mt-2 text-sm text-[#CBD5E1]">{result.secondary}</div>}
            </div>
            <p className="mt-4 text-sm leading-7 text-[#E2E8F0]">{result.description}</p>
            <h3 className="mt-5 font-display font-bold text-white">نقاط قوة يمكنك البناء عليها</h3>
            <ul className="mt-2 space-y-2 text-sm text-[#CBD5E1]">{result.strengths.map((strength) => <li key={strength}>• {strength}</li>)}</ul>
            <div className="mt-4 rounded-xl bg-white/5 p-4 text-sm leading-6 text-[#CBD5E1]"><strong className="text-white">نصيحة:</strong> {result.advice}</div>
            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" onClick={handleShare} className="min-h-11 rounded-xl bg-[#7C3AED] px-4 text-sm font-bold text-white inline-flex items-center gap-2"><Share2 className="w-4 h-4" /> مشاركة</button>
              <button type="button" onClick={() => start(test!)} className="min-h-11 rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-semibold text-white inline-flex items-center gap-2"><RotateCcw className="w-4 h-4" /> إعادة الاختبار</button>
              <button type="button" onClick={backToTests} className="min-h-11 rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-semibold text-white">اختبار آخر</button>
            </div>
          </section>
        )}
        {notice && <p role="status" className="mt-4 text-sm text-[#FDE68A]">{notice}</p>}
      </div>
    </main>
  );
}
