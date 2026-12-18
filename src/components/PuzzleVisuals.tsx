import { useId } from 'react';
import type { MatrixCellSpec, SpatialPuzzleSpec } from '../game/types';

const PALETTE = {
  ink: '#0F172A',
  cobalt: '#1D4ED8',
  brass: '#B45309',
};

function getColor(color?: MatrixCellSpec['color']): string {
  if (color === 'cobalt') return PALETTE.cobalt;
  if (color === 'brass') return PALETTE.brass;
  return PALETTE.ink;
}

function getPositions(count: number): [number, number][] {
  if (count <= 1) return [[50, 50]];
  if (count === 2)
    return [
      [31, 50],
      [69, 50],
    ];
  if (count === 3)
    return [
      [50, 29],
      [29, 68],
      [71, 68],
    ];
  return [
    [31, 31],
    [69, 31],
    [31, 69],
    [69, 69],
  ];
}

export function MatrixCellSVG({
  spec,
  size = 84,
}: {
  spec: MatrixCellSpec;
  size?: number;
}) {
  const uid = useId().replace(/:/g, '');
  const strokeColor = getColor(spec.color);

  if (spec.segments) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        className="block w-full h-full"
        aria-hidden="true"
      >
        <rect
          x="16"
          y="16"
          width="68"
          height="68"
          rx="4"
          fill="none"
          stroke="#CBD5E1"
          strokeWidth="1.5"
          strokeDasharray="3 4"
        />
        {spec.segments.includes('top') && (
          <line x1="16" y1="16" x2="84" y2="16" stroke={strokeColor} strokeWidth="6" strokeLinecap="round" />
        )}
        {spec.segments.includes('bottom') && (
          <line x1="16" y1="84" x2="84" y2="84" stroke={strokeColor} strokeWidth="6" strokeLinecap="round" />
        )}
        {spec.segments.includes('left') && (
          <line x1="16" y1="16" x2="16" y2="84" stroke={strokeColor} strokeWidth="6" strokeLinecap="round" />
        )}
        {spec.segments.includes('right') && (
          <line x1="84" y1="16" x2="84" y2="84" stroke={strokeColor} strokeWidth="6" strokeLinecap="round" />
        )}
        {spec.segments.includes('diag1') && (
          <line x1="16" y1="16" x2="84" y2="84" stroke={strokeColor} strokeWidth="6" strokeLinecap="round" />
        )}
        {spec.segments.includes('diag2') && (
          <line x1="84" y1="16" x2="16" y2="84" stroke={strokeColor} strokeWidth="6" strokeLinecap="round" />
        )}
        {spec.segments.includes('center') && (
          <circle cx="50" cy="50" r="8" fill={strokeColor} />
        )}
      </svg>
    );
  }

  const patternId = `stripe-${uid}`;
  const fillVal =
    spec.fill === 'outline'
      ? 'none'
      : spec.fill === 'striped'
        ? `url(#${patternId})`
        : strokeColor;

  const positions = getPositions(spec.count);
  const r = spec.count === 1 ? 26 : spec.count === 2 ? 15 : 13;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className="block w-full h-full"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id={patternId}
          width="8"
          height="8"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="8" height="8" fill="#FFFFFF" />
          <line x1="0" y1="0" x2="0" y2="8" stroke={strokeColor} strokeWidth="3.5" />
        </pattern>
      </defs>
      {positions.map(([cx, cy], idx) => {
        const rotation = spec.rotation ?? 0;
        const transform = rotation !== 0 ? `rotate(${rotation} ${cx} ${cy})` : undefined;

        if (spec.shape === 'circle') {
          return (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r={r}
              fill={fillVal}
              stroke={strokeColor}
              strokeWidth="4"
            />
          );
        }

        if (spec.shape === 'square') {
          const half = r * 0.92;
          return (
            <rect
              key={idx}
              x={cx - half}
              y={cy - half}
              width={half * 2}
              height={half * 2}
              rx="3"
              fill={fillVal}
              stroke={strokeColor}
              strokeWidth="4"
              transform={transform}
            />
          );
        }

        if (spec.shape === 'diamond') {
          const d = r * 1.15;
          const pts = `${cx},${cy - d} ${cx + d},${cy} ${cx},${cy + d} ${cx - d},${cy}`;
          return (
            <polygon
              key={idx}
              points={pts}
              fill={fillVal}
              stroke={strokeColor}
              strokeWidth="4"
              strokeLinejoin="round"
              transform={transform}
            />
          );
        }

        const topY = cy - r * 1.12;
        const botY = cy + r * 0.85;
        const halfW = r * 1.08;
        const pts = `${cx},${topY} ${cx + halfW},${botY} ${cx - halfW},${botY}`;
        return (
          <polygon
            key={idx}
            points={pts}
            fill={fillVal}
            stroke={strokeColor}
            strokeWidth="4"
            strokeLinejoin="round"
            transform={transform}
          />
        );
      })}
    </svg>
  );
}

