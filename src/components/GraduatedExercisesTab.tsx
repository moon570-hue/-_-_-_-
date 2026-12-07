import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookCheck,
  CheckCircle2,
  ChevronUp,
  Lightbulb,
  Play,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type {
  ExerciseCategory,
  LessonData,
  NotationMode,
  SmartExerciseItem,
} from '../types';
import {
  buildSafeOptionsForExercise,
  CORE_STAGE_CONFIG,
  generateParametricSimilarExercise,
  getCoreTenExercisesForLesson,
  getFallbackPoolForLesson,
  isExerciseSafeForLesson,
  TOTAL_CORE_EXERCISES,
} from '../data/lesson1GraduatedExercises';
import { formatMathText, isMathAnswerCorrect, normalizeMathAnswer } from '../utils/notation';

interface GraduatedExercisesTabProps {
  lesson: LessonData;
  previousLessons?: LessonData[];
  notation: NotationMode;
  onProgressChange?: (solvedCount: number, totalCount: number) => void;
}

interface ExerciseInteractionState {
  selectedAnswer: string;
  status: 'idle' | 'correct' | 'wrong';
  checkedAnswer: string;
  showHint: boolean;
  showFirstStepHint: boolean;
  emptyWarning: boolean;
}

const DEFAULT_INTERACTION: ExerciseInteractionState = {
  selectedAnswer: '',
  status: 'idle',
  checkedAnswer: '',
  showHint: false,
  showFirstStepHint: false,
  emptyWarning: false,
};

const OPTION_LETTERS = ['أ', 'ب', 'ج', 'د'];

