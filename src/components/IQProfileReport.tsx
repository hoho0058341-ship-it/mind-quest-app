import { useState } from 'react';
import { Award, Check, Copy, Download, Share2 } from 'lucide-react';
import {
  BADGE_DEFS,
  DOMAIN_LABELS,
  buildShareLinks,
  buildShareText,
  generateShareCardDataUrl,
  type DomainScores,
  type IQProfileReportData,
} from '../game/iqProfile';
import { DIFFICULTY_LABELS } from '../game/questions';

function RadarChartSVG({ domains }: { domains: DomainScores }) {
  const cx = 160;
  const cy = 148;
  const maxR = 96;

  // 4 axes: Top (logic), Right (speed), Bottom (memory), Left (knowledge)
  const axes: { key: keyof DomainScores; angleDeg: number; labelOffset: [number, number]; anchor: 'middle' | 'start' | 'end' }[] = [
    { key: 'logic', angleDeg: -90, labelOffset: [0, -18], anchor: 'middle' },
    { key: 'speed', angleDeg: 0, labelOffset: [16, 4], anchor: 'start' },
    { key: 'memory', angleDeg: 90, labelOffset: [0, 22], anchor: 'middle' },
    { key: 'knowledge', angleDeg: 180, labelOffset: [-16, 4], anchor: 'end' },
  ];

  const pt = (angleDeg: number, ratio: number): [number, number] => {
    const rad = (angleDeg * Math.PI) / 180;
    return [cx + Math.cos(rad) * maxR * ratio, cy + Math.sin(rad) * maxR * ratio];
  };

  const ringLevels = [0.25, 0.5, 0.75, 1];
  const dataPoints = axes.map((a) => pt(a.angleDeg, Math.max(0.12, domains[a.key] / 100)));
  const dataPath = dataPoints.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ') + ' Z';

  return (
    <svg
      viewBox="0 0 320 296"
      className="w-full max-w-[330px] h-auto mx-auto block"
      role="img"
      aria-label="مخطط راداري لمؤشرات المنطق والسرعة والذاكرة والمعرفة العامة"
    >
      <defs>
        <linearGradient id="radar-fill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.35" />
        </linearGradient>
        <linearGradient id="radar-stroke" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#A78BFA" />
          <stop offset="100%" stopColor="#60A5FA" />
        </linearGradient>
      </defs>

      {/* Concentric diamond rings */}
      {ringLevels.map((lvl) => {
        const ringPts = axes.map((a) => pt(a.angleDeg, lvl));
        const d = ringPts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ') + ' Z';
        return (
          <path
            key={lvl}
            d={d}
            fill="none"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth={lvl === 1 ? '1.4' : '1'}
            strokeDasharray={lvl === 1 ? undefined : '3 4'}
          />
        );
      })}

      {/* Axis spokes */}
      {axes.map((a) => {
        const [x2, y2] = pt(a.angleDeg, 1);
        return (
          <line
            key={a.key}
            x1={cx}
            y1={cy}
            x2={x2}
            y2={y2}
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="1"
          />
        );
      })}

      {/* Data polygon */}
      <path d={dataPath} fill="url(#radar-fill)" stroke="url(#radar-stroke)" strokeWidth="2.5" strokeLinejoin="round" />

      {/* Data vertices */}
      {dataPoints.map(([x, y], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r="5"
          fill="#C4B5FD"
          stroke="#0F172A"
          strokeWidth="2"
        />
      ))}

      {/* Labels & values */}
      {axes.map((a) => {
        const [x, y] = pt(a.angleDeg, 1);
        const lx = x + a.labelOffset[0];
        const ly = y + a.labelOffset[1];
        return (
          <g key={`label-${a.key}`}>
            <text
              x={lx}
              y={ly - 4}
              textAnchor={a.anchor}
              className="fill-[#E2E8F0] text-[12px] font-semibold"
            >
              {DOMAIN_LABELS[a.key]}
            </text>
            <text
              x={lx}
              y={ly + 11}
              textAnchor={a.anchor}
              className="fill-[#A78BFA] text-[11px] font-bold tabular-nums"
            >
              {domains[a.key]}%
            </text>
          </g>
        );
      })}
    </svg>
  );
}

interface IQProfileReportProps {
  report: IQProfileReportData;
  streak: number;
  unlockedBadges: string[];
  compact?: boolean;
}

