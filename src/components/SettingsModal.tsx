import { useEffect, useRef, useState } from 'react';
import {
  Download,
  Home,
  Loader2,
  Settings,
  Square,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  SAUDI_VOICES,
  listAvailableVoices,
  speakArabic,
  stopSpeaking,
  subscribeVoiceStatus,
  type AvailableVoice,
  type VoiceSettings,
  type VoiceStatus,
} from '../game/voice';
import type { SuiteStats } from '../game/suite';
import type { PersistedStats } from '../game/types';

interface SettingsModalProps {
  muted: boolean;
  coachEnabled: boolean;
  voiceSettings: VoiceSettings;
  iqStats: PersistedStats;
  suiteStats: SuiteStats;
  customQuestionsCount: number;
  usedQuestionsCount: number;
  userName: string;
  onSaveUserName: (name: string) => boolean;
  asPage?: boolean;
  onToggleMute: () => void;
  onToggleCoach: () => void;
  onChangeVoiceSettings: (next: VoiceSettings) => void;
  onChangeUserName: (name: string) => void;
  onExportBackup: () => void;
  onImportBackup: (rawJson: string) => { ok: boolean; message: string };
  onResetProgress: () => void;
  onClose: () => void;
}

export function SettingsModal({
  muted,
  coachEnabled,
  voiceSettings,
  iqStats,
  suiteStats,
  customQuestionsCount,
  usedQuestionsCount,
  userName,
  onSaveUserName,
  asPage = false,
  onToggleMute,
  onToggleCoach,
  onChangeVoiceSettings,
  onChangeUserName,
  onExportBackup,
  onImportBackup,
  onResetProgress,
  onClose,
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [voices, setVoices] = useState<AvailableVoice[]>([]);
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>({
    state: 'idle',
    activeText: '',
    error: null,
  });
  const [backupFeedback, setBackupFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [nameFeedback, setNameFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => subscribeVoiceStatus(setVoiceStatus), []);

  useEffect(() => {
    const refresh = () => setVoices(listAvailableVoices());
    refresh();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = refresh;
    }
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.onvoiceschanged = null;
      }
    };
  }, []);

  const hasArabicVoice = voices.some((v) => v.isArabic);

  const handleSaveUserName = () => {
    const saved = onSaveUserName(userName);
    setNameFeedback({
      ok: saved,
      text: saved
        ? 'تم حفظ الاسم ✅'
        : 'تعذر حفظ الاسم على هذا الجهاز. تحقق من إعدادات التخزين في المتصفح.',
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = onImportBackup(text);
      setBackupFeedback({ ok: result.ok, text: result.message });
    } catch {
      setBackupFeedback({ ok: false, text: 'تعذر قراءة ملف النسخة الاحتياطية.' });
    }
    e.target.value = '';
  };

  const content = (
    <div className="w-full max-w-2xl mx-auto glass-panel rounded-2xl p-5 sm:p-7 animate-panel-enter space-y-5">
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <Settings className="w-5 h-5 text-[#A78BFA]" />
          <h2 id="settings-title" className="font-display text-xl sm:text-2xl font-bold text-white">
            الإعدادات والمساعد الصوتي
          </h2>
        </div>
        {asPage ? (
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-3.5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>الرئيسية</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الإعدادات"
            className="w-10 h-10 rounded-xl bg-white/8 hover:bg-white/15 border border-white/10 text-[#CBD5E1] hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Audio & Coach Toggles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="glass-subtle rounded-xl p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {muted ? <VolumeX className="w-5 h-5 text-[#94A3B8]" /> : <Volume2 className="w-5 h-5 text-[#60A5FA]" />}
            <div>
              <div className="text-sm font-semibold text-white">المؤثرات الصوتية</div>
              <div className="text-xs text-[#94A3B8]">{muted ? 'مكتومة' : 'مفعّلة'}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleMute}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold cursor-pointer ${
              muted ? 'bg-white/10 text-[#E2E8F0]' : 'bg-gradient-to-l from-[#7C3AED] to-[#2563EB] text-white'
            }`}
          >
            {muted ? 'تفعيل' : 'كتم'}
          </button>
        </div>

        <div className="glass-subtle rounded-xl p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-white">المرشد الذكي (حكيم)</div>
            <div className="text-xs text-[#94A3B8]">{coachEnabled ? 'يظهر أثناء اللعب' : 'مخفي'}</div>
          </div>
          <button
            type="button"
            onClick={onToggleCoach}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold cursor-pointer ${
              !coachEnabled ? 'bg-white/10 text-[#E2E8F0]' : 'bg-gradient-to-l from-[#7C3AED] to-[#2563EB] text-white'
            }`}
          >
            {coachEnabled ? 'إخفاء' : 'تفعيل'}
          </button>
        </div>
      </div>

        {/* Saudi Voice Assistant */}
      <div className="glass-subtle rounded-xl p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-sm font-bold text-white">المساعد الصوتي السعودي (ar-SA)</div>
            <div className="text-xs text-[#94A3B8]">
              يقرأ الأسئلة والتلميحات والنتائج بصوت عربي سعودي طبيعي وواضح.
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              onChangeVoiceSettings({
                ...voiceSettings,
                voiceMuted: !voiceSettings.voiceMuted,
              })
            }
            className={`min-h-[38px] px-4 rounded-xl text-xs font-semibold cursor-pointer ${
              voiceSettings.voiceMuted
                ? 'bg-white/10 text-[#E2E8F0]'
                : 'bg-gradient-to-l from-[#7C3AED] to-[#2563EB] text-white'
            }`}
          >
            {voiceSettings.voiceMuted ? 'تفعيل الصوت' : 'كتم الصوت'}
          </button>
        </div>

        {/* Voice Engine Toggle */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#0F172A]/80 border border-white/10" role="radiogroup" aria-label="محرك الصوت">
          <button
            type="button"
            role="radio"
            aria-checked={voiceSettings.engine !== 'browser'}
            data-voice-engine="saudi"
            onClick={() => {
              stopSpeaking();
              onChangeVoiceSettings({ ...voiceSettings, engine: 'saudi' });
            }}
            className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              voiceSettings.engine !== 'browser'
                ? 'bg-gradient-to-l from-[#7C3AED] to-[#2563EB] text-white'
                : 'text-[#CBD5E1] hover:text-white'
            }`}
          >
            صوت سعودي طبيعي
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={voiceSettings.engine === 'browser'}
            data-voice-engine="browser"
            onClick={() => {
              stopSpeaking();
              onChangeVoiceSettings({ ...voiceSettings, engine: 'browser' });
            }}
            className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              voiceSettings.engine === 'browser'
                ? 'bg-gradient-to-l from-[#7C3AED] to-[#2563EB] text-white'
                : 'text-[#CBD5E1] hover:text-white'
            }`}
          >
            صوت المتصفح (احتياطي)
          </button>
        </div>

        {voiceSettings.engine !== 'browser' ? (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2" role="radiogroup" aria-label="اختر الشخصية الصوتية السعودية">
              {SAUDI_VOICES.map((preset) => {
                const selected = (voiceSettings.saudiVoiceId ?? 'faisal') === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    data-saudi-voice={preset.id}
                    onClick={() => {
                      stopSpeaking();
                      onChangeVoiceSettings({ ...voiceSettings, saudiVoiceId: preset.id });
                    }}
                    className={`rounded-xl p-3 text-right border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#7C3AED]/20 border-[#8B5CF6] text-white'
                        : 'bg-[#0F172A]/70 border-white/10 text-[#CBD5E1] hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <div className="text-sm font-bold">{preset.label}</div>
                    <div className="mt-0.5 text-[11px] text-[#94A3B8] leading-snug">
                      {preset.description}
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              data-test-voice="true"
              onClick={() => {
                if (voiceStatus.state === 'playing' || voiceStatus.state === 'loading') {
                  stopSpeaking();
                  return;
                }
                speakArabic(
                  'يا هلا بك في ميزان العقل! هذا اختبار تجريبي للصوت السعودي الواضح.',
                  voiceSettings,
                  { force: true },
                );
              }}
              className="w-full min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/16 border border-white/12 text-xs sm:text-sm font-semibold text-[#C4B5FD] inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {voiceStatus.state === 'loading' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>جارٍ تحضير الصوت السعودي...</span>
                </>
              ) : voiceStatus.state === 'playing' ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current text-[#34D399]" />
                  <span>إيقاف التجربة</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4" />
                  <span>تجربة الصوت السعودي ({SAUDI_VOICES.find((v) => v.id === (voiceSettings.saudiVoiceId ?? 'faisal'))?.label ?? 'فيصل'})</span>
                </>
              )}
            </button>
            <button
              type="button"
              data-test-browser-voice="true"
              onClick={() =>
                speakArabic(
                  'يا هلا بك في ميزان العقل! هذا اختبار لصوت المتصفح العربي.',
                  { ...voiceSettings, engine: 'browser' },
                  { force: true },
                )
              }
              className="w-full min-h-[40px] px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-[#CBD5E1] cursor-pointer"
            >
              تجربة صوت المتصفح (ar-SA)
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <select
                value={voiceSettings.selectedVoiceURI}
                onChange={(e) =>
                  onChangeVoiceSettings({ ...voiceSettings, selectedVoiceURI: e.target.value })
                }
                aria-label="اختيار صوت المتصفح"
                className="flex-1 min-h-[42px] px-3 rounded-xl bg-[#0F172A] border border-white/12 text-xs sm:text-sm text-white"
              >
                <option value="">تلقائي (أفضل صوت سعودي/عربي متاح)</option>
                {voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.isSaudi ? '★ ' : v.isArabic ? 'عربي · ' : ''}
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>

              <button
                type="button"
                data-test-voice="true"
                onClick={() =>
                  speakArabic(
                    'يا هلا بك في ميزان العقل! هذا اختبار تجريبي لصوت المساعد العربي السعودي.',
                    voiceSettings,
                    { force: true },
                  )
                }
                className="min-h-[42px] px-4 rounded-xl bg-white/10 hover:bg-white/16 border border-white/12 text-xs font-semibold text-[#C4B5FD] inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                <Volume2 className="w-4 h-4" />
                <span>تجربة الصوت</span>
              </button>
            </div>

          </div>
        )}

        {!hasArabicVoice && (
          <div className="rounded-lg bg-[#2563EB]/12 border border-[#60A5FA]/30 px-3 py-2 text-xs text-[#BFDBFE] leading-relaxed">
            لا يتوفر صوت عربي في هذا المتصفح؛ عند تجربة صوت المتصفح قد يستخدم المتصفح صوتاً افتراضياً. للحصول على صوت عربي واضح، اختر «صوت سعودي طبيعي».
          </div>
        )}

        <div className="flex items-center gap-3 text-xs text-[#CBD5E1]">
          <span>سرعة القراءة:</span>
          <input
            type="range"
            min="0.75"
            max="1.3"
            step="0.05"
            value={voiceSettings.rate}
            onChange={(e) =>
              onChangeVoiceSettings({ ...voiceSettings, rate: Number(e.target.value) })
            }
            className="flex-1 accent-[#8B5CF6]"
          />
          <span className="tabular-nums w-9 text-left">{voiceSettings.rate.toFixed(2)}×</span>
        </div>

        {voiceStatus.state === 'error' && voiceStatus.error && (
          <div className="rounded-lg bg-[#DC2626]/15 border border-[#EF4444]/35 px-3 py-2 text-xs text-[#FCA5A5] leading-relaxed">
            {voiceStatus.error}
          </div>
        )}
      </div>

      {/* LocalStorage Summary + JSON Backup */}
      <div className="glass-subtle rounded-xl p-4 space-y-3">
        <div className="space-y-1.5">
          <label htmlFor="player-name" className="block text-sm font-semibold text-white">
            اسم اللاعب
          </label>
          <span className="flex flex-col sm:flex-row gap-2">
            <input
              id="player-name"
              type="text"
              maxLength={40}
              value={userName}
              onChange={(event) => {
                onChangeUserName(event.target.value);
                setNameFeedback(null);
              }}
              onBlur={handleSaveUserName}
              placeholder="اكتب اسمك ليظهر في الرئيسية"
              className="flex-1 min-w-0 min-h-[42px] px-3 rounded-xl bg-[#0F172A] border border-white/12 text-sm text-white placeholder:text-[#64748B]"
            />
            <button
              type="button"
              onClick={handleSaveUserName}
              className="min-h-[42px] px-4 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] text-sm font-bold text-white cursor-pointer"
            >
              حفظ الاسم
            </button>
          </span>
        </div>
        <div className="text-xs text-[#CBD5E1]" aria-live="polite">
          الاسم الحالي: <span className="font-bold text-white">{userName.trim() || 'غير محدد'}</span>
          {nameFeedback && (
            <span className={`mr-2 ${nameFeedback.ok ? 'text-[#6EE7B7]' : 'text-[#FCA5A5]'}`}>
              {nameFeedback.text}
            </span>
          )}
        </div>
        <div>
          <div className="text-sm font-bold text-white">النسخ الاحتياطي والاستمرارية</div>
          <div className="mt-1 text-xs text-[#CBD5E1] tabular-nums leading-relaxed">
            أعلى مؤشر قدرات: {iqStats.bestIQ || 0} · العملات: {suiteStats.coins} · الأوسمة: {suiteStats.unlockedAchievements.length} · أسئلتك المضافة: {customQuestionsCount} · الأسئلة المستخدمة: {usedQuestionsCount}
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            data-export-backup="true"
            onClick={() => {
              onExportBackup();
              setBackupFeedback({ ok: true, text: 'تم تصدير النسخة الاحتياطية بنجاح (JSON).' });
            }}
            className="flex-1 min-w-[160px] min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/16 border border-white/15 text-xs sm:text-sm font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#34D399]" />
            <span>نسخ احتياطي (تصدير)</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex-1 min-w-[160px] min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/16 border border-white/15 text-xs sm:text-sm font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Upload className="w-4 h-4 text-[#60A5FA]" />
            <span>استيراد نسخة احتياطية</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {backupFeedback && (
          <div
            className={`text-xs font-medium px-3 py-2 rounded-lg border ${
              backupFeedback.ok
                ? 'bg-[#059669]/15 border-[#10B981]/35 text-[#6EE7B7]'
                : 'bg-[#DC2626]/15 border-[#EF4444]/35 text-[#FCA5A5]'
            }`}
          >
            {backupFeedback.text}
          </div>
        )}
      </div>

      {/* Reset Progress */}
      <div className="rounded-xl bg-[#DC2626]/10 border border-[#EF4444]/30 p-4">
        <div className="text-sm font-semibold text-[#FCA5A5]">تصفير التقدم بالكامل</div>
        <p className="mt-1 text-xs text-[#CBD5E1]">
          سيؤدي ذلك إلى مسح النتائج، الأوسمة، العملات، سلسلة الأيام، وسجل الأسئلة من المتصفح نهائياً.
        </p>
        {!confirmReset ? (
          <button
            type="button"
            data-reset-trigger="true"
            onClick={() => setConfirmReset(true)}
            className="mt-3 min-h-[44px] w-full rounded-xl bg-[#DC2626]/20 hover:bg-[#DC2626]/35 border border-[#EF4444]/40 text-[#FCA5A5] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>تصفير التقدم</span>
          </button>
        ) : (
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onResetProgress();
                setConfirmReset(false);
                if (!asPage) onClose();
              }}
              className="flex-1 min-h-[44px] rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-semibold cursor-pointer"
            >
              تأكيد التصفير
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="flex-1 min-h-[44px] rounded-xl bg-white/10 text-white text-sm font-semibold cursor-pointer"
            >
              إلغاء
            </button>
          </div>
        )}
      </div>
    </div>
  );

  if (asPage) {
    return <main className="min-h-screen w-full px-4 sm:px-6 pt-5 pb-28">{content}</main>;
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      {content}
    </div>
  );
}
