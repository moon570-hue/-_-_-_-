import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookCheck,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  Lock,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type {
  ExerciseCategory,
  IllustrativeConceptExample,
  LessonData,
  NotationMode,
  SmartExerciseItem,
} from '../types';
import {
  buildSafeOptionsForExercise,
  CORE_STAGE_CONFIG,
  diagnoseStudentMistake,
  generateAdaptiveSimilarExercise,
  generateExtraExerciseBatch,
  getCoreTenExercisesForLesson,
  getIllustrativeExampleForExercise,
  isExerciseAnswerMatch,
  isExerciseSafeForLesson,
  isIllustrativeExampleSafe,
  normalizeAnswerForLookup,
  TOTAL_CORE_EXERCISES,
} from '../data/lesson1GraduatedExercises';
import { formatMathText, normalizeMathAnswer } from '../utils/notation';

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
  hasChecked: boolean;
  showHint: boolean;
  showFirstStepHint: boolean;
  emptyWarning: boolean;
}

const DEFAULT_INTERACTION: ExerciseInteractionState = {
  selectedAnswer: '',
  status: 'idle',
  checkedAnswer: '',
  hasChecked: false,
  showHint: false,
  showFirstStepHint: false,
  emptyWarning: false,
};

function normalizeServerExercise(
  raw: unknown,
  category: ExerciseCategory,
  difficulty: 'easy' | 'medium',
  fallbackConceptKey: string
): SmartExerciseItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const topicTitle = typeof obj.topicTitle === 'string' ? obj.topicTitle.trim() : '';
  const adaptiveNote = typeof obj.adaptiveNote === 'string' ? obj.adaptiveNote.trim() : undefined;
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
    ...(adaptiveNote ? { adaptiveNote } : {}),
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
  const [similarByParentId, setSimilarByParentId] = useState<Record<string, SmartExerciseItem[]>>(
    {}
  );
  const [activeVariantByParentId, setActiveVariantByParentId] = useState<Record<string, string>>(
    {}
  );
  const [generatingSimilarForId, setGeneratingSimilarForId] = useState<string | null>(null);
  const [exampleByExerciseId, setExampleByExerciseId] = useState<
    Record<string, IllustrativeConceptExample>
  >({});
  const [showExampleByExerciseId, setShowExampleByExerciseId] = useState<Record<string, boolean>>(
    {}
  );
  const [loadingExampleForId, setLoadingExampleForId] = useState<string | null>(null);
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
    setSimilarByParentId({});
    setActiveVariantByParentId({});
    setGeneratingSimilarForId(null);
    setExampleByExerciseId({});
    setShowExampleByExerciseId({});
    setLoadingExampleForId(null);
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

  function getAllExistingPrompts(): Set<string> {
    const allSimilar = Object.values(similarByParentId).flat();
    return new Set(
      [...coreExercises, ...extraExercises, ...allSimilar].map((ex) => ex.prompt.trim())
    );
  }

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

    const correct = isExerciseAnswerMatch(trimmed, lesson.id, ex.acceptableAnswers);

    updateInteraction(ex.id, {
      status: correct ? 'correct' : 'wrong',
      checkedAnswer: trimmed,
      hasChecked: true,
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
    const lookupRaw = normalizeAnswerForLookup(checkedRaw).replace(/[,\u060C\u066C\s]+/g, '');
    const norm = normalizeMathAnswer(lookupRaw);
    if (norm && ex.specificMistakes) {
      for (const m of ex.specificMistakes) {
        if (
          m.wrongValues.some(
            (w) => normalizeMathAnswer(w.replace(/[,\u060C\u066C\s]+/g, '')) === norm
          )
        ) {
          return m.clue;
        }
      }
    }
    return ex.mistakeClue;
  }

  async function handleToggleIllustrativeExample(targetEx: SmartExerciseItem) {
    if (!interactions[targetEx.id]?.hasChecked) return;

    if (exampleByExerciseId[targetEx.id]) {
      setShowExampleByExerciseId((prev) => ({
        ...prev,
        [targetEx.id]: !prev[targetEx.id],
      }));
      return;
    }

    if (loadingExampleForId) return;
    setLoadingExampleForId(targetEx.id);

    try {
      let resolved: IllustrativeConceptExample | null = null;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4500);

      try {
        const res = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            mode: 'exercise-concept-example',
            lessonId: lesson.id,
            lessonTitle: lesson.title,
            syllabusScope: lesson.hookSummary,
            previousLessonsSummary,
            topicTitle: targetEx.topicTitle,
            sourcePrompt: targetEx.prompt,
            forbiddenAnswer: targetEx.displayAnswer,
            isSimilarVariant: Boolean(targetEx.isSimilarVariant),
            adaptiveNote: targetEx.adaptiveNote,
            notation,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          if (
            !data?.fallback &&
            data?.item &&
            isIllustrativeExampleSafe(lesson.id, data.item, targetEx)
          ) {
            resolved = data.item;
          }
        }
      } catch {
        // Silent fallback to grounded illustrative example
      } finally {
        clearTimeout(timeoutId);
      }

      if (!resolved) {
        resolved = getIllustrativeExampleForExercise(lesson, targetEx, previousLessons);
      }

      setExampleByExerciseId((prev) => ({
        ...prev,
        [targetEx.id]: resolved!,
      }));
      setShowExampleByExerciseId((prev) => ({
        ...prev,
        [targetEx.id]: true,
      }));
    } finally {
      setLoadingExampleForId(null);
    }
  }

  async function handleGenerateSimilarExercise(
    parentCardId: string,
    sourceEx: SmartExerciseItem
  ) {
    if (!interactions[sourceEx.id]?.hasChecked) return;
    if (generatingSimilarForId) return;
    setGeneratingSimilarForId(parentCardId);

    const sourceState = interactions[sourceEx.id] ?? DEFAULT_INTERACTION;
    const attemptOutcome: 'idle' | 'correct' | 'wrong' =
      sourceState.status === 'correct'
        ? 'correct'
        : sourceState.status === 'wrong'
          ? 'wrong'
          : 'idle';
    const studentAnswer = sourceState.checkedAnswer || undefined;
    const diagnosis =
      attemptOutcome === 'wrong'
        ? diagnoseStudentMistake(sourceEx, studentAnswer)
        : null;

    const targetDifficulty: 'easy' | 'medium' =
      attemptOutcome === 'correct' ? 'medium' : attemptOutcome === 'wrong' ? 'easy' : sourceEx.difficulty;

    const existingPrompts = getAllExistingPrompts();
    existingPrompts.add(sourceEx.prompt.trim());

    const parentBucketId = parentCardId;

    try {
      let generated: SmartExerciseItem | null = null;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4500);

      try {
        const res = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            mode: 'similar-exercise',
            lessonId: lesson.id,
            lessonTitle: lesson.title,
            syllabusScope: lesson.hookSummary,
            previousLessonsSummary,
            category: sourceEx.category,
            difficulty: targetDifficulty,
            topicTitle: sourceEx.topicTitle,
            sourcePrompt: sourceEx.prompt,
            attemptOutcome,
            studentAnswer,
            correctAnswer: sourceEx.displayAnswer,
            inferredErrorCause: diagnosis?.causeTag,
            notation,
            existingPrompts: Array.from(existingPrompts).slice(-20),
          }),
        });

        if (res.ok) {
          const data = await res.json();
          if (!data?.fallback && data?.item) {
            const normalized = normalizeServerExercise(
              data.item,
              sourceEx.category,
              targetDifficulty,
              sourceEx.conceptKey
            );
            if (
              normalized &&
              isExerciseSafeForLesson(lesson.id, normalized) &&
              !existingPrompts.has(normalized.prompt.trim())
            ) {
              generated = {
                ...normalized,
                isSimilarVariant: true,
                isCore: false,
                parentExerciseId: parentBucketId,
                adaptiveNote:
                  normalized.adaptiveNote ||
                  (attemptOutcome === 'wrong' && diagnosis
                    ? `موجّه لمعالجة: ${diagnosis.causeTag}`
                    : attemptOutcome === 'correct'
                      ? 'تحدٍّ أعلى في المهارة نفسها'
                      : 'سؤال مشابه بصياغة وسياق مختلفين'),
              };
            }
          }
        }
      } catch {
        // Silent fallback to adaptive offline generator
      } finally {
        clearTimeout(timeoutId);
      }

      if (!generated) {
        const offlineSim = generateAdaptiveSimilarExercise(lesson, sourceEx, existingPrompts, {
          attemptOutcome,
          studentAnswer,
        });
        generated = {
          ...offlineSim,
          isSimilarVariant: true,
          isCore: false,
          parentExerciseId: parentBucketId,
        };
      }

      const finalSim: SmartExerciseItem = {
        ...generated,
        id: `sim-${parentBucketId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        options: buildSafeOptionsForExercise(generated),
        howApplied: generated.howApplied ?? generated.ruleUsed,
        whyNeeded: generated.whyNeeded ?? generated.whyCorrect,
        isCore: false,
        isSimilarVariant: true,
        parentExerciseId: parentBucketId,
      };

      setSimilarByParentId((prev) => ({
        ...prev,
        [parentBucketId]: [...(prev[parentBucketId] ?? []), finalSim],
      }));
      setActiveVariantByParentId((prev) => ({
        ...prev,
        [parentBucketId]: finalSim.id,
      }));
      setExpandedId(parentBucketId);
    } finally {
      setGeneratingSimilarForId(null);
    }
  }

  async function handleGenerateMoreBatch() {
    if (generatingExtra) return;
    setGeneratingExtra(true);
    setExtraFeedback(null);

    const existingPrompts = getAllExistingPrompts();
    const targetBatchCount = 3;

    try {
      let batchItems: SmartExerciseItem[] = [];

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5500);
      try {
        const res = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            mode: 'graduated-exercise-batch',
            lessonId: lesson.id,
            lessonTitle: lesson.title,
            syllabusScope: lesson.hookSummary,
            previousLessonsSummary,
            batchCount: targetBatchCount,
            notation,
            existingPrompts: Array.from(existingPrompts).slice(-20),
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (!data?.fallback && Array.isArray(data?.items)) {
            const seenBatchPrompts = new Set(existingPrompts);
            const cycleCats: ExerciseCategory[] = ['graduated', 'cumulative', 'integrative'];
            const validated: SmartExerciseItem[] = [];

            data.items.forEach((rawItem: unknown, idx: number) => {
              const rawObj =
                rawItem && typeof rawItem === 'object'
                  ? (rawItem as Record<string, unknown>)
                  : {};
              const rawCat = rawObj.category;
              const cat: ExerciseCategory =
                rawCat === 'graduated' || rawCat === 'cumulative' || rawCat === 'integrative'
                  ? rawCat
                  : cycleCats[idx % cycleCats.length];
              const diff: 'easy' | 'medium' = rawObj.difficulty === 'easy' ? 'easy' : 'medium';

              const normalized = normalizeServerExercise(
                rawItem,
                cat,
                diff,
                `${cat}-batch-${idx}`
              );
              if (
                normalized &&
                isExerciseSafeForLesson(lesson.id, normalized) &&
                !seenBatchPrompts.has(normalized.prompt.trim())
              ) {
                seenBatchPrompts.add(normalized.prompt.trim());
                validated.push({
                  ...normalized,
                  id: `extra-batch-${cat}-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
                  isCore: false,
                });
              }
            });

            batchItems = validated;
          }
        }
      } catch {
        // Fallback to local batch generator below
      } finally {
        clearTimeout(timeoutId);
      }

      if (batchItems.length < targetBatchCount) {
        const usedWithPartial = new Set(existingPrompts);
        batchItems.forEach((b) => usedWithPartial.add(b.prompt.trim()));
        const missingCount = targetBatchCount - batchItems.length;
        const fallbackBatch = generateExtraExerciseBatch(lesson, usedWithPartial, missingCount);
        batchItems = [...batchItems, ...fallbackBatch];
      }

      if (batchItems.length === 0) {
        setExtraFeedback({
          tone: 'error',
          message: 'تعذر تجهيز دفعة تمارين جديدة الآن. حاول مجدداً.',
        });
        return;
      }

      setExtraExercises((prev) => [...prev, ...batchItems]);
      setExpandedId(batchItems[0].id);
      setExtraFeedback({
        tone: 'info',
        message: `تمت إضافة ${batchItems.length} تمارين تدريبية جديدة ضمن توصيف الدرس (لا تُحتسب ضمن الـ ${totalCoreCount} تمارين الأساسية).`,
      });
    } finally {
      setGeneratingExtra(false);
    }
  }

  function getStageLabelForExercise(ex: SmartExerciseItem): string {
    if (ex.isSimilarVariant) {
      return ex.adaptiveNote || 'سؤال مشابه للتدريب على المهارة نفسها';
    }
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
    const parentState = interactions[ex.id] ?? DEFAULT_INTERACTION;
    const isCompleted = ex.isCore ? Boolean(completedCoreIds[ex.id]) : parentState.status !== 'idle';
    const isSolvedCorrect = Boolean(solvedIds[ex.id]);
    const isGeneratingThisSimilar = generatingSimilarForId === ex.id;

    const similarList = similarByParentId[ex.id] ?? [];
    const activeVariantId = activeVariantByParentId[ex.id] ?? ex.id;
    const activeSimilarIndex = similarList.findIndex((s) => s.id === activeVariantId);
    const activeEx = activeSimilarIndex >= 0 ? similarList[activeSimilarIndex] : ex;
    const activeState = interactions[activeEx.id] ?? DEFAULT_INTERACTION;
    const isInputEmpty = activeState.selectedAnswer.trim().length === 0;
    const isActiveChecked = Boolean(activeState.hasChecked);

    return (
      <div
        key={ex.id}
        className={`rounded-xl border transition-all text-right overflow-hidden ${
          isExpanded
            ? 'border-blue-300 bg-white ring-1 ring-blue-100 shadow-xs'
            : isCompleted
              ? 'border-emerald-200 bg-emerald-50/35 hover:border-emerald-300 hover:bg-emerald-50/55'
              : 'border-slate-200 bg-white hover:border-blue-200 hover:bg-slate-50/70'
        }`}
      >
        {/* Compact Horizontal Rectangle Row Header — Click Anywhere to Open or Collapse */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setExpandedId(isExpanded ? null : ex.id)}
            aria-expanded={isExpanded}
            className="flex min-w-0 flex-1 items-center justify-between gap-3 px-3.5 py-3 sm:px-4 text-right cursor-pointer"
          >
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
                  {similarList.length > 0 && (
                    <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-800 tabular-nums">
                      {formatMathText(`${similarList.length} مشابه`, notation)}
                    </span>
                  )}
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

            {isExpanded ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-slate-700">
                <ChevronUp className="h-3.5 w-3.5 shrink-0" />
                <span>إغلاق</span>
              </span>
            ) : (
              <span className="inline-flex shrink-0 items-center justify-center rounded-lg p-1 text-slate-400">
                <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
              </span>
            )}
          </button>

          {!isExpanded && similarList.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setExpandedId(ex.id);
                setActiveVariantByParentId((prev) => ({
                  ...prev,
                  [ex.id]: similarList[similarList.length - 1].id,
                }));
              }}
              className="hidden sm:inline-flex shrink-0 pl-4 text-[11px] font-bold text-indigo-700 hover:text-indigo-900 underline underline-offset-4 cursor-pointer"
            >
              {formatMathText(`الأسئلة المشابهة (${similarList.length})`, notation)}
            </button>
          )}
        </div>

        {/* Expanded Active Exercise Workspace (Original + Similar Variants Inside Same Card) */}
        <AnimatePresence initial={false}>
          {isExpanded && (
            <motion.div
              key={`body-${ex.id}`}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="overflow-hidden border-t border-slate-100"
            >
              {/* Variant Switcher Inside the Card (الأصل / مشابه ١ / مشابه ٢...) */}
              {similarList.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 bg-slate-50/75 px-3.5 py-2 sm:px-5">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveVariantByParentId((prev) => ({
                        ...prev,
                        [ex.id]: ex.id,
                      }))
                    }
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                      activeEx.id === ex.id
                        ? 'border-blue-600 bg-blue-700 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-blue-200 hover:bg-blue-50/60'
                    }`}
                  >
                    <span>الأصل</span>
                    {parentState.status === 'correct' && (
                      <CheckCircle2
                        className={`h-3 w-3 shrink-0 ${
                          activeEx.id === ex.id ? 'text-emerald-200' : 'text-emerald-600'
                        }`}
                      />
                    )}
                    {parentState.status === 'wrong' && (
                      <XCircle
                        className={`h-3 w-3 shrink-0 ${
                          activeEx.id === ex.id ? 'text-rose-200' : 'text-rose-500'
                        }`}
                      />
                    )}
                  </button>

                  {similarList.map((simItem, sIdx) => {
                    const simState = interactions[simItem.id] ?? DEFAULT_INTERACTION;
                    const isSimActive = activeEx.id === simItem.id;
                    return (
                      <button
                        key={simItem.id}
                        type="button"
                        onClick={() =>
                          setActiveVariantByParentId((prev) => ({
                            ...prev,
                            [ex.id]: simItem.id,
                          }))
                        }
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                          isSimActive
                            ? 'border-indigo-600 bg-indigo-700 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-200 hover:bg-indigo-50/60'
                        }`}
                      >
                        <span>{formatMathText(`مشابه ${sIdx + 1}`, notation)}</span>
                        {simState.status === 'correct' && (
                          <CheckCircle2
                            className={`h-3 w-3 shrink-0 ${
                              isSimActive ? 'text-emerald-200' : 'text-emerald-600'
                            }`}
                          />
                        )}
                        {simState.status === 'wrong' && (
                          <XCircle
                            className={`h-3 w-3 shrink-0 ${
                              isSimActive ? 'text-rose-200' : 'text-rose-500'
                            }`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Internal Bounded Scroll Area so Main List Never Grows or Pushes Other Exercises Down */}
              <div className="max-h-[420px] overflow-y-auto overscroll-contain px-3.5 py-4 sm:px-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-slate-500">
                  <span className="text-blue-700 font-bold">
                    {formatMathText(getStageLabelForExercise(activeEx), notation)}
                  </span>
                  <span className="tabular-nums">
                    {activeSimilarIndex >= 0
                      ? formatMathText(
                          `مشابه ${activeSimilarIndex + 1} من ${similarList.length}`,
                          notation
                        )
                      : ex.isCore
                        ? formatMathText(`تمرين ${displayNumber} من ${totalCoreCount}`, notation)
                        : formatMathText(`تمرين إضافي ${displayNumber}`, notation)}
                  </span>
                </div>

                {/* Problem Statement */}
                <p className="font-display text-sm sm:text-base font-bold leading-relaxed text-slate-900">
                  {formatMathText(activeEx.prompt, notation)}
                </p>

                {/* Direct Text / Number Answer Input */}
                <div className="space-y-1.5">
                  <label
                    htmlFor={`exercise-input-${activeEx.id}`}
                    className="block text-xs font-semibold text-slate-600"
                  >
                    أدخل إجابتك:
                  </label>
                  <input
                    id={`exercise-input-${activeEx.id}`}
                    type="text"
                    dir="rtl"
                    value={activeState.selectedAnswer}
                    onChange={(e) => {
                      updateInteraction(activeEx.id, {
                        selectedAnswer: e.target.value,
                        emptyWarning: false,
                        ...(activeState.status !== 'idle' ? { status: 'idle' } : {}),
                      });
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleCheckAnswer(activeEx);
                      }
                    }}
                    placeholder="اكتب الإجابة هنا"
                    className={`min-h-[46px] w-full rounded-xl border px-4 font-math text-base text-slate-900 placeholder:font-sans placeholder:text-sm placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 ${
                      activeState.status === 'correct'
                        ? 'border-emerald-500 bg-emerald-50/40 focus:border-emerald-600 focus:ring-emerald-600/20'
                        : activeState.status === 'wrong'
                          ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/20'
                          : 'border-slate-300 bg-slate-50/60 focus:border-blue-600 focus:ring-blue-600/20'
                    }`}
                  />
                </div>

                {activeState.emptyWarning && (
                  <p className="text-xs font-semibold text-amber-700">
                    اكتب إجابتك أولاً ثم اضغط على «التحقق من الإجابة».
                  </p>
                )}

                {/* Primary Actions: التحقق من الإجابة + عرض التلميح + اشرح لي بمثال */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={isInputEmpty}
                    onClick={() => handleCheckAnswer(activeEx)}
                    className={`min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors sm:text-sm ${
                      isInputEmpty
                        ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                        : 'bg-blue-700 text-white hover:bg-blue-800 cursor-pointer'
                    }`}
                  >
                    <BookCheck className="h-4 w-4 shrink-0" />
                    <span>التحقق من الإجابة</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      updateInteraction(activeEx.id, {
                        showHint: !activeState.showHint,
                      })
                    }
                    className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold transition-colors cursor-pointer sm:text-sm ${
                      activeState.showHint
                        ? 'border-amber-300 bg-amber-50 text-amber-900'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Lightbulb className="h-4 w-4 text-amber-600 shrink-0" />
                    <span>{activeState.showHint ? 'إخفاء التلميح' : 'عرض التلميح'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={!isActiveChecked || loadingExampleForId === activeEx.id}
                    title={
                      !isActiveChecked
                        ? 'اكتب إجابتك واضغط على «التحقق من الإجابة» أولاً'
                        : undefined
                    }
                    onClick={() => handleToggleIllustrativeExample(activeEx)}
                    className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold transition-colors sm:text-sm ${
                      !isActiveChecked
                        ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                        : loadingExampleForId === activeEx.id
                          ? 'border-sky-200 bg-sky-50 text-sky-700 cursor-wait'
                          : showExampleByExerciseId[activeEx.id]
                            ? 'border-sky-300 bg-sky-50 text-sky-900 cursor-pointer'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-sky-300 hover:bg-sky-50/70 hover:text-sky-900 cursor-pointer'
                    }`}
                  >
                    {!isActiveChecked ? (
                      <Lock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    ) : (
                      <BookOpen
                        className={`h-4 w-4 text-sky-600 shrink-0 ${
                          loadingExampleForId === activeEx.id ? 'animate-pulse' : ''
                        }`}
                      />
                    )}
                    <span>
                      {loadingExampleForId === activeEx.id
                        ? 'جاري تجهيز المثال...'
                        : showExampleByExerciseId[activeEx.id]
                          ? 'إخفاء المثال'
                          : 'اشرح لي بمثال'}
                    </span>
                  </button>
                </div>

                {/* Hint Panel */}
                {activeState.showHint && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/75 px-3.5 py-3 space-y-2 text-xs leading-relaxed text-amber-950">
                    <div>
                      <span className="font-bold">التلميح: </span>
                      <span>{formatMathText(activeEx.initialHint, notation)}</span>
                    </div>

                    {!activeState.showFirstStepHint ? (
                      <button
                        type="button"
                        onClick={() => updateInteraction(activeEx.id, { showFirstStepHint: true })}
                        className="text-[11px] font-bold text-amber-800 underline underline-offset-4 hover:text-amber-950 cursor-pointer"
                      >
                        تلميح إضافي: عرض الخطوة الأولى
                      </button>
                    ) : (
                      <div className="border-t border-amber-200/80 pt-1.5 text-amber-900">
                        <span className="font-bold">الخطوة الأولى: </span>
                        <span>{formatMathText(activeEx.firstStepHint, notation)}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Illustrative Concept Example Panel ("اشرح لي بمثال" — Never Solves Current Exercise) */}
                {showExampleByExerciseId[activeEx.id] && exampleByExerciseId[activeEx.id] && (
                  <div className="rounded-xl border border-sky-200 bg-sky-50/75 px-3.5 py-3 space-y-2.5 text-xs leading-relaxed text-sky-950">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-display font-bold text-sky-900">
                        {formatMathText(exampleByExerciseId[activeEx.id].title, notation)}
                      </span>
                      <span className="rounded-md bg-white/90 px-2 py-0.5 text-[10px] font-bold text-sky-800 border border-sky-200/80">
                        {activeEx.isSimilarVariant
                          ? 'مثال مبسّط للفكرة (على مسألة أخرى)'
                          : 'مثال توضيحي على مسألة أخرى'}
                      </span>
                    </div>

                    <div className="rounded-lg border border-sky-200/70 bg-white/90 px-3 py-2 space-y-1.5">
                      <div>
                        <span className="font-bold text-sky-900">المثال: </span>
                        <span>
                          {formatMathText(
                            exampleByExerciseId[activeEx.id].exampleSituation,
                            notation
                          )}
                        </span>
                      </div>
                      <div>
                        <span className="font-bold text-sky-900">الفكرة: </span>
                        <span>
                          {formatMathText(
                            exampleByExerciseId[activeEx.id].conceptExplanation,
                            notation
                          )}
                        </span>
                      </div>
                    </div>

                    <ol className="list-decimal list-inside space-y-1 text-sky-950 pr-1">
                      {exampleByExerciseId[activeEx.id].stepByStep.map((step, stepIdx) => (
                        <li key={stepIdx}>{formatMathText(step, notation)}</li>
                      ))}
                    </ol>

                    <div className="border-t border-sky-200/80 pt-1.5 font-semibold text-sky-900">
                      <span className="font-bold">الخلاصة: </span>
                      <span>
                        {formatMathText(exampleByExerciseId[activeEx.id].takeaway, notation)}
                      </span>
                    </div>
                  </div>
                )}

                {/* Immediate Verification Feedback & Guidance — Hidden completely until student submits/checks */}
                {activeState.status !== 'idle' && (
                  <div
                    className={`rounded-xl border p-3.5 sm:p-4 space-y-3 ${
                      activeState.status === 'correct'
                        ? 'border-emerald-200 bg-emerald-50/75'
                        : 'border-rose-200 bg-rose-50/75'
                    }`}
                  >
                    {activeState.status === 'correct' ? (
                      <div className="flex items-center gap-2 text-sm font-bold text-emerald-950">
                        <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0" />
                        <span>
                          أحسنت! إجابتك (
                          <span className="font-math">
                            {formatMathText(activeEx.displayAnswer, notation)}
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
                              {formatMathText(activeEx.displayAnswer, notation)}
                            </span>
                            .
                          </span>
                        </div>
                        <div className="rounded-lg border border-rose-200/80 bg-white/90 px-3 py-2 text-xs leading-relaxed text-rose-950">
                          <span className="font-bold text-rose-800">أين حدث الخطأ؟ </span>
                          <span>
                            {formatMathText(
                              getMistakeFeedbackText(activeEx, activeState.checkedAnswer),
                              notation
                            )}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* كيف نستخدم المفهوم + خطوات الحل */}
                    <div className="rounded-lg border border-slate-200/80 bg-white px-3.5 py-2.5 space-y-2 text-xs leading-relaxed text-slate-800">
                      <div>
                        <span className="font-bold text-blue-800">كيف نستخدم المفهوم: </span>
                        <span>{formatMathText(activeEx.howApplied ?? activeEx.ruleUsed, notation)}</span>
                      </div>
                      {activeEx.steps.length > 0 && (
                        <div className="border-t border-slate-100 pt-1.5 space-y-1">
                          <div className="font-bold text-slate-900">خطوات الحل:</div>
                          <ol className="list-decimal list-inside space-y-0.5 text-slate-700">
                            {activeEx.steps.map((step, sIdx) => (
                              <li key={sIdx}>{formatMathText(step, notation)}</li>
                            ))}
                          </ol>
                        </div>
                      )}
                    </div>

                    {/* لماذا نحتاجه */}
                    <div className="rounded-lg border border-slate-200/80 bg-white px-3.5 py-2.5 text-xs leading-relaxed text-slate-800">
                      <span className="font-bold text-emerald-800">لماذا نحتاجه: </span>
                      <span>{formatMathText(activeEx.whyNeeded ?? activeEx.whyCorrect, notation)}</span>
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

        {/* Expanded Bottom Bar Inside Card Container: "سؤال مشابه" (Locked until current question is checked) */}
        {isExpanded && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/60 px-3.5 py-2.5 sm:px-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={!isActiveChecked || Boolean(generatingSimilarForId)}
                title={
                  !isActiveChecked
                    ? 'اكتب إجابتك واضغط على «التحقق من الإجابة» أولاً'
                    : undefined
                }
                onClick={() => handleGenerateSimilarExercise(ex.id, activeEx)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                  !isActiveChecked
                    ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                    : isGeneratingThisSimilar
                      ? 'border-blue-200 bg-blue-50 text-blue-700 cursor-wait'
                      : generatingSimilarForId
                        ? 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50/70 hover:text-blue-800 cursor-pointer'
                }`}
              >
                {!isActiveChecked ? (
                  <Lock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                ) : (
                  <Sparkles
                    className={`h-3.5 w-3.5 shrink-0 ${isGeneratingThisSimilar ? 'animate-pulse' : ''}`}
                  />
                )}
                <span>{isGeneratingThisSimilar ? 'جاري التجهيز...' : 'سؤال مشابه'}</span>
              </button>

              {!isActiveChecked && (
                <span className="text-[11px] font-medium text-slate-500">
                  أجب واضغط «التحقق من الإجابة» لفتح «اشرح لي بمثال» و«سؤال مشابه».
                </span>
              )}
            </div>
          </div>
        )}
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

              <div className="space-y-2.5">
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

      {/* Optional Generated Extra Practice Batch (Excluded from 10 Core Gate) */}
      {extraExercises.length > 0 && (
        <section className="space-y-2.5 border-t border-slate-200 pt-4">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <div className="flex flex-wrap items-baseline gap-2">
              <h3 className="font-display text-xs font-bold text-slate-900 sm:text-sm">
                تمارين تدريبية إضافية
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

          <div className="space-y-2.5">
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

      {/* Group-Level Button Below Exercise Groups: توليد المزيد */}
      <div className="space-y-1.5 pt-1">
        <button
          type="button"
          disabled={generatingExtra}
          onClick={handleGenerateMoreBatch}
          className={`w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold transition-colors ${
            generatingExtra
              ? 'border-slate-200 bg-slate-100 text-slate-500 cursor-wait'
              : 'border-blue-300 bg-blue-50/80 text-blue-900 hover:bg-blue-100 cursor-pointer'
          }`}
        >
          <Sparkles className={`h-4 w-4 shrink-0 ${generatingExtra ? 'animate-pulse' : ''}`} />
          <span>{generatingExtra ? 'جاري توليد مجموعة تمارين...' : 'توليد المزيد'}</span>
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
