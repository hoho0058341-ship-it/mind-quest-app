import { getPersonalityTest } from './tests';
import type { PersonalityResult, PersonalityTestId } from './types';

const LANGUAGE_LABELS: Record<string, string> = {
  words: 'كلمات التشجيع',
  time: 'الوقت النوعي',
  gifts: 'الهدايا ذات المعنى',
  acts: 'أعمال المساندة',
  touch: 'التواصل الجسدي المناسب',
};

const THINKING_LABELS: Record<string, string> = {
  analytical: 'تحليلي',
  creative: 'إبداعي',
  practical: 'عملي',
  social: 'اجتماعي',
};

const MBTI_DESCRIPTIONS: Record<string, string> = {
  ISTJ: 'منظم وواقعي، يقدّر الوضوح والوفاء بالمسؤوليات.',
  ISFJ: 'مراعٍ وعملي، يلاحظ احتياجات من حوله ويقدّر الاستقرار.',
  INFJ: 'متأمل ومتعاطف، يبحث عن المعنى ويهتم بأثر أفكاره.',
  INTJ: 'استراتيجي ومستقل، يستمتع بتطوير الخطط والرؤى طويلة المدى.',
  ISTP: 'هادئ ومرن، يميل إلى فهم الأشياء بالتجربة وحل المشكلات.',
  ISFP: 'متزن وحساس للجمال، يفضّل التعبير الهادئ والاختيار الشخصي.',
  INFP: 'خيالي وقيمي، يبحث عن الأصالة والمعنى في ما يقوم به.',
  INTP: 'فضولي وتحليلي، يستمتع باستكشاف الأفكار والاحتمالات.',
  ESTP: 'مبادر وواقعي، يلتقط الفرص ويتعلم من التجربة المباشرة.',
  ESFP: 'اجتماعي وعفوي، يقدّر التجارب المشتركة والحضور في اللحظة.',
  ENFP: 'حيوي ومبدع، يستلهم من الناس والأفكار والفرص الجديدة.',
  ENTP: 'فضولي وسريع الربط، يحب اختبار الأفكار وطرح احتمالات جديدة.',
  ESTJ: 'عملي وحاسم، يفضّل التنظيم وتحويل الأهداف إلى خطوات واضحة.',
  ESFJ: 'متعاون واجتماعي، يهتم بالانسجام والمشاركة ودعم الآخرين.',
  ENFJ: 'ملهم ومتعاطف، يلاحظ إمكانات الآخرين ويشجع نموهم.',
  ENTJ: 'مبادر ومنظم، يركز على الصورة الكبرى وتحقيق الأهداف.',
};

