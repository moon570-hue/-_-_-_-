import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Layers,
  Wrench,
  Zap,
} from 'lucide-react';
import type { LessonData, UnitData, UserProfile } from '../types';
import { formatMathText } from '../utils/notation';
import {
  getLevelLabel,
  getLevelTopicTitle,
  isUnitLessonsComplete,
} from '../utils/curriculum';
import { LevelMasteryAssessment } from './LevelMasteryAssessment';

interface CurriculumIndexScreenProps {
  user: UserProfile;
  units: UnitData[];
  lessons: LessonData[];
  completedLessonIds: number[];
  masteredUnitIds: number[];
  gapUnitIds: number[];
  initialOpenUnitRetest?: boolean;
  expandedUnitId?: number;
  onExpandedUnitIdChange?: (unitId: number) => void;
  modalLessonId?: number | null;
  onOpenLessonModal?: (lessonId: number) => void;
  onCloseLessonModal?: () => void;
  retestActive?: boolean;
  assessmentLocked?: boolean;
  onOpenGapHunter?: () => void;
  onCloseGapHunter?: () => void;
  onEnterLessonDirect: (lessonId: number) => void;
  onStartLessonSkipGate: (lessonId: number) => void;
  onOpenUnitWorkshop: (unitId: number) => void;
  onCompleteUnitRetest: (unitId: number, passed: boolean) => void;
  onFinalizePlacement?: () => void;
  onBackToResults?: () => void;
  onResetUnitRetestFlag?: () => void;
}

