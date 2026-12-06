import { useState } from 'react';
import type { LessonData, NotationMode } from '../types';
import { formatMathText } from '../utils/notation';

interface ComparisonSimConfig {
  promptTitle: string;
  min: number;
  max: number;
  defaultValue: number;
  rightTitle: string;
  rightSublabel: string;
  leftTitle: string;
  leftSublabel: string;
  getRightReadout: (value: number) => string;
  getMarksCount: (value: number) => number;
  getLeftReadout: (value: number) => string;
  getLeftBreakdown: (value: number) => string;
}

function extractConciseClause(rawText: string, maxLen = 48): string {
  const clean = rawText.split(/قبل وبعد\s*:/)[0].replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 18 ? cut.slice(0, lastSpace) : cut).replace(/[،؛:.]+$/, '').trim()}…`;
}

function buildComparisonSimConfig(lesson: LessonData): ComparisonSimConfig {
  if (lesson.id === 1) {
    return {
      promptTitle: 'جرّب بنفسك: كيف نسجل العدد؟',
      min: 1,
      max: 999,
      defaultValue: 24,
      rightTitle: 'نظام الخطوط',
      rightSublabel: 'علامة لكل وحدة',
      leftTitle: 'نظام العد',
      leftSublabel: 'تمثيل العدد بالرموز',
      getRightReadout: (value) => `${value} علامة`,
      getMarksCount: (value) => value,
      getLeftReadout: (value) => String(value),
      getLeftBreakdown: (value) => {
        const hundreds = Math.floor(value / 100);
        const tens = Math.floor((value % 100) / 10);
        const ones = value % 10;
        const parts: string[] = [];
        if (value >= 100) parts.push(`${hundreds} مئات`);
        if (value >= 10) parts.push(`${tens} عشرات`);
        parts.push(`${ones} آحاد`);
        return parts.join(' + ');
      },
    };
  }

  const explorationPrompt = lesson.title.replace(/^كيف\s+/, '').replace(/[؟?]+$/, '').trim();
  const discoveryClause = extractConciseClause(lesson.discoveryJourney.discoveryMoment, 68);
  const problemClause = extractConciseClause(lesson.discoveryJourney.problemEmergence, 42);

  return {
    promptTitle: `جرّب بنفسك: ${lesson.scientificTitle}`,
    min: 1,
    max: 50,
    defaultValue: 8,
    rightTitle: explorationPrompt || 'نقطة الاستكشاف',
    rightSublabel: problemClause,
    leftTitle: lesson.scientificTitle,
    leftSublabel: extractConciseClause(lesson.drySubtitle, 42),
    getRightReadout: (value) => `${value} وحدة`,
    getMarksCount: (value) => value,
    getLeftReadout: (value) => String(value),
    getLeftBreakdown: () => discoveryClause,
  };
}

export function MasteryComparisonSim({
  lesson,
  notation,
}: {
  lesson: LessonData;
  notation: NotationMode;
}) {
  const config = buildComparisonSimConfig(lesson);
  const [selectedValue, setSelectedValue] = useState(config.defaultValue);

  const marksCount = config.getMarksCount(selectedValue);
  const marksDensityClass =
    marksCount <= 24
      ? 'text-xs tracking-[0.26em] leading-snug'
      : marksCount <= 80
        ? 'text-[11px] tracking-[0.16em] leading-tight'
        : marksCount <= 300
          ? 'text-[10px] tracking-[0.1em] leading-tight'
          : 'text-[9.5px] tracking-[0.04em] leading-none';

  return (
    <div
      className="rounded-2xl border border-slate-800 bg-slate-900 p-3.5 text-right text-slate-100 shadow-md space-y-3 sm:p-4"
      dir="rtl"
    >
      {/* Section Header & Top Control Area */}
      <div className="space-y-2">
        <div className="text-[11px] font-semibold text-slate-400">
          ثالثاً: المحاكاة التفاعلية
        </div>

        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={`mastery-sim-slider-${lesson.id}`}
            className="font-display text-sm font-bold text-white sm:text-base"
          >
            {config.promptTitle}
          </label>
          <span
            className="font-math text-2xl font-bold leading-none text-sky-300 tabular-nums sm:text-3xl"
            dir="ltr"
          >
            {formatMathText(String(selectedValue), notation)}
          </span>
        </div>

        <input
          id={`mastery-sim-slider-${lesson.id}`}
          type="range"
          min={config.min}
          max={config.max}
          step={1}
          value={selectedValue}
          onChange={(e) => setSelectedValue(Number(e.target.value))}
          className="math-slider w-full cursor-pointer"
        />

        <div className="flex items-center justify-between text-[11px] font-medium text-slate-400 tabular-nums">
          <span>{formatMathText(String(config.min), notation)}</span>
          <span>{formatMathText(String(config.max), notation)}</span>
        </div>
      </div>

      {/* Two Compact Side-by-Side Comparison Cards */}
      <div className="grid grid-cols-2 items-stretch gap-2.5 sm:gap-3">
        {/* Right Card */}
        <div className="min-w-0 flex flex-col justify-between gap-2 rounded-xl border border-slate-700/80 bg-slate-800/75 p-2.5 sm:p-3.5">
          <div className="space-y-0.5">
            <h4 className="font-display text-xs font-bold leading-5 text-amber-300 sm:text-sm">
              {config.rightTitle}
            </h4>
            <div className="font-math text-lg font-bold leading-7 text-white tabular-nums sm:text-2xl">
              {formatMathText(config.getRightReadout(selectedValue), notation)}
            </div>
            <div className="text-[11px] leading-4 text-slate-400">
              {config.rightSublabel}
            </div>
          </div>

          <div
            className={`h-[44px] sm:h-[48px] overflow-y-auto overflow-x-hidden break-all rounded-lg border border-slate-700/70 bg-slate-950/60 px-2 py-1.5 font-math font-bold text-amber-300/95 select-none ${marksDensityClass}`}
            dir="ltr"
            aria-label={formatMathText(config.getRightReadout(selectedValue), notation)}
          >
            {'|'.repeat(marksCount)}
          </div>
        </div>

        {/* Left Card */}
        <div className="min-w-0 flex flex-col justify-between gap-2 rounded-xl border border-slate-700/80 bg-slate-800/75 p-2.5 sm:p-3.5">
          <div className="space-y-0.5">
            <h4 className="font-display text-xs font-bold leading-5 text-emerald-300 sm:text-sm">
              {config.leftTitle}
            </h4>
            <div
              className="font-math text-xl font-bold leading-7 tracking-wider text-emerald-300 tabular-nums sm:text-2xl"
              dir="ltr"
            >
              {formatMathText(config.getLeftReadout(selectedValue), notation)}
            </div>
            <div className="text-[11px] leading-4 text-slate-400">
              {config.leftSublabel}
            </div>
          </div>

          <div className="flex min-h-[44px] sm:min-h-[48px] items-center justify-center rounded-lg border border-slate-700/70 bg-slate-950/50 px-2 py-1.5 text-center text-[11px] font-semibold leading-snug text-sky-200 sm:px-3 sm:text-xs">
            {formatMathText(config.getLeftBreakdown(selectedValue), notation)}
          </div>
        </div>
      </div>

      {/* Bottom Disclaimer Note */}
      <p className="border-t border-slate-800 pt-2 text-[11px] leading-relaxed text-slate-400 sm:text-xs">
        هذه تجربة توضيحية مبسطة لمقارنة أساليب تسجيل العدد، وليست قياساً تاريخياً للوقت أو الجهد.
      </p>
    </div>
  );
}