function makeResult(
  testId: PersonalityTestId,
  score: number,
  result: string,
  description: string,
  strengths: string[],
  advice: string,
  secondary?: string,
): PersonalityResult {
  const test = getPersonalityTest(testId);
  return {
    id: `${testId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    testId,
    title: test.title,
    completedAt: new Date().toISOString(),
    score,
    result,
    description,
    strengths,
    advice,
    ...(secondary ? { secondary } : {}),
  };
}

export function scorePersonalityTest(
  testId: PersonalityTestId,
  answers: readonly string[],
): PersonalityResult {
  const test = getPersonalityTest(testId);
  if (answers.length !== test.questions.length) {
    throw new Error(`${test.title} requires ${test.questions.length} answers.`);
  }
  if (answers.some((answer, index) => !test.questions[index].options.some((option) => option.value === answer))) {
    throw new Error(`${test.title} received an invalid answer.`);
  }

  if (testId === 'mbti') {
    const axes = ['EI', 'SN', 'TF', 'JP'];
    const letters = axes.map((axis) => {
      const selectedLeft = test.questions.reduce(
        (sum, question, index) =>
          sum + (question.axis === axis && answers[index] === 'left' ? 1 : 0),
        0,
      );
      const selectedRight = test.questions.filter((question) => question.axis === axis).length - selectedLeft;
      return selectedLeft >= selectedRight ? axis[0] : axis[1];
    });
    const type = letters.join('');
    return makeResult(
      testId,
      Math.round((answers.filter((answer) => answer === 'left' || answer === 'right').length / answers.length) * 100),
      type,
      MBTI_DESCRIPTIONS[type],
      ['التعرف على تفضيلاتك في التواصل واتخاذ القرار', 'فهم طرقك الطبيعية في تنظيم الأفكار'],
      'استخدم النتيجة كمدخل للتأمل، لا كتصنيف ثابت أو حكم على قدراتك.',
    );
  }

  if (testId === 'love-languages') {
    const counts = new Map<string, number>();
    answers.forEach((answer) => counts.set(answer, (counts.get(answer) ?? 0) + 1));
    const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    const primary = ranked[0]?.[0] ?? 'words';
    const secondary = ranked[1]?.[0] ?? primary;
    return makeResult(
      testId,
      Math.round((Math.max(0, ranked[0]?.[1] ?? 0) / answers.length) * 100),
      LANGUAGE_LABELS[primary] ?? LANGUAGE_LABELS.words,
      `تميل إلى ملاحظة ${LANGUAGE_LABELS[primary] ?? LANGUAGE_LABELS.words}، وتأتي بعدها ${LANGUAGE_LABELS[secondary] ?? LANGUAGE_LABELS.words}.`,
      ['تحديد ما يجعلك تشعر بالتقدير', 'التعبير عن احتياجاتك بوضوح'],
      'تختلف طرق التعبير بين الأشخاص؛ تحدثوا عنها باحترام ولا تفترضوا طريقة واحدة للجميع.',
      `اللغة الثانوية: ${LANGUAGE_LABELS[secondary] ?? LANGUAGE_LABELS.words}`,
    );
  }

  if (testId === 'thinking-style') {
    const counts = new Map<string, number>();
    answers.forEach((answer) => counts.set(answer, (counts.get(answer) ?? 0) + 1));
    const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    const primary = ranked[0]?.[0] ?? 'analytical';
    return makeResult(
      testId,
      Math.round(((ranked[0]?.[1] ?? 0) / answers.length) * 100),
      THINKING_LABELS[primary] ?? THINKING_LABELS.analytical,
      `تفضيلك الأبرز في هذه الإجابات هو التفكير ${THINKING_LABELS[primary] ?? THINKING_LABELS.analytical}.`,
      ['اختيار طريقة تناسب طبيعة المهمة', 'الاستفادة من أساليب تفكير متعددة'],
      'جرّب عمداً أسلوباً مختلفاً عند الحاجة؛ قد تتطلب المهمة تحليلاً أو ابتكاراً أو تعاوناً.',
      ranked[1] ? `النمط التالي: ${THINKING_LABELS[ranked[1][0]] ?? ranked[1][0]}` : undefined,
    );
  }

  const mean = answers.reduce((sum, answer) => sum + Number(answer), 0) / answers.length;
  const calmness = Math.min(100, Math.max(1, Math.round(1 + ((mean - 1) / 4) * 99)));
  const interpretation =
    calmness >= 75
      ? 'تشير إجاباتك إلى ميل جيد للهدوء واستعادة التوازن.'
      : calmness >= 45
        ? 'لديك استجابات متوازنة، وقد يختلف هدوؤك بحسب الموقف.'
        : 'قد يفيدك التوقف القصير وملاحظة إشارات التوتر قبل الرد.';
  return makeResult(
    testId,
    calmness,
    `${calmness} من 100`,
    interpretation,
    ['التعرف على استجابتك للضغط', 'القدرة على ملاحظة ما تحتاجه'],
    'خذ استراحة قصيرة وتنفس ببطء عند التوتر، واطلب الدعم عند الحاجة. هذا تأمل ذاتي وليس تقييماً نفسياً.',
  );
}