export function CurriculumIndexScreen({
  user,
  units,
  lessons,
  completedLessonIds,
  masteredUnitIds,
  gapUnitIds,
  initialOpenUnitRetest = false,
  expandedUnitId: controlledExpandedUnitId,
  onExpandedUnitIdChange,
  modalLessonId: controlledModalLessonId,
  onOpenLessonModal,
  onCloseLessonModal,
  retestActive: controlledRetestActive,
  assessmentLocked = false,
  onOpenGapHunter,
  onCloseGapHunter,
  onEnterLessonDirect,
  onStartLessonSkipGate,
  onOpenUnitWorkshop,
  onCompleteUnitRetest,
  onFinalizePlacement,
  onBackToResults,
}: CurriculumIndexScreenProps) {
  const notation = user.notation;
  const [internalExpandedUnitId, setInternalExpandedUnitId] = useState<number>(units[0]?.id ?? 1);
  const [internalModalLessonId, setInternalModalLessonId] = useState<number | null>(null);
  const [highlightedLessonId, setHighlightedLessonId] = useState<number | null>(null);
  const unitNodeRefs = useRef<Record<number, HTMLDivElement | null>>({});

  // Sequential level-by-level mastery assessment state
  const [internalRetestActive, setInternalRetestActive] = useState(initialOpenUnitRetest);
  const [retestSessionKey, setRetestSessionKey] = useState(0);

  const rawExpandedUnitId =
    controlledExpandedUnitId !== undefined ? controlledExpandedUnitId : internalExpandedUnitId;
  const activeUnit = units.find((u) => u.id === rawExpandedUnitId) ?? units[0];
  const expandedUnitId = activeUnit?.id ?? (units[0]?.id ?? 1);
  const activeModalLessonId =
    controlledModalLessonId !== undefined ? controlledModalLessonId : internalModalLessonId;
  const selectedLessonModal =
    activeModalLessonId !== null ? lessons.find((l) => l.id === activeModalLessonId) ?? null : null;
  const retestActive =
    controlledRetestActive !== undefined ? controlledRetestActive : internalRetestActive;
  const wasRetestActiveRef = useRef(retestActive);

  useEffect(() => {
    if (retestActive && !wasRetestActiveRef.current) {
      setRetestSessionKey((k) => k + 1);
    }
    wasRetestActiveRef.current = retestActive;
  }, [retestActive]);

  function setExpandedUnit(unitId: number) {
    if (onExpandedUnitIdChange) {
      onExpandedUnitIdChange(unitId);
    } else {
      setInternalExpandedUnitId(unitId);
    }
  }

  function handleSelectUnitNode(unitId: number, scrollIntoCenter = false) {
    setExpandedUnit(unitId);
    setHighlightedLessonId(null);
    if (scrollIntoCenter) {
      unitNodeRefs.current[unitId]?.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }

  function handleSelectLessonNode(unitId: number, lesson: LessonData) {
    if (expandedUnitId === unitId && highlightedLessonId === lesson.id) {
      openLessonModal(lesson);
      return;
    }
    setExpandedUnit(unitId);
    setHighlightedLessonId(lesson.id);
  }

  function openLessonModal(lesson: LessonData) {
    if (onOpenLessonModal) {
      onOpenLessonModal(lesson.id);
    } else {
      setInternalModalLessonId(lesson.id);
    }
  }

  function closeLessonModal() {
    if (onCloseLessonModal) {
      onCloseLessonModal();
    } else {
      setInternalModalLessonId(null);
    }
  }

  function closeGapHunter() {
    if (onCloseGapHunter) {
      onCloseGapHunter();
    } else {
      setInternalRetestActive(false);
    }
  }

  const totalCompleted = completedLessonIds.length;
  const progressPct = Math.round((totalCompleted / lessons.length) * 100);

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-8">
      {/* Top Progress Banner */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-blue-700">
            {user.name} · {user.major}
          </p>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            خريطة المحتويات والدروس ({formatMathText(`${totalCompleted} / ${lessons.length}`, notation)} درس)
          </h1>
          <p className="text-sm text-slate-600">هدفك: {user.goal}</p>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-600 tabular-nums">
            <span>التقدم الكلي في المراجعة</span>
            <span>{formatMathText(`${progressPct}%`, notation)}</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div className="h-full bg-blue-700 transition-all duration-300" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      </section>

      {/* Sequential Level-by-Level Mastery Assessment */}
      {retestActive && (
        <LevelMasteryAssessment
          key={retestSessionKey}
          notation={notation}
          units={units}
          variant="inline"
          onCompleteUnitRetest={onCompleteUnitRetest}
          onFinalizePlacement={onFinalizePlacement}
          onGoToUnitLessons={(unitId) => {
            setExpandedUnit(unitId);
            closeGapHunter();
          }}
          onBackToResults={onBackToResults}
        />
      )}

      {/* Units & Lessons Pathway (Single Continuous Connected Chain) */}
      <section className="space-y-5" aria-label="قائمة الوحدات والدروس">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 space-y-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-slate-900">
                خريطة المستويات والدروس
              </h2>
              <p className="text-xs text-slate-600">
                اضغط على دائرة أي مستوى أو على نقاط دروسه لعرض الدروس بالأسفل.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" aria-hidden="true" />
                <span>مكتمل / متقن</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-blue-700" aria-hidden="true" />
                <span>المستوى المحدد</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" aria-hidden="true" />
                <span>يحتاج مراجعة</span>
              </span>
            </div>
          </div>

          <div className="pathway-scrollbar overflow-x-scroll lg:overflow-x-auto pb-2.5">
            <div className="flex min-w-[1140px] w-full items-center px-6 pb-10 pt-2">
              {units.map((unit, uIdx) => {
                const unitLessons = lessons.filter((l) => unit.lessonIds.includes(l.id));
                const isMastered = masteredUnitIds.includes(unit.id);
                const isGap = gapUnitIds.includes(unit.id);
                const lessonsDoneCount = unitLessons.filter((l) =>
                  completedLessonIds.includes(l.id)
                ).length;
                const isSelectedUnit = expandedUnitId === unit.id;
                const isLastInChain = uIdx === units.length - 1;
                const unitSegmentColor =
                  isMastered || lessonsDoneCount > 0
                    ? 'bg-emerald-400'
                    : isSelectedUnit
                      ? 'bg-blue-300'
                      : 'bg-slate-200';

                return (
                  <div
                    key={unit.id}
                    className="flex items-center flex-1"
                    style={{ flexGrow: isLastInChain ? unitLessons.length : unitLessons.length + 0.35 }}
                  >
                    {/* Unit Level Circle + Centered Caption */}
                    <div
                      ref={(el) => {
                        unitNodeRefs.current[unit.id] = el;
                      }}
                      className="relative flex shrink-0 flex-col items-center"
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectUnitNode(unit.id)}
                        aria-pressed={isSelectedUnit}
                        aria-label={formatMathText(`${getLevelLabel(unit.id)}: ${unit.title}`, notation)}
                        className={`relative z-10 flex h-9 w-9 sm:h-10 sm:w-10 md:h-11 md:w-11 items-center justify-center rounded-full border-2 font-display text-xs sm:text-sm md:text-base font-bold tabular-nums transition-all cursor-pointer ${
                          isSelectedUnit
                            ? isMastered
                              ? 'border-emerald-700 bg-emerald-700 text-white ring-4 ring-emerald-600/20'
                              : isGap
                                ? 'border-amber-600 bg-amber-600 text-white ring-4 ring-amber-500/20'
                                : 'border-blue-700 bg-blue-700 text-white ring-4 ring-blue-600/20'
                            : isMastered
                              ? 'border-emerald-500 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                              : isGap
                                ? 'border-amber-500 bg-amber-50 text-amber-800 hover:bg-amber-100'
                                : 'border-slate-300 bg-white text-slate-800 hover:border-blue-600 hover:text-blue-700'
                        }`}
                      >
                        {formatMathText(String(unit.id), notation)}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSelectUnitNode(unit.id)}
                        className="absolute top-full mt-1.5 flex flex-col items-center whitespace-nowrap cursor-pointer"
                      >
                        <span
                          className={`text-[10px] sm:text-[11px] font-bold leading-tight ${
                            isSelectedUnit ? 'text-blue-800' : 'text-slate-700'
                          }`}
                        >
                          {getLevelLabel(unit.id)}
                        </span>
                        <span className="text-[10px] font-medium text-slate-500 tabular-nums leading-tight">
                          {formatMathText(`${lessonsDoneCount}/${unitLessons.length}`, notation)}
                        </span>
                      </button>
                    </div>

                    {/* Continuous Line + Small Lesson Dots Following This Unit Circle */}
                    <div
                      className="flex flex-1 items-center"
                      role="group"
                      aria-label={`دروس ${getLevelLabel(unit.id)}`}
                    >
                      <span aria-hidden="true" className={`h-[2px] flex-1 min-w-[6px] ${unitSegmentColor}`} />

                      {unitLessons.map((lesson, lIdx) => {
                        const lessonDone = completedLessonIds.includes(lesson.id);
                        const isDotHighlighted =
                          isSelectedUnit && highlightedLessonId === lesson.id;
                        const prevDone =
                          lIdx > 0 && completedLessonIds.includes(unitLessons[lIdx - 1].id);

                        return (
                          <div key={lesson.id} className="flex flex-1 items-center">
                            {lIdx > 0 && (
                              <span
                                aria-hidden="true"
                                className={`h-[2px] flex-1 min-w-[4px] ${
                                  prevDone && lessonDone
                                    ? 'bg-emerald-400'
                                    : isSelectedUnit
                                      ? 'bg-blue-200'
                                      : 'bg-slate-200'
                                }`}
                              />
                            )}

                            <button
                              type="button"
                              onClick={() => handleSelectLessonNode(unit.id, lesson)}
                              aria-pressed={isDotHighlighted}
                              aria-label={formatMathText(
                                `الدرس ${lesson.id}: ${lesson.title}`,
                                notation
                              )}
                              title={formatMathText(
                                `الدرس ${lesson.id}: ${lesson.title}`,
                                notation
                              )}
                              className="group relative flex h-8 w-4 sm:h-9 sm:w-5 shrink-0 items-center justify-center cursor-pointer focus-visible:outline-none"
                            >
                              <span
                                aria-hidden="true"
                                className={`pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2px] ${
                                  lessonDone
                                    ? 'bg-emerald-400'
                                    : isSelectedUnit
                                      ? 'bg-blue-200'
                                      : 'bg-slate-200'
                                }`}
                              />
                              <span
                                className={`relative z-10 block rounded-full transition-transform duration-150 ${
                                  isDotHighlighted
                                    ? `h-3.5 w-3.5 sm:h-4 sm:w-4 ring-4 ring-blue-600/25 ${
                                        lessonDone
                                          ? 'bg-emerald-700'
                                          : isGap
                                            ? 'bg-amber-600'
                                            : 'bg-blue-700'
                                      }`
                                    : lessonDone
                                      ? 'h-2.5 w-2.5 sm:h-3 sm:w-3 bg-emerald-600 group-hover:scale-125'
                                      : isGap
                                        ? 'h-2.5 w-2.5 sm:h-3 sm:w-3 border-2 border-amber-500 bg-amber-100 group-hover:scale-125 group-hover:bg-amber-400'
                                        : isSelectedUnit
                                          ? 'h-2.5 w-2.5 sm:h-3 sm:w-3 border-2 border-blue-600 bg-white group-hover:scale-125 group-hover:bg-blue-600'
                                          : 'h-2.5 w-2.5 sm:h-3 sm:w-3 border-2 border-slate-300 bg-white group-hover:scale-125 group-hover:border-blue-600 group-hover:bg-blue-100'
                                }`}
                              />
                            </button>
                          </div>
                        );
                      })}

                      {!isLastInChain && (
                        <span
                          aria-hidden="true"
                          className={`h-[2px] flex-1 min-w-[8px] ${
                            isMastered ? 'bg-emerald-400' : 'bg-slate-200'
                          }`}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Selected Level Lessons Detail Panel */}
        {activeUnit && (() => {
          const unitLessons = lessons.filter((l) => activeUnit.lessonIds.includes(l.id));
          const isMastered = masteredUnitIds.includes(activeUnit.id);
          const isGap = gapUnitIds.includes(activeUnit.id);
          const lessonsDoneCount = unitLessons.filter((l) =>
            completedLessonIds.includes(l.id)
          ).length;
          const allLessonsDone = isUnitLessonsComplete(activeUnit, completedLessonIds);
          const activeUnitIndex = units.findIndex((u) => u.id === activeUnit.id);
          const prevUnit = activeUnitIndex > 0 ? units[activeUnitIndex - 1] : null;
          const nextUnit =
            activeUnitIndex >= 0 && activeUnitIndex + 1 < units.length
              ? units[activeUnitIndex + 1]
              : null;

          return (
            <div
              className="rounded-2xl border border-slate-200 bg-white overflow-hidden"
              aria-live="polite"
            >
              {/* Selected Unit Header */}
              <div className="flex items-center justify-between gap-4 border-b border-slate-100 p-5 sm:p-6">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="tabular-nums">
                      {formatMathText(`${lessonsDoneCount}/${unitLessons.length}`, notation)} دروس مكتملة
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`font-bold ${
                        isMastered
                          ? 'text-emerald-700'
                          : isGap
                            ? 'text-amber-700'
                            : 'text-blue-700'
                      }`}
                    >
                      {isMastered ? 'متقنة بالكامل' : isGap ? 'فجوة تحتاج تعزيز' : 'جاهزة للدراسة'}
                    </span>
                  </div>
                  <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                    {getLevelLabel(activeUnit.id)}
                  </h2>
                  <p className="text-sm text-slate-600">
                    {formatMathText(activeUnit.subtitle, notation)}
                  </p>
                </div>

                <div className="shrink-0">
                  {isMastered ? (
                    <Award className="h-6 w-6 text-emerald-700" />
                  ) : (
                    <Layers className="h-6 w-6 text-blue-700" />
                  )}
                </div>
              </div>

              {/* Unit & Lessons List of the Selected Level */}
              <div className="bg-slate-50/50 p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm sm:text-base font-bold text-slate-800">
                    {formatMathText(activeUnit.title, notation)}
                  </h3>
                </div>
                <div className="grid grid-cols-1 gap-3">
                  {unitLessons.map((lesson) => {
                    const done = completedLessonIds.includes(lesson.id);
                    const isHighlighted = highlightedLessonId === lesson.id;
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => openLessonModal(lesson)}
                        className={`flex items-center justify-between gap-4 rounded-xl border p-4 text-right transition-all cursor-pointer ${
                          isHighlighted
                            ? 'border-blue-600 bg-blue-50/60 ring-2 ring-blue-600/15'
                            : 'border-slate-200 bg-white hover:border-blue-600'
                        }`}
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          <span
                            aria-hidden="true"
                            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
                              done
                                ? 'bg-emerald-100 text-emerald-800'
                                : isHighlighted
                                  ? 'bg-blue-700 text-white'
                                  : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {formatMathText(String(lesson.id), notation)}
                          </span>
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                              <span>الدرس {formatMathText(String(lesson.id), notation)}</span>
                              <span aria-hidden="true">·</span>
                              <span className={done ? 'font-bold text-emerald-700' : 'text-slate-500'}>
                                {done ? 'مكتمل' : 'غير مكتمل'}
                              </span>
                              {isHighlighted && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-bold text-blue-700">اضغط لبدء الدرس</span>
                                </>
                              )}
                            </div>
                            <div className="font-display text-base font-bold text-slate-900">
                              {formatMathText(lesson.title, notation)}
                            </div>
                            <p className="text-xs text-slate-600 line-clamp-2 sm:line-clamp-1">
                              {formatMathText(lesson.hookSummary, notation)}
                            </p>
                          </div>
                        </div>

                        <div className="shrink-0">
                          {done ? (
                            <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                          ) : (
                            <ArrowLeft className="h-5 w-5 text-blue-700" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* End-of-Unit Grand Workshop + Combo Test CTA */}
                <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                      <Wrench className="h-4 w-4 text-blue-700" />
                      <span>نهاية الوحدة: الورشة الكبرى واختبار دمج الأدوات</span>
                    </div>
                    <p className="text-xs text-slate-600">
                      {allLessonsDone
                        ? 'أنهيت جميع دروس الوحدة! اربط أدواتها معاً الآن واجتز الاختبار التركيبي.'
                        : 'شاهد كيف تشتغل أدوات هذه الوحدة معاً في مسائل الجامعة بعد إنهاء دروسها (أو جرّبها الآن).'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenUnitWorkshop(activeUnit.id)}
                    className={`min-h-[42px] rounded-xl px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      allLessonsDone
                        ? 'bg-blue-700 text-white hover:bg-blue-800'
                        : 'border border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    افتح الورشة والاختبار التركيبي
                  </button>
                </div>

                {/* Prev / Next Level Footer Controls */}
                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    disabled={!prevUnit}
                    onClick={() => prevUnit && handleSelectUnitNode(prevUnit.id, true)}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      prevUnit
                        ? 'text-slate-700 hover:bg-white hover:text-blue-700 cursor-pointer'
                        : 'text-slate-300 cursor-not-allowed'
                    }`}
                  >
                    <ArrowRight className="h-4 w-4" />
                    <span>{prevUnit ? getLevelLabel(prevUnit.id) : 'المستوى السابق'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={!nextUnit}
                    onClick={() => nextUnit && handleSelectUnitNode(nextUnit.id, true)}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      nextUnit
                        ? 'text-slate-700 hover:bg-white hover:text-blue-700 cursor-pointer'
                        : 'text-slate-300 cursor-not-allowed'
                    }`}
                  >
                    <span>{nextUnit ? getLevelLabel(nextUnit.id) : 'المستوى التالي'}</span>
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })()}
      </section>

      {/* Lesson Entry Choice Modal (3-Question Skip Test vs Direct Lesson Entry) */}
      {selectedLessonModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="lesson-entry-title"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-blue-700">
                الدرس {formatMathText(String(selectedLessonModal.id), notation)}
              </div>
              <h2 id="lesson-entry-title" className="font-display text-xl font-bold text-slate-900">
                {formatMathText(selectedLessonModal.title, notation)}
              </h2>
              <p className="text-sm text-slate-600">
                {formatMathText(selectedLessonModal.hookSummary, notation)}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3">
              <button
                type="button"
                onClick={() => {
                  const id = selectedLessonModal.id;
                  if (!onCloseLessonModal) setInternalModalLessonId(null);
                  onStartLessonSkipGate(id);
                }}
                className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-right hover:border-blue-600 hover:bg-blue-50/50 transition-colors"
              >
                <Zap className="mt-0.5 h-5 w-5 text-amber-600 shrink-0" />
                <div>
                  <div className="text-sm font-bold text-slate-900">{formatMathText('إجراء اختبار سريع (٣ أسئلة للعبور)', notation)}</div>
                  <div className="mt-0.5 text-xs text-slate-600">
                    {formatMathText('إذا أجبت على الـ ٣ أسئلة بنجاح، يُحسب الدرس مكتملاً وتنتقل للدرس التالي مباشرة.', notation)}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  const id = selectedLessonModal.id;
                  if (!onCloseLessonModal) setInternalModalLessonId(null);
                  onEnterLessonDirect(id);
                }}
                className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/60 p-4 text-right hover:border-blue-700 hover:bg-blue-50 transition-colors"
              >
                <BookOpen className="mt-0.5 h-5 w-5 text-blue-700 shrink-0" />
                <div>
                  <div className="text-sm font-bold text-slate-900">الدخول إلى محتوى الدرس مباشرة</div>
                  <div className="mt-0.5 text-xs text-slate-600">
                    قصة الاختراع، التوضيح البصري، المحاكاة التفاعلية، التمارين المتدرجة، والمرسّخ البصري.
                  </div>
                </div>
              </button>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={closeLessonModal}
                className="rounded-lg px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
