import { useId } from 'react';
import type { LessonData, NotationMode } from '../types';
import { formatMathText } from '../utils/notation';

type ChalkColor = 'yellow' | 'green' | 'sky';

const CHALK_STYLES: Record<
  ChalkColor,
  { stroke: string; fill: string; text: string }
> = {
  yellow: {
    stroke: '#FDE047',
    fill: 'rgba(253, 224, 71, 0.09)',
    text: 'text-yellow-200',
  },
  green: {
    stroke: '#86EFAC',
    fill: 'rgba(134, 239, 172, 0.09)',
    text: 'text-emerald-200',
  },
  sky: {
    stroke: '#F9A8D4',
    fill: 'rgba(249, 168, 212, 0.09)',
    text: 'text-pink-200',
  },
};

function ChalkBadge({
  label,
  sublabel,
  color,
}: {
  label: string;
  sublabel?: string;
  color: ChalkColor;
}) {
  const palette = CHALK_STYLES[color];
  return (
    <div className="relative mx-auto flex w-full max-w-[114px] flex-col items-center justify-center px-2 py-2 text-center">
      <svg
        viewBox="0 0 140 62"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full drop-shadow-[0_0_3px_rgba(255,255,255,0.18)]"
      >
        <path
          d="M19,12 C32,5 52,11 71,6 C91,3 111,8 124,14 C135,20 137,33 130,43 C123,53 103,56 84,53 C64,57 40,54 22,51 C9,49 4,38 7,26 C9,18 13,14 19,12 Z"
          fill={palette.fill}
          stroke={palette.stroke}
          strokeWidth="2.2"
          strokeOpacity="0.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="7 1.4 2.5 1.1"
        />
        <path
          d="M23,15 C38,9 58,13 74,10 C92,8 110,11 120,17 C129,22 130,33 124,41 C118,49 99,51 82,49 C64,51 41,49 25,47 C13,45 9,36 11,27 C12,20 16,17 23,15 Z"
          fill="none"
          stroke={palette.stroke}
          strokeWidth="1.05"
          strokeOpacity="0.42"
          strokeLinecap="round"
          strokeDasharray="3.5 2.5"
        />
      </svg>
      <span
        className={`relative z-10 text-[11px] font-bold leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] sm:text-xs ${palette.text}`}
      >
        {label}
      </span>
      {sublabel && (
        <span
          className={`relative z-10 mt-0.5 text-[9.5px] font-medium leading-tight opacity-90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] sm:text-[10.5px] ${palette.text}`}
        >
          {sublabel}
        </span>
      )}
    </div>
  );
}

/**
 * Extracts a crisp, complete summary directly from a lesson's discoveryJourney stage
 * without splitting inside `{token}` placeholders or open parentheses.
 */
function summarizeFromExploration(rawText: string, maxLen = 215): string {
  const beforeAfterSplit = rawText.split(/قبل وبعد\s*:/)[0].trim();
  const clean = beforeAfterSplit.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;

  let parenDepth = 0;
  let braceDepth = 0;
  let lastSentenceEnd = -1;
  let lastClauseEnd = -1;
  let lastSafeSpace = -1;

  for (let i = 0; i < Math.min(clean.length, maxLen); i++) {
    const ch = clean[i];
    if (ch === '(') parenDepth++;
    else if (ch === ')' && parenDepth > 0) parenDepth--;
    else if (ch === '{') braceDepth++;
    else if (ch === '}' && braceDepth > 0) braceDepth--;

    if (parenDepth === 0 && braceDepth === 0) {
      if (ch === '.' && i >= 45 && (i + 1 === clean.length || clean[i + 1] === ' ')) {
        lastSentenceEnd = i + 1;
      } else if ((ch === '؛' || ch === '!') && i >= 45) {
        lastClauseEnd = i;
      } else if (ch === ' ' && i >= 45) {
        lastSafeSpace = i;
      }
    }
  }

  if (lastSentenceEnd !== -1) return clean.slice(0, lastSentenceEnd).trim();
  if (lastClauseEnd !== -1) return `${clean.slice(0, lastClauseEnd).trim()}.`;
  if (lastSafeSpace !== -1) {
    return `${clean.slice(0, lastSafeSpace).replace(/[،؛:.]+$/, '').trim()}…`;
  }
  return clean;
}