export function SpatialGridSVG({
  cells,
  accentCell,
  size = 92,
}: {
  cells: [number, number][];
  accentCell?: [number, number];
  size?: number;
}) {
  const cellSet = new Set(cells.map(([r, c]) => `${r},${c}`));
  const accentKey = accentCell ? `${accentCell[0]},${accentCell[1]}` : null;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className="block w-full h-full"
      aria-hidden="true"
    >
      {[0, 1, 2].map((row) =>
        [0, 1, 2].map((col) => {
          const key = `${row},${col}`;
          const active = cellSet.has(key);
          const isAccent = key === accentKey;
          const x = 11 + col * 27;
          const y = 11 + row * 27;
          return (
            <rect
              key={key}
              x={x}
              y={y}
              width="23"
              height="23"
              rx="4"
              fill={isAccent ? PALETTE.cobalt : active ? PALETTE.ink : '#F1F5F9'}
              stroke={active ? (isAccent ? PALETTE.cobalt : PALETTE.ink) : '#CBD5E1'}
              strokeWidth="1.5"
            />
          );
        }),
      )}
    </svg>
  );
}

export function IsometricBlocksSVG({ heights }: { heights: number[][] }) {
  const dx = 30;
  const dy = 16;
  const dz = 22;
  const originX = 120;
  const originY = 78;

  const cubes: { row: number; col: number; z: number }[] = [];
  for (let r = 0; r < heights.length; r++) {
    for (let c = 0; c < heights[r].length; c++) {
      const h = heights[r][c];
      for (let z = 0; z < h; z++) {
        cubes.push({ row: r, col: c, z });
      }
    }
  }

  return (
    <div className="w-fit mx-auto rounded-xl bg-white/95 p-3 shadow-inner">
      <svg
        viewBox="0 0 240 190"
        className="block w-full max-w-[280px] h-auto mx-auto"
        role="img"
        aria-label="مجسم ثلاثي الأبعاد مكون من مكعبات متراصة"
      >
        {[0, 1, 2].map((r) =>
          [0, 1, 2].map((c) => {
            const cx = originX + (c - r) * dx;
            const cy = originY + (c + r) * dy + dz;
            const pts = `${cx},${cy - dy} ${cx + dx},${cy} ${cx},${cy + dy} ${cx - dx},${cy}`;
            return (
              <polygon
                key={`floor-${r}-${c}`}
                points={pts}
                fill="#F1F5F9"
                stroke="#CBD5E1"
                strokeWidth="1.2"
              />
            );
          }),
        )}
        {cubes.map(({ row, col, z }, idx) => {
          const cx = originX + (col - row) * dx;
          const cy = originY + (col + row) * dy - z * dz;
          const topPts = `${cx},${cy - dy} ${cx + dx},${cy} ${cx},${cy + dy} ${cx - dx},${cy}`;
          const leftPts = `${cx - dx},${cy} ${cx},${cy + dy} ${cx},${cy + dy + dz} ${cx - dx},${cy + dz}`;
          const rightPts = `${cx + dx},${cy} ${cx},${cy + dy} ${cx},${cy + dy + dz} ${cx + dx},${cy + dz}`;
          return (
            <g key={idx}>
              <polygon points={topPts} fill="#DDD6FE" stroke="#1E1B4B" strokeWidth="1.4" strokeLinejoin="round" />
              <polygon points={leftPts} fill="#6366F1" stroke="#1E1B4B" strokeWidth="1.4" strokeLinejoin="round" />
              <polygon points={rightPts} fill="#312E81" stroke="#1E1B4B" strokeWidth="1.4" strokeLinejoin="round" />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function ClockSVG({ hour, minute }: { hour: number; minute: number }) {
  const minuteAngle = minute * 6 - 90;
  const hourAngle = ((hour % 12) + minute / 60) * 30 - 90;
  const minRad = (minuteAngle * Math.PI) / 180;
  const hourRad = (hourAngle * Math.PI) / 180;

  return (
    <svg
      viewBox="0 0 180 180"
      className="block w-44 h-44 mx-auto drop-shadow-lg"
      role="img"
      aria-label={`ساعة تشير إلى ${hour}:${minute.toString().padStart(2, '0')}`}
    >
      <circle cx="90" cy="90" r="80" fill="#FFFFFF" stroke="#4F46E5" strokeWidth="4" />
      <circle cx="90" cy="90" r="75" fill="none" stroke="#E2E8F0" strokeWidth="1" />
      {Array.from({ length: 12 }).map((_, i) => {
        const angle = ((i * 30 - 90) * Math.PI) / 180;
        const isMajor = i % 3 === 0;
        const r1 = isMajor ? 66 : 69;
        const r2 = 74;
        return (
          <line
            key={i}
            x1={90 + Math.cos(angle) * r1}
            y1={90 + Math.sin(angle) * r1}
            x2={90 + Math.cos(angle) * r2}
            y2={90 + Math.sin(angle) * r2}
            stroke={isMajor ? '#0F172A' : '#94A3B8'}
            strokeWidth={isMajor ? '2.8' : '1.6'}
            strokeLinecap="round"
          />
        );
      })}
      <text x="90" y="39" textAnchor="middle" dominantBaseline="central" className="fill-[#0F172A] text-[13px] font-bold">12</text>
      <text x="145" y="90" textAnchor="middle" dominantBaseline="central" className="fill-[#0F172A] text-[13px] font-bold">3</text>
      <text x="90" y="143" textAnchor="middle" dominantBaseline="central" className="fill-[#0F172A] text-[13px] font-bold">6</text>
      <text x="35" y="90" textAnchor="middle" dominantBaseline="central" className="fill-[#0F172A] text-[13px] font-bold">9</text>
      <line
        x1="90"
        y1="90"
        x2={90 + Math.cos(hourRad) * 28}
        y2={90 + Math.sin(hourRad) * 28}
        stroke="#0F172A"
        strokeWidth="5.5"
        strokeLinecap="round"
      />
      <line
        x1="90"
        y1="90"
        x2={90 + Math.cos(minRad) * 41}
        y2={90 + Math.sin(minRad) * 41}
        stroke="#4F46E5"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <circle cx="90" cy="90" r="5" fill="#D97706" stroke="#FFFFFF" strokeWidth="1.5" />
    </svg>
  );
}

export function PolygonSequenceSVG({ shapes }: { shapes: number[] }) {
  const buildPoints = (sides: number, cx: number, cy: number, radius: number) => {
    const pts: string[] = [];
    for (let i = 0; i < sides; i++) {
      const a = (i * 2 * Math.PI) / sides - Math.PI / 2;
      pts.push(`${(cx + Math.cos(a) * radius).toFixed(1)},${(cy + Math.sin(a) * radius).toFixed(1)}`);
    }
    return pts.join(' ');
  };

  return (
    <div dir="rtl" className="flex flex-wrap items-center justify-center gap-3 sm:gap-5 py-2">
      {shapes.map((sides, idx) => (
        <div
          key={idx}
          className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl bg-white/95 border border-white/25 flex flex-col items-center justify-center shadow-sm"
        >
          <svg viewBox="0 0 80 80" className="w-14 h-14 sm:w-16 sm:h-16" aria-label={`مضلع من ${sides} أضلاع`}>
            <polygon
              points={buildPoints(sides, 40, 40, 28)}
              fill="#F8FAFC"
              stroke="#0F172A"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            {Array.from({ length: sides }).map((_, i) => {
              const a = (i * 2 * Math.PI) / sides - Math.PI / 2;
              return (
                <circle
                  key={i}
                  cx={40 + Math.cos(a) * 28}
                  cy={40 + Math.sin(a) * 28}
                  r="3"
                  fill="#4F46E5"
                />
              );
            })}
          </svg>
        </div>
      ))}
      <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl bg-[#7C3AED]/20 border-2 border-dashed border-[#A78BFA] flex items-center justify-center">
        <span className="font-display text-3xl font-bold text-[#C4B5FD]">؟</span>
      </div>
    </div>
  );
}

export function SpatialPromptVisual({ spatial }: { spatial: SpatialPuzzleSpec }) {
  if (spatial.kind === 'clock') {
    return <ClockSVG hour={spatial.hour} minute={spatial.minute} />;
  }
  if (spatial.kind === 'blocks') {
    return <IsometricBlocksSVG heights={spatial.heights} />;
  }
  if (spatial.kind === 'polygon_sides') {
    return <PolygonSequenceSVG shapes={spatial.shapes} />;
  }
  return (
    <div className="flex flex-col items-center gap-2.5 py-1">
      <div className="w-28 h-28 sm:w-32 sm:h-32 p-2 rounded-xl bg-white/95 border border-white/25 shadow-sm">
        <SpatialGridSVG cells={spatial.target.cells} accentCell={spatial.target.accentCell} size={112} />
      </div>
      <span className="text-xs text-[#CBD5E1]">
        {spatial.kind === 'rotate'
          ? 'الشكل المرجعي قبل الدوران 90 درجة مع عقارب الساعة'
          : 'الشكل المرجعي قبل الانعكاس عبر محور عمودي'}
      </span>
    </div>
  );
}

export function BrandEmblem({ className = 'w-12 h-12' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="brand-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7C3AED" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="56" height="56" rx="14" fill="url(#brand-bg)" />
      <rect x="14" y="14" width="15" height="15" rx="3.5" fill="#FFFFFF" />
      <rect x="35" y="14" width="15" height="15" rx="3.5" fill="#C4B5FD" />
      <rect x="14" y="35" width="15" height="15" rx="3.5" fill="#FBBF24" />
      <polygon points="42.5,35 50,50 35,50" fill="#FFFFFF" />
    </svg>
  );
}