function normalizeServerExercise(
  raw: unknown,
  category: ExerciseCategory,
  difficulty: 'easy' | 'medium',
  fallbackConceptKey: string
): SmartExerciseItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const topicTitle = typeof obj.topicTitle === 'string' ? obj.topicTitle.trim() : '';
  const prompt = typeof obj.prompt === 'string' ? obj.prompt.trim() : '';
  const displayAnswer = typeof obj.displayAnswer === 'string' ? obj.displayAnswer.trim() : '';
  const initialHint = typeof obj.initialHint === 'string' ? obj.initialHint.trim() : '';
  const firstStepHint = typeof obj.firstStepHint === 'string' ? obj.firstStepHint.trim() : '';
  const ruleUsed = typeof obj.ruleUsed === 'string' ? obj.ruleUsed.trim() : '';
  const howApplied = typeof obj.howApplied === 'string' ? obj.howApplied.trim() : ruleUsed;
  const whyCorrect = typeof obj.whyCorrect === 'string' ? obj.whyCorrect.trim() : '';
  const whyNeeded = typeof obj.whyNeeded === 'string' ? obj.whyNeeded.trim() : whyCorrect;
  const mistakeClue = typeof obj.mistakeClue === 'string' ? obj.mistakeClue.trim() : '';
  const steps = Array.isArray(obj.steps)
    ? obj.steps.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
    : [];
  const rawAcceptable = Array.isArray(obj.acceptableAnswers)
    ? obj.acceptableAnswers.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
    : [];
  const rawOptions = Array.isArray(obj.options)
    ? obj.options.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
    : [];

  const acceptableSet = new Set<string>([
    ...rawAcceptable,
    displayAnswer,
    displayAnswer.replace(/,/g, ''),
  ]);
  const acceptableAnswers = Array.from(acceptableSet).filter(Boolean);

  if (
    !topicTitle ||
    !prompt ||
    !displayAnswer ||
    !initialHint ||
    !firstStepHint ||
    !ruleUsed ||
    !whyCorrect ||
    !mistakeClue ||
    steps.length === 0 ||
    acceptableAnswers.length === 0
  ) {
    return null;
  }

  const base: SmartExerciseItem = {
    id: `ai-extra-${category}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    category,
    difficulty,
    topicTitle,
    conceptKey: fallbackConceptKey,
    prompt,
    ...(rawOptions.length === 4 ? { options: rawOptions } : {}),
    acceptableAnswers,
    displayAnswer,
    initialHint,
    firstStepHint,
    ruleUsed,
    howApplied,
    whyNeeded,
    steps,
    whyCorrect,
    mistakeClue,
    isCore: false,
  };

  return {
    ...base,
    options: buildSafeOptionsForExercise(base),
  };
}

export function GraduatedExercisesTab({
  lesson,
  previousLessons = [],
  notation,
  onProgressChange,
}: GraduatedExercisesTabProps) {
  const coreExercises = useMemo(() => getCoreTenExercisesForLesson(lesson), [lesson]);

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [extraExercises, setExtraExercises] = useState<SmartExerciseItem[]>([]);
  const [interactions, setInteractions] = useState<Record<string, ExerciseInteractionState>>({});
  const [completedCoreIds, setCompletedCoreIds] = useState<Record<string, boolean>>({});
  const [solvedIds, setSolvedIds] = useState<Record<string, boolean>>({});
  const [generatingExtra, setGeneratingExtra] = useState(false);
  const [extraFeedback, setExtraFeedback] = useState<{
    tone: 'info' | 'warning' | 'error';
    message: string;
  } | null>(null);

  const prevLessonIdRef = useRef(lesson.id);
  useEffect(() => {
    if (prevLessonIdRef.current === lesson.id) return;
    prevLessonIdRef.current = lesson.id;
    setExpandedId(null);
    setExtraExercises([]);
    setInteractions({});
    setCompletedCoreIds({});
    setSolvedIds({});
    setExtraFeedback(null);
  }, [lesson.id]);

  const coreDoneCount = useMemo(
    () => coreExercises.filter((ex) => Boolean(completedCoreIds[ex.id])).length,
    [coreExercises, completedCoreIds]
  );
  const totalCoreCount = coreExercises.length || TOTAL_CORE_EXERCISES;

  const onProgressChangeRef = useRef(onProgressChange);
  onProgressChangeRef.current = onProgressChange;
  const lastReportedRef = useRef<{ solved: number; total: number } | null>(null);

  useEffect(() => {
    if (!onProgressChangeRef.current) return;
    const last = lastReportedRef.current;
    if (last && last.solved === coreDoneCount && last.total === totalCoreCount) return;
    lastReportedRef.current = { solved: coreDoneCount, total: totalCoreCount };
    onProgressChangeRef.current(coreDoneCount, totalCoreCount);
  }, [coreDoneCount, totalCoreCount]);

  const previousLessonsSummary = useMemo(() => {
    if (previousLessons.length === 0) return '';
    return previousLessons.map((l) => `الدرس ${l.id}: ${l.title} (${l.hookSummary})`).join(' | ');
  }, [previousLessons]);

  const groupedCoreStages = useMemo(() => {
    let offset = 0;
    return CORE_STAGE_CONFIG.map((stage) => {
      const slice = coreExercises.slice(offset, offset + stage.count);
      const startNum = offset + 1;
      offset += stage.count;
      return {
        stage,
        items: slice.map((item, idx) => ({
          item,
          displayNumber: startNum + idx,
        })),
      };
    }).filter((group) => group.items.length > 0);
  }, [coreExercises]);

  function updateInteraction(exerciseId: string, patch: Partial<ExerciseInteractionState>) {
    setInteractions((prev) => ({
      ...prev,
      [exerciseId]: {
        ...(prev[exerciseId] ?? DEFAULT_INTERACTION),
        ...patch,
      },
    }));
  }

  function handleCheckAnswer(ex: SmartExerciseItem) {
    const state = interactions[ex.id] ?? DEFAULT_INTERACTION;
    const trimmed = state.selectedAnswer.trim();
    if (!trimmed) {
      updateInteraction(ex.id, { emptyWarning: true });
      return;
    }

    const commaStripped = lesson.id === 1 ? trimmed.replace(/،|,/g, '') : trimmed;
    const correct =
      isMathAnswerCorrect(trimmed, ex.acceptableAnswers) ||
      isMathAnswerCorrect(commaStripped, ex.acceptableAnswers);

    updateInteraction(ex.id, {
      status: correct ? 'correct' : 'wrong',
      checkedAnswer: trimmed,
      emptyWarning: false,
    });

    if (ex.isCore) {
      setCompletedCoreIds((prev) => (prev[ex.id] ? prev : { ...prev, [ex.id]: true }));
    }

    if (correct) {
      setSolvedIds((prev) => (prev[ex.id] ? prev : { ...prev, [ex.id]: true }));
    }
  }

  function getMistakeFeedbackText(ex: SmartExerciseItem, checkedRaw: string): string {
    const norm = normalizeMathAnswer(checkedRaw);
    if (norm && ex.specificMistakes) {
      for (const m of ex.specificMistakes) {
        if (m.wrongValues.some((w) => normalizeMathAnswer(w) === norm)) {
          return m.clue;
        }
      }
    }
    return ex.mistakeClue;
  }

  async function handleGenerateExtraExercise() {
    if (generatingExtra) return;
    setGeneratingExtra(true);
    setExtraFeedback(null);

    const cycleCategories: ExerciseCategory[] = ['graduated', 'cumulative', 'integrative'];
    const targetCategory = cycleCategories[extraExercises.length % cycleCategories.length];
    const targetDifficulty: 'easy' | 'medium' = extraExercises.length % 3 === 0 ? 'easy' : 'medium';

    const allExisting = [...coreExercises, ...extraExercises];
    const existingPrompts = new Set(allExisting.map((ex) => ex.prompt.trim()));
    const pool = [
      ...getFallbackPoolForLesson(lesson, targetCategory),
      ...getFallbackPoolForLesson(lesson, 'graduated'),
      ...getFallbackPoolForLesson(lesson, 'cumulative'),
      ...getFallbackPoolForLesson(lesson, 'integrative'),
    ];
    const seedExercise =
      pool.find((ex) => ex.category === targetCategory) ??
      coreExercises[extraExercises.length % Math.max(1, coreExercises.length)];

    try {
      let nextItem: SmartExerciseItem | null = null;
      let usedFallback = false;

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4500);
      try {
        const res = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            mode: 'graduated-category-exercise',
            lessonId: lesson.id,
            lessonTitle: lesson.title,
            syllabusScope: lesson.hookSummary,
            previousLessonsSummary,
            category: targetCategory,
            difficulty: targetDifficulty,
            notation,
            existingPrompts: Array.from(existingPrompts).slice(-20),
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (!data?.fallback && data?.item) {
            const normalized = normalizeServerExercise(
              data.item,
              targetCategory,
              targetDifficulty,
              seedExercise?.conceptKey ?? `${targetCategory}-extra`
            );
            if (
              normalized &&
              isExerciseSafeForLesson(lesson.id, normalized) &&
              !existingPrompts.has(normalized.prompt.trim())
            ) {
              nextItem = normalized;
            } else {
              usedFallback = true;
            }
          } else {
            usedFallback = true;
          }
        } else {
          usedFallback = true;
        }
      } catch {
        usedFallback = true;
      } finally {
        clearTimeout(timeoutId);
      }

      if (!nextItem) {
        const unusedFromPool = pool.find((ex) => !existingPrompts.has(ex.prompt.trim()));
        if (unusedFromPool) {
          nextItem = {
            ...unusedFromPool,
            options: buildSafeOptionsForExercise(unusedFromPool),
            howApplied: unusedFromPool.howApplied ?? unusedFromPool.ruleUsed,
            whyNeeded: unusedFromPool.whyNeeded ?? unusedFromPool.whyCorrect,
            isCore: false,
          };
        } else if (seedExercise) {
          nextItem = generateParametricSimilarExercise(lesson, seedExercise, existingPrompts);
        }
      }

      if (!nextItem) {
        setExtraFeedback({
          tone: 'error',
          message: 'تعذر تجهيز تمرين إضافي جديد الآن. حاول مجدداً.',
        });
        return;
      }

      const uniqueExtra: SmartExerciseItem = {
        ...nextItem,
        id: `extra-${targetCategory}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        options: buildSafeOptionsForExercise(nextItem),
        howApplied: nextItem.howApplied ?? nextItem.ruleUsed,
        whyNeeded: nextItem.whyNeeded ?? nextItem.whyCorrect,
        isCore: false,
      };

      setExtraExercises((prev) => [...prev, uniqueExtra]);
      setExpandedId(uniqueExtra.id);
      setExtraFeedback({
        tone: usedFallback ? 'info' : 'info',
        message: `تمت إضافة تمرين إضافي اختياري جديد (لا يُحتسب ضمن الـ ${totalCoreCount} تمارين الأساسية).`,
      });
    } finally {
      setGeneratingExtra(false);
    }
  }

  function getStageLabelForExercise(ex: SmartExerciseItem): string {
    const found = CORE_STAGE_CONFIG.find((s) => s.id === ex.stage);
    if (found) return `${found.title} · ${found.subtitle}`;
    if (ex.category === 'cumulative') return 'التمارين التراكمية · تدريب إضافي';
    if (ex.category === 'integrative') return 'التمارين التكاملية · تدريب إضافي';
    return 'تمرين إضافي اختياري';
  }

  function renderExerciseRowCard(
    ex: SmartExerciseItem,
    displayNumber: number,
    nextExerciseId?: string
  ) {
    const isExpanded = expandedId === ex.id;
    const state = interactions[ex.id] ?? DEFAULT_INTERACTION;
    const isCompleted = ex.isCore ? Boolean(completedCoreIds[ex.id]) : state.status !== 'idle';
    const isSolvedCorrect = Boolean(solvedIds[ex.id]);
    const options = ex.options && ex.options.length > 0 ? ex.options : null;

    return (
      <div
        key={ex.id}
        className={`rounded-xl border transition-all text-right ${
          isExpanded
            ? 'border-blue-300 bg-white ring-1 ring-blue-100 shadow-xs'
            : isCompleted
              ? 'border-emerald-200 bg-emerald-50/35 hover:border-emerald-300 hover:bg-emerald-50/55'
              : 'border-slate-200 bg-white hover:border-blue-200 hover:bg-slate-50/70'
        }`}
      >
        {/* Compact Horizontal Rectangle Row Header */}
        <div className="flex items-center justify-between gap-3 px-3.5 py-3 sm:px-4">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-xs font-bold tabular-nums ${
                isCompleted
                  ? 'border-emerald-300 bg-emerald-100 text-emerald-800'
                  : isExpanded
                    ? 'border-blue-600 bg-blue-700 text-white'
                    : 'border-slate-200 bg-slate-100 text-slate-700'
              }`}
              aria-hidden="true"
            >
              {isCompleted ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-700" />
              ) : (
                formatMathText(String(displayNumber), notation)
              )}
            </span>

            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="truncate font-display text-xs font-bold text-slate-900 sm:text-sm">
                  {formatMathText(ex.topicTitle, notation)}
                </span>
                {isCompleted && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                      isSolvedCorrect
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {isSolvedCorrect ? 'مكتمل' : 'تمت المراجعة'}
                  </span>
                )}
              </div>

              {!isExpanded && (
                <p className="truncate text-xs text-slate-500">
                  {formatMathText(ex.prompt, notation)}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setExpandedId(isExpanded ? null : ex.id)}
            aria-expanded={isExpanded}
            className={`min-h-[36px] inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              isExpanded
                ? 'border border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200'
                : isCompleted
                  ? 'border border-emerald-200 bg-white text-emerald-800 hover:bg-emerald-50'
                  : 'bg-blue-700 text-white hover:bg-blue-800'
            }`}
          >
            {isExpanded ? (
              <>
                <ChevronUp className="h-3.5 w-3.5 shrink-0" />
                <span>إغلاق</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3 shrink-0 fill-current" />
                <span>{isCompleted ? 'مراجعة التمرين' : 'ابدأ التمرين'}</span>
              </>
            )}
          </button>
        </div>

        {/* Expanded Active Exercise Workspace */}
        <AnimatePresence initial={false}>
          {isExpanded && (
            <motion.div
              key={`body-${ex.id}`}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="overflow-hidden"
            >
              <div className="border-t border-slate-100 px-3.5 py-4 sm:px-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-slate-500">
                  <span className="text-blue-700 font-bold">
                    {formatMathText(getStageLabelForExercise(ex), notation)}
                  </span>
                  <span className="tabular-nums">
                    {ex.isCore
                      ? formatMathText(`تمرين ${displayNumber} من ${totalCoreCount}`, notation)
                      : formatMathText(`تمرين إضافي ${displayNumber}`, notation)}
                  </span>
                </div>

                {/* Problem Statement */}
                <p className="font-display text-sm sm:text-base font-bold leading-relaxed text-slate-900">
                  {formatMathText(ex.prompt, notation)}
                </p>

                {/* Interactive Answer Options OR Fallback Text Input */}
                {options ? (
                  <div
                    className="grid grid-cols-1 gap-2 sm:grid-cols-2"
                    role="radiogroup"
                    aria-label="خيارات الإجابة"
                  >
                    {options.map((opt, optIdx) => {
                      const isSelected = state.selectedAnswer === opt;
                      const optCommaStripped =
                        lesson.id === 1 ? opt.replace(/،|,/g, '') : opt;
                      const isCorrectOption =
                        isMathAnswerCorrect(opt, ex.acceptableAnswers) ||
                        isMathAnswerCorrect(optCommaStripped, ex.acceptableAnswers);
                      const isChecked = state.status !== 'idle';

                      let cardCls =
                        'border-slate-200 bg-slate-50/70 text-slate-900 hover:border-blue-400 hover:bg-blue-50/40';
                      if (isChecked) {
                        if (isCorrectOption) {
                          cardCls =
                            'border-emerald-500 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-300 font-bold';
                        } else if (isSelected) {
                          cardCls =
                            'border-rose-400 bg-rose-50 text-rose-950 ring-1 ring-rose-200';
                        } else {
                          cardCls = 'border-slate-200 bg-white text-slate-400';
                        }
                      } else if (isSelected) {
                        cardCls =
                          'border-blue-600 bg-blue-50 text-blue-950 ring-1 ring-blue-300 font-bold';
                      }

                      return (
                        <button
                          key={`${ex.id}-opt-${optIdx}`}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          onClick={() => {
                            updateInteraction(ex.id, {
                              selectedAnswer: opt,
                              emptyWarning: false,
                              ...(state.status !== 'idle' ? { status: 'idle' } : {}),
                            });
                          }}
                          className={`min-h-[46px] flex items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-right text-sm transition-all cursor-pointer ${cardCls}`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-[11px] font-bold ${
                                isSelected
                                  ? 'border-blue-600 bg-blue-700 text-white'
                                  : 'border-slate-300 bg-white text-slate-600'
                              }`}
                            >
                              {OPTION_LETTERS[optIdx] ?? String(optIdx + 1)}
                            </span>
                            <span className="font-math truncate sm:whitespace-normal">
                              {formatMathText(opt, notation)}
                            </span>
                          </div>

                          {isChecked && isCorrectOption && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                          )}
                          {isChecked && isSelected && !isCorrectOption && (
                            <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <label
                      htmlFor={`exercise-input-${ex.id}`}
                      className="block text-xs font-semibold text-slate-600"
                    >
                      أدخل إجابتك:
                    </label>
                    <input
                      id={`exercise-input-${ex.id}`}
                      type="text"
                      value={state.selectedAnswer}
                      onChange={(e) => {
                        updateInteraction(ex.id, {
                          selectedAnswer: e.target.value,
                          emptyWarning: false,
                          ...(state.status !== 'idle' ? { status: 'idle' } : {}),
                        });
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleCheckAnswer(ex);
                        }
                      }}
                      placeholder={
                        ex.inputHint ? formatMathText(ex.inputHint, notation) : 'اكتب الإجابة هنا...'
                      }
                      className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50/60 px-4 font-math text-base text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                  </div>
                )}

                {state.emptyWarning && (
                  <p className="text-xs font-semibold text-amber-700">
                    {options
                      ? 'اختر إحدى الإجابات أولاً ثم اضغط على «التحقق من الإجابة».'
                      : 'اكتب إجابتك أولاً ثم اضغط على «التحقق من الإجابة».'}
                  </p>
                )}

                {/* Primary Actions: التحقق من الإجابة + عرض التلميح */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleCheckAnswer(ex)}
                    className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800 transition-colors cursor-pointer sm:text-sm"
                  >
                    <BookCheck className="h-4 w-4 shrink-0" />
                    <span>التحقق من الإجابة</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      updateInteraction(ex.id, {
                        showHint: !state.showHint,
                      })
                    }
                    className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold transition-colors cursor-pointer sm:text-sm ${
                      state.showHint
                        ? 'border-amber-300 bg-amber-50 text-amber-900'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Lightbulb className="h-4 w-4 text-amber-600 shrink-0" />
                    <span>{state.showHint ? 'إخفاء التلميح' : 'عرض التلميح'}</span>
                  </button>
                </div>

                {/* Hint Panel */}
                {state.showHint && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/75 px-3.5 py-3 space-y-2 text-xs leading-relaxed text-amber-950">
                    <div>
                      <span className="font-bold">التلميح: </span>
                      <span>{formatMathText(ex.initialHint, notation)}</span>
                    </div>

                    {!state.showFirstStepHint ? (
                      <button
                        type="button"
                        onClick={() => updateInteraction(ex.id, { showFirstStepHint: true })}
                        className="text-[11px] font-bold text-amber-800 underline underline-offset-4 hover:text-amber-950 cursor-pointer"
                      >
                        تلميح إضافي: عرض الخطوة الأولى
                      </button>
                    ) : (
                      <div className="border-t border-amber-200/80 pt-1.5 text-amber-900">
                        <span className="font-bold">الخطوة الأولى: </span>
                        <span>{formatMathText(ex.firstStepHint, notation)}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Immediate Verification Feedback & Guidance ("كيف نستخدم المفهوم" + "لماذا نحتاجه") */}
                {state.status !== 'idle' && (
                  <div
                    className={`rounded-xl border p-3.5 sm:p-4 space-y-3 ${
                      state.status === 'correct'
                        ? 'border-emerald-200 bg-emerald-50/75'
                        : 'border-rose-200 bg-rose-50/75'
                    }`}
                  >
                    {state.status === 'correct' ? (
                      <div className="flex items-center gap-2 text-sm font-bold text-emerald-950">
                        <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0" />
                        <span>
                          أحسنت! إجابتك (
                          <span className="font-math">
                            {formatMathText(ex.displayAnswer, notation)}
                          </span>
                          ) صحيحة تماماً.
                        </span>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-sm font-bold text-rose-950">
                          <XCircle className="h-5 w-5 text-rose-700 shrink-0" />
                          <span>
                            إجابتك غير صحيحة هذه المرة — الإجابة الصحيحة هي{' '}
                            <span className="font-math underline underline-offset-4">
                              {formatMathText(ex.displayAnswer, notation)}
                            </span>
                            .
                          </span>
                        </div>
                        <div className="rounded-lg border border-rose-200/80 bg-white/90 px-3 py-2 text-xs leading-relaxed text-rose-950">
                          <span className="font-bold text-rose-800">أين حدث الخطأ؟ </span>
                          <span>
                            {formatMathText(
                              getMistakeFeedbackText(ex, state.checkedAnswer),
                              notation
                            )}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* كيف نستخدم المفهوم + خطوات الحل */}
                    <div className="rounded-lg border border-slate-200/80 bg-white px-3.5 py-2.5 space-y-1.5 text-xs leading-relaxed text-slate-800">
                      <div>
                        <span className="font-bold text-blue-800">كيف نستخدم المفهوم: </span>
                        <span>{formatMathText(ex.howApplied ?? ex.ruleUsed, notation)}</span>
                      </div>
                      {ex.steps.length > 0 && (
                        <ol className="list-decimal list-inside space-y-0.5 border-t border-slate-100 pt-1.5 text-slate-700">
                          {ex.steps.map((step, sIdx) => (
                            <li key={sIdx}>{formatMathText(step, notation)}</li>
                          ))}
                        </ol>
                      )}
                    </div>

                    {/* لماذا نحتاجه */}
                    <div className="rounded-lg border border-slate-200/80 bg-white px-3.5 py-2.5 text-xs leading-relaxed text-slate-800">
                      <span className="font-bold text-emerald-800">لماذا نحتاجه: </span>
                      <span>{formatMathText(ex.whyNeeded ?? ex.whyCorrect, notation)}</span>
                    </div>

                    {nextExerciseId && (
                      <div className="flex justify-end pt-0.5">
                        <button
                          type="button"
                          onClick={() => setExpandedId(nextExerciseId)}
                          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <span>التمرين التالي</span>
                          <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  const progressPct = Math.round((coreDoneCount / Math.max(1, totalCoreCount)) * 100);

  return (
    <div className="space-y-5 text-right">
      {/* Compact Header & Live 0/10 Progress Bar */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/90 px-4 py-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <h2 className="font-display text-sm font-bold text-slate-900 sm:text-base">
              التمارين المتدرجة الأساسية
            </h2>
            <p className="text-xs text-slate-600">
              {formatMathText(
                `أكمل التمارين الـ ${totalCoreCount} الأساسية بالترتيب لفتح «المحطة التالية».`,
                notation
              )}
            </p>
          </div>

          <span
            className={`rounded-lg border px-3 py-1 text-xs font-bold tabular-nums ${
              coreDoneCount >= totalCoreCount
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-blue-200 bg-white text-blue-800'
            }`}
          >
            {formatMathText(`${coreDoneCount}/${totalCoreCount}`, notation)}
          </span>
        </div>

        <div
          className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200"
          role="progressbar"
          aria-valuenow={coreDoneCount}
          aria-valuemin={0}
          aria-valuemax={totalCoreCount}
        >
          <div
            className={`h-full transition-all duration-300 ${
              coreDoneCount >= totalCoreCount ? 'bg-emerald-600' : 'bg-blue-600'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* 10 Core Exercises in 4 Progression Stages (3 + 3 + 2 + 2) */}
      <div className="space-y-5">
        {groupedCoreStages.map(({ stage, items }) => {
          const stageDone = items.filter(({ item }) => Boolean(completedCoreIds[item.id])).length;
          const stageComplete = stageDone >= items.length;

          return (
            <section key={stage.id} className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <div className="flex flex-wrap items-baseline gap-2">
                  <h3 className="font-display text-xs font-bold text-slate-900 sm:text-sm">
                    {stage.title}
                  </h3>
                  <span className="text-[11px] font-medium text-slate-500">
                    ({stage.subtitle})
                  </span>
                </div>

                <span
                  className={`rounded-md px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                    stageComplete
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {formatMathText(`${stageDone}/${items.length}`, notation)}
                </span>
              </div>

              <div className="space-y-2">
                {items.map(({ item, displayNumber }) => {
                  const globalIdx = coreExercises.findIndex((c) => c.id === item.id);
                  const nextCoreId =
                    globalIdx >= 0 && globalIdx + 1 < coreExercises.length
                      ? coreExercises[globalIdx + 1].id
                      : undefined;
                  return renderExerciseRowCard(item, displayNumber, nextCoreId);
                })}
              </div>
            </section>
          );
        })}
      </div>

      {/* Optional Generated Extra Practice Exercises (Excluded from 10 Core Gate) */}
      {extraExercises.length > 0 && (
        <section className="space-y-2.5 border-t border-slate-200 pt-4">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <div className="flex flex-wrap items-baseline gap-2">
              <h3 className="font-display text-xs font-bold text-slate-900 sm:text-sm">
                تمارين إضافية اختيارية
              </h3>
              <span className="text-[11px] text-slate-500">
                {formatMathText(
                  `(لا تُحتسب ضمن الـ ${totalCoreCount} تمارين الأساسية)`,
                  notation
                )}
              </span>
            </div>

            <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-800 tabular-nums">
              {formatMathText(`${extraExercises.length} إضافي`, notation)}
            </span>
          </div>

          <div className="space-y-2">
            {extraExercises.map((ex, idx) => {
              const nextExtraId =
                idx + 1 < extraExercises.length ? extraExercises[idx + 1].id : undefined;
              return renderExerciseRowCard(ex, idx + 1, nextExtraId);
            })}
          </div>
        </section>
      )}

      {/* Generation Feedback */}
      {extraFeedback && (
        <div
          role={extraFeedback.tone === 'error' ? 'alert' : 'status'}
          className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
            extraFeedback.tone === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-900'
              : 'border-blue-200 bg-blue-50/80 text-blue-900'
          }`}
        >
          {formatMathText(extraFeedback.message, notation)}
        </div>
      )}

      {/* Full-Width Rectangular Button Below Core 10: توليد تمارين إضافية */}
      <div className="space-y-1.5 pt-1">
        <button
          type="button"
          disabled={generatingExtra}
          onClick={handleGenerateExtraExercise}
          className={`w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold transition-colors ${
            generatingExtra
              ? 'border-slate-200 bg-slate-100 text-slate-500 cursor-wait'
              : 'border-blue-300 bg-blue-50/80 text-blue-900 hover:bg-blue-100 cursor-pointer'
          }`}
        >
          <Sparkles className={`h-4 w-4 shrink-0 ${generatingExtra ? 'animate-pulse' : ''}`} />
          <span>{generatingExtra ? 'جاري توليد تمرين إضافي...' : 'توليد تمارين إضافية'}</span>
        </button>

        <p className="text-center text-[11px] text-slate-500">
          {formatMathText(
            `للتدريب الاختياري الإضافي فقط — لا يغيّر عدد التمارين الأساسية (${totalCoreCount}/${totalCoreCount}) المطلوبة لفتح المحطة التالية.`,
            notation
          )}
        </p>
      </div>
    </div>
  );
}