interface ExplorationChalkboardProps {
  lesson: LessonData;
  notation: NotationMode;
}

export function ExplorationChalkboard({ lesson, notation }: ExplorationChalkboardProps) {
  const grainId = useId().replace(/:/g, '');

  return (
    <div
      className="relative px-0.5 pb-1"
      dir="rtl"
      aria-label={`سبورة خلاصة الاستكشاف للدرس: ${lesson.scientificTitle}`}
    >
      {/* Thick Rustic Wooden Frame */}
      <div className="wooden-chalkboard-frame relative rounded-[7px] border border-[#3a1a06] p-3 sm:p-4">
        {/* 45-degree Mitered Wooden Corner Seams */}
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <line x1="0" y1="0" x2="3.2" y2="5.5" stroke="rgba(30,12,2,0.55)" strokeWidth="0.45" />
          <line x1="100" y1="0" x2="96.8" y2="5.5" stroke="rgba(30,12,2,0.55)" strokeWidth="0.45" />
          <line x1="0" y1="100" x2="3.2" y2="94.5" stroke="rgba(30,12,2,0.55)" strokeWidth="0.45" />
          <line x1="100" y1="100" x2="96.8" y2="94.5" stroke="rgba(30,12,2,0.55)" strokeWidth="0.45" />
        </svg>

        {/* Inner Wooden Molding Lip */}
        <div className="rounded-[4px] border-2 border-[#3b1c07]/90 bg-[#2a1305] p-[2px] shadow-[inset_0_1px_2px_rgba(255,220,175,0.22)]">
          {/* Matte Dark Slate Surface */}
          <div className="chalkboard-surface relative overflow-hidden rounded-[2px] text-white">
            {/* Mineral Slate Noise & Faint Chalk-Dust Grain */}
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0 h-full w-full opacity-[0.22] mix-blend-screen"
            >
              <filter id={`slate-${grainId}`}>
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.82"
                  numOctaves="3"
                  seed="11"
                  stitchTiles="stitch"
                />
                <feColorMatrix
                  type="matrix"
                  values="0 0 0 0 0.90  0 0 0 0 0.94  0 0 0 0 0.97  0 0 0 0.45 0"
                />
              </filter>
              <rect width="100%" height="100%" filter={`url(#slate-${grainId})`} />
            </svg>

            {/* Subtle Hand-Drawn Chalk Border Around Slate Edge */}
            <svg
              aria-hidden="true"
              viewBox="0 0 400 200"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-1.5 z-0 h-[calc(100%-12px)] w-[calc(100%-12px)]"
            >
              <path
                d="M4,4 Q120,2 210,4 T396,3 L397,196 Q240,198 150,196 T4,197 Z"
                fill="none"
                stroke="rgba(255,255,255,0.16)"
                strokeWidth="1.1"
                strokeLinecap="round"
                strokeDasharray="11 4 4 3"
              />
            </svg>

            <div className="relative z-10">
              {lesson.id === 1 ? (
                <Lesson1ExplorationRows lesson={lesson} notation={notation} />
              ) : (
                <GeneralExplorationRows lesson={lesson} notation={notation} />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Protruding Wooden Chalk Tray Ledge + Chalk Sticks + Felt Eraser */}
      <div className="chalk-tray relative -mx-1 flex h-5 items-center justify-between rounded-b-[6px] border-x border-b border-[#3a1a06] px-4 sm:-mx-1.5 sm:px-7">
        {/* Colored Chalk Sticks */}
        <div className="flex items-center gap-2.5 sm:gap-4">
          <span
            className="h-1.5 w-7 -rotate-1 rounded-full border-b border-slate-400/60 bg-slate-100/95 shadow-xs"
            aria-hidden="true"
          />
          <span
            className="h-1.5 w-5 rotate-2 rounded-full border-b border-amber-600/60 bg-yellow-200/95 shadow-xs"
            aria-hidden="true"
          />
          <span
            className="h-1.5 w-6 -rotate-1 rounded-full border-b border-rose-500/55 bg-pink-300/95 shadow-xs"
            aria-hidden="true"
          />
          <span
            className="h-1.5 w-6 rotate-1 rounded-full border-b border-sky-700/55 bg-sky-300/95 shadow-xs"
            aria-hidden="true"
          />
        </div>

        {/* Classic Wooden-Backed Felt Chalkboard Eraser */}
        <div
          aria-hidden="true"
          className="flex h-3 w-11 flex-col overflow-hidden rounded-[2px] border border-[#2f1606] shadow-sm sm:w-13"
        >
          <div className="h-1.5 w-full bg-gradient-to-b from-[#9e6232] to-[#6f3f1a]" />
          <div className="h-1.5 w-full bg-gradient-to-b from-slate-400 to-slate-600" />
        </div>
      </div>
    </div>
  );
}

function ChalkRow({
  badgeLabel,
  badgeSublabel,
  color,
  isLast = false,
  children,
}: {
  badgeLabel: string;
  badgeSublabel?: string;
  color: ChalkColor;
  isLast?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex items-stretch">
      {/* Right Hand-Drawn Chalk Badge Column */}
      <div className="relative flex w-[88px] shrink-0 items-center justify-center px-1.5 py-2.5 sm:w-[128px] sm:px-2.5 sm:py-3">
        <ChalkBadge label={badgeLabel} sublabel={badgeSublabel} color={color} />
        {/* Hand-Drawn Vertical Chalk Line */}
        <svg
          viewBox="0 0 6 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-1.5 left-0 h-[calc(100%-12px)] w-1.5"
        >
          <path
            d="M3,2 Q4.3,30 2.5,56 T3.4,98"
            fill="none"
            stroke="rgba(255,255,255,0.28)"
            strokeWidth="1.45"
            strokeLinecap="round"
            strokeDasharray="6 2.5 2 1.8"
          />
        </svg>
      </div>

      {/* Main Chalkboard Content Column */}
      <div className="flex min-w-0 flex-1 items-center justify-center px-2.5 py-2.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)] sm:px-4 sm:py-3">
        {children}
      </div>

      {/* Hand-Drawn Horizontal Chalk Line */}
      {!isLast && (
        <svg
          viewBox="0 0 400 6"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-3 bottom-0 h-1.5 w-[calc(100%-24px)]"
        >
          <path
            d="M2,3 Q115,1.6 210,3.3 T398,2.7"
            fill="none"
            stroke="rgba(255,255,255,0.26)"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeDasharray="9 3 4 2"
          />
        </svg>
      )}
    </div>
  );
}

/**
 * Lesson 1 Exploration Chalkboard:
 * Strictly reflects Lesson 1's exploration stage (`discoveryJourney.discoveryMoment`):
 * - The 10 decimal digits (٠–٩)
 * - Place values ordered right-to-left (آحاد، عشرات، مئات، ألوف) with position/value meaning
 * - Zero placeholder & positional weight insight directly from `discoveryMoment`
 * - Zero extra topics (no rounding, comparison, number reading) and no unlearned arithmetic operations
 */
function Lesson1ExplorationRows({
  lesson,
  notation,
}: {
  lesson: LessonData;
  notation: NotationMode;
}) {
  const rawDiscovery = lesson.discoveryJourney.discoveryMoment;
  const exampleSentenceIdx = rawDiscovery.indexOf('فمثلاً');
  const afterBeforeSplit = rawDiscovery.split(/قبل وبعد\s*:/);
  const placeholderInsight =
    exampleSentenceIdx !== -1 && afterBeforeSplit[0]
      ? afterBeforeSplit[0].slice(exampleSentenceIdx).trim()
      : summarizeFromExploration(rawDiscovery, 200);

  return (
    <div>
      {/* Row 1: Decimal Digits 0-9 */}
      <ChalkRow badgeLabel="الأعداد" badgeSublabel="(النظام العشري)" color="yellow">
        <div
          className="grid w-full grid-cols-10 gap-1 text-center font-math text-base font-bold text-slate-100 drop-shadow-[0_0_4px_rgba(255,255,255,0.28)] tabular-nums sm:text-xl"
          dir={notation === 'AR' ? 'rtl' : 'ltr'}
        >
          {['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <span key={d}>{formatMathText(d, notation)}</span>
          ))}
        </div>
      </ChalkRow>

      {/* Row 2: Place Value in ONE Horizontal Row RTL (آحاد → عشرات → مئات → ألوف) */}
      <ChalkRow badgeLabel="القيمة" badgeSublabel="المكانية" color="green">
        <div className="w-full overflow-x-auto">
          <div
            className="grid min-w-[248px] grid-cols-4 divide-x divide-x-reverse divide-dashed divide-white/25 text-center"
            dir="rtl"
          >
            {/* 1. آحاد (Ones) - Lavender/Purple Chalk */}
            <div className="flex flex-col items-center justify-between px-1 py-0.5">
              <svg
                viewBox="0 0 56 40"
                className="h-8 w-11 drop-shadow-[0_0_2px_rgba(216,180,254,0.35)] sm:h-9 sm:w-13"
                fill="none"
                aria-hidden="true"
              >
                {[0, 1, 2].map((col) =>
                  [0, 1].map((row) => {
                    const x = 6 + col * 15;
                    const y = 5 + row * 15;
                    return (
                      <g key={`${col}-${row}`} stroke="#D8B4FE" strokeWidth="1.3" strokeLinejoin="round">
                        <rect x={x} y={y + 3} width="9" height="9" fill="rgba(216,180,254,0.16)" />
                        <polygon points={`${x},${y + 3} ${x + 4},${y} ${x + 13},${y} ${x + 9},${y + 3}`} fill="rgba(216,180,254,0.24)" />
                        <polygon points={`${x + 9},${y + 3} ${x + 13},${y} ${x + 13},${y + 9} ${x + 9},${y + 12}`} fill="rgba(216,180,254,0.1)" />
                      </g>
                    );
                  }),
                )}
              </svg>
              <span className="mt-1 text-[10.5px] font-bold text-violet-200 sm:text-xs">آحاد</span>
              <span className="text-[10px] font-semibold text-violet-200/90 tabular-nums sm:text-[11px]">
                {formatMathText('قيمته: 5', notation)}
              </span>
            </div>

            {/* 2. عشرات (Tens) - Warm Orange Chalk */}
            <div className="flex flex-col items-center justify-between px-1 py-0.5">
              <svg
                viewBox="0 0 56 40"
                className="h-8 w-11 drop-shadow-[0_0_2px_rgba(253,186,116,0.35)] sm:h-9 sm:w-13"
                fill="none"
                aria-hidden="true"
              >
                {[11, 24, 37].map((x) => (
                  <g key={x} stroke="#FDBA74" strokeWidth="1.3" strokeLinejoin="round">
                    <rect x={x} y="4" width="7" height="32" rx="0.8" fill="rgba(253,186,116,0.16)" />
                    {[8, 12, 16, 20, 24, 28, 32].map((y) => (
                      <line key={y} x1={x} y1={y} x2={x + 7} y2={y} strokeOpacity="0.72" strokeWidth="0.9" />
                    ))}
                  </g>
                ))}
              </svg>
              <span className="mt-1 text-[10.5px] font-bold text-orange-200 sm:text-xs">عشرات</span>
              <span className="text-[10px] font-semibold text-orange-200/90 tabular-nums sm:text-[11px]">
                {formatMathText('قيمته: 50', notation)}
              </span>
            </div>

            {/* 3. مئات (Hundreds) - Soft Green Chalk */}
            <div className="flex flex-col items-center justify-between px-1 py-0.5">
              <svg
                viewBox="0 0 56 40"
                className="h-8 w-11 drop-shadow-[0_0_2px_rgba(134,239,172,0.35)] sm:h-9 sm:w-13"
                fill="none"
                aria-hidden="true"
              >
                <rect x="12" y="4" width="32" height="32" rx="1" fill="rgba(134,239,172,0.14)" stroke="#86EFAC" strokeWidth="1.45" />
                {[18.4, 24.8, 31.2, 37.6].map((xPos, i) => {
                  const yPos = 10.4 + i * 6.4;
                  return (
                    <g key={xPos} stroke="#86EFAC" strokeOpacity="0.68" strokeWidth="0.85">
                      <line x1={xPos} y1="4" x2={xPos} y2="36" />
                      <line x1="12" y1={yPos} x2="44" y2={yPos} />
                    </g>
                  );
                })}
              </svg>
              <span className="mt-1 text-[10.5px] font-bold text-emerald-200 sm:text-xs">مئات</span>
              <span className="text-[10px] font-semibold text-emerald-200/90 tabular-nums sm:text-[11px]">
                {formatMathText('قيمته: 500', notation)}
              </span>
            </div>

            {/* 4. ألوف (Thousands) - Sky Blue Chalk */}
            <div className="flex flex-col items-center justify-between px-1 py-0.5">
              <svg
                viewBox="0 0 56 40"
                className="h-8 w-11 drop-shadow-[0_0_2px_rgba(125,211,252,0.35)] sm:h-9 sm:w-13"
                fill="none"
                aria-hidden="true"
              >
                <polygon points="10,12 34,12 34,36 10,36" fill="rgba(125,211,252,0.14)" stroke="#7DD3FC" strokeWidth="1.45" strokeLinejoin="round" />
                <polygon points="10,12 20,4 44,4 34,12" fill="rgba(125,211,252,0.22)" stroke="#7DD3FC" strokeWidth="1.45" strokeLinejoin="round" />
                <polygon points="34,12 44,4 44,28 34,36" fill="rgba(125,211,252,0.1)" stroke="#7DD3FC" strokeWidth="1.45" strokeLinejoin="round" />
                {[16, 22, 28].map((x) => (
                  <line key={x} x1={x} y1="12" x2={x} y2="36" stroke="#7DD3FC" strokeOpacity="0.58" strokeWidth="0.85" />
                ))}
                {[18, 24, 30].map((y) => (
                  <line key={y} x1="10" y1={y} x2="34" y2={y} stroke="#7DD3FC" strokeOpacity="0.58" strokeWidth="0.85" />
                ))}
              </svg>
              <span className="mt-1 text-[10.5px] font-bold text-sky-200 sm:text-xs">ألوف</span>
              <span className="text-[10px] font-semibold text-sky-200/90 tabular-nums sm:text-[11px]">
                {formatMathText('قيمته: 5,000', notation)}
              </span>
            </div>
          </div>
        </div>
      </ChalkRow>

      {/* Row 3: Discovered Principle directly from Exploration Stage */}
      <ChalkRow badgeLabel="القاعدة" badgeSublabel="المكتشفة" color="sky" isLast>
        <p className="w-full text-right text-xs leading-relaxed text-slate-100 drop-shadow-[0_0_2px_rgba(255,255,255,0.2)] sm:text-[13px]">
          {formatMathText(placeholderInsight, notation)}
        </p>
      </ChalkRow>
    </div>
  );
}