export function IQProfileReport({
  report,
  streak,
  unlockedBadges,
  compact = false,
}: IQProfileReportProps) {
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const shareText = buildShareText(report, streak);
  const links = buildShareLinks(shareText);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadCard = async () => {
    setDownloading(true);
    try {
      const url = await generateShareCardDataUrl(report, streak);
      if (url) {
        const a = document.createElement('a');
        a.href = url;
        a.download = `mizan-al-aql-${report.abilityIndex}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
    } finally {
      setDownloading(false);
    }
  };

  const domainRows: { key: keyof DomainScores; barColor: string }[] = [
    { key: 'logic', barColor: 'from-[#8B5CF6] to-[#6366F1]' },
    { key: 'speed', barColor: 'from-[#3B82F6] to-[#06B6D4]' },
    { key: 'memory', barColor: 'from-[#10B981] to-[#14B8A6]' },
    { key: 'knowledge', barColor: 'from-[#F59E0B] to-[#F97316]' },
  ];

  const earnedBadgeObjects = BADGE_DEFS.filter((b) => unlockedBadges.includes(b.id));

  return (
    <div className={`space-y-5 ${compact ? '' : 'animate-panel-enter'}`}>
      {/* Hero Score & Radar Split */}
      <section className="glass-panel rounded-2xl p-6 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div className="text-center lg:text-right">
            <div className="text-xs sm:text-sm text-[#94A3B8] tabular-nums">
              {report.sourceLabel} · مستوى {DIFFICULTY_LABELS[report.difficulty]}
            </div>
            <div className="mt-2 font-display text-6xl sm:text-7xl font-bold bg-gradient-to-l from-[#C4B5FD] via-[#FFFFFF] to-[#60A5FA] bg-clip-text text-transparent tabular-nums leading-none">
              {report.abilityIndex}
            </div>
            <div className="mt-2 font-display text-xl sm:text-2xl font-bold text-[#A78BFA]">
              مؤشر القدرات · {report.tierLabel}
            </div>
            <p className="mt-3 text-sm sm:text-base text-[#CBD5E1] leading-relaxed max-w-md mx-auto lg:mx-0">
              {report.tierSummary}
            </p>

            {/* Quick metrics row */}
            <div className="mt-6 grid grid-cols-3 gap-3 pt-5 border-t border-white/10 text-center">
              <div>
                <div className="text-xs text-[#94A3B8]">الدقة</div>
                <div className="mt-1 font-display text-2xl font-bold text-white tabular-nums">
                  {report.accuracy}%
                </div>
              </div>
              <div>
                <div className="text-xs text-[#94A3B8]">متوسط الزمن</div>
                <div className="mt-1 font-display text-2xl font-bold text-white tabular-nums">
                  {report.avgTimeSeconds} ث
                </div>
              </div>
              <div>
                <div className="text-xs text-[#94A3B8]">النقاط</div>
                <div className="mt-1 font-display text-2xl font-bold text-[#60A5FA] tabular-nums">
                  {report.score}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap justify-center lg:justify-start gap-x-5 gap-y-1 text-xs text-[#CBD5E1]">
              <span>نقطة القوة: <strong className="text-[#34D399]">{report.strongestDomain}</strong></span>
              <span>للتطوير: <strong className="text-[#FBBF24]">{report.weakestDomain}</strong></span>
            </div>
          </div>

          {/* Radar Chart */}
          <div className="flex flex-col items-center">
            <RadarChartSVG domains={report.domains} />
          </div>
        </div>

        {/* 4 Progress Bars */}
        <div className="mt-7 pt-6 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
          {domainRows.map((row) => (
            <div key={row.key}>
              <div className="flex items-center justify-between text-sm mb-1.5">
                <span className="font-semibold text-[#E2E8F0]">{DOMAIN_LABELS[row.key]}</span>
                <span className="text-[#94A3B8] tabular-nums">{report.domains[row.key]}%</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full bg-gradient-to-l ${row.barColor} transition-all duration-500`}
                  style={{ width: `${report.domains[row.key]}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Unlocked Badges Strip */}
      {earnedBadgeObjects.length > 0 && (
        <section className="glass-panel rounded-2xl p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-4">
            <Award className="w-5 h-5 text-[#FBBF24]" />
            <h3 className="font-display text-lg font-bold text-white">الأوسمة المكتسبة ({earnedBadgeObjects.length})</h3>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {earnedBadgeObjects.map((badge) => (
              <div
                key={badge.id}
                className="glass-subtle rounded-xl px-3.5 py-2 flex items-center gap-2 text-xs sm:text-sm"
                title={badge.description}
              >
                <span className="font-semibold text-[#E2E8F0]">{badge.title}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Share Result Card */}
      <section className="glass-panel rounded-2xl p-5 sm:p-6">
        <div className="flex items-center gap-2 mb-4">
          <Share2 className="w-5 h-5 text-[#A78BFA]" />
          <h3 className="font-display text-lg font-bold text-white">شارك نتيجتي</h3>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadCard}
            disabled={downloading}
            className="min-h-[46px] px-5 py-2 rounded-xl bg-gradient-to-l from-[#7C3AED] to-[#2563EB] hover:opacity-95 text-white text-sm font-semibold inline-flex items-center gap-2 transition-opacity cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{downloading ? 'جارٍ التجهيز...' : 'تحميل بطاقة الصورة'}</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[46px] px-4 py-2 rounded-xl bg-white/8 hover:bg-white/14 border border-white/10 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-[#34D399]" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'تم النسخ ✓' : 'نسخ النص'}</span>
          </button>

          <a
            href={links.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[46px] px-4 py-2 rounded-xl bg-[#059669]/20 hover:bg-[#059669]/30 border border-[#10B981]/35 text-[#6EE7B7] text-sm font-semibold inline-flex items-center transition-colors"
          >
            واتساب
          </a>

          <a
            href={links.twitter}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[46px] px-4 py-2 rounded-xl bg-white/8 hover:bg-white/14 border border-white/15 text-[#E2E8F0] text-sm font-semibold inline-flex items-center transition-colors"
          >
            منصة X
          </a>

          <a
            href={links.facebook}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[46px] px-4 py-2 rounded-xl bg-[#2563EB]/20 hover:bg-[#2563EB]/30 border border-[#60A5FA]/35 text-[#93C5FD] text-sm font-semibold inline-flex items-center transition-colors"
          >
            فيسبوك
          </a>
        </div>
      </section>
    </div>
  );
}