/**
 * Dynamic Exploration Chalkboard for Lessons 2+:
 * Pulls strictly and directly from the lesson's `discoveryJourney` exploration stage.
 */
function GeneralExplorationRows({
  lesson,
  notation,
}: {
  lesson: LessonData;
  notation: NotationMode;
}) {
  const problemSummary = summarizeFromExploration(lesson.discoveryJourney.problemEmergence, 210);
  const discoverySummary = summarizeFromExploration(lesson.discoveryJourney.discoveryMoment, 220);
  const conceptSummary = summarizeFromExploration(lesson.discoveryJourney.conceptConnection, 210);

  return (
    <div>
      <ChalkRow badgeLabel="نقطة" badgeSublabel="الاستكشاف" color="yellow">
        <p className="w-full text-right text-xs leading-relaxed text-slate-100 sm:text-[13px]">
          {formatMathText(problemSummary, notation)}
        </p>
      </ChalkRow>

      <ChalkRow badgeLabel="ما اكتشفناه" color="green">
        <p className="w-full text-right text-xs leading-relaxed text-emerald-100 sm:text-[13px]">
          {formatMathText(discoverySummary, notation)}
        </p>
      </ChalkRow>

      <ChalkRow badgeLabel="القاعدة" badgeSublabel="المكتشفة" color="sky" isLast>
        <p className="w-full text-right text-xs leading-relaxed text-sky-100 sm:text-[13px]">
          {formatMathText(conceptSummary, notation)}
        </p>
      </ChalkRow>
    </div>
  );
}
