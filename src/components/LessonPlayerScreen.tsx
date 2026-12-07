import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  GraduationCap,
  HelpCircle,
  Lock,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type {
  ExerciseItem,
  LessonData,
  NotationMode,
  UserProfile,
} from '../types';
import { REQUIRED_EXERCISES_TO_UNLOCK } from '../data/lesson1GraduatedExercises';
import { ALL_LESSONS } from '../data/unitsData';
import { preloadMajorExamplesForLesson } from '../utils/majorExamplesCache';
import { formatMathText, isMathAnswerCorrect } from '../utils/notation';
import { ConceptSkillsAccordion } from './ConceptSkillsAccordion';
import { ExplorationChalkboard } from './ExplorationChalkboard';
import { GraduatedExercisesTab } from './GraduatedExercisesTab';
import { MajorExamplesTab } from './MajorExamplesTab';
import { MasteryComparisonSim } from './MasteryComparisonSim';
import { VisualAnchorGraphic } from './VisualAnchorGraphic';

interface LessonPlayerScreenProps {
  user: UserProfile;
  lesson: LessonData;
  warmupLesson: LessonData | null;
  initialMode: 'skip-gate' | 'lesson';
  phase?: 'skip-gate' | 'warmup' | 'stations';
  stationIdx?: number;
  onStepChange?: (nextPhase: 'skip-gate' | 'warmup' | 'stations', nextStationIdx: number) => void;
  onCompleteLesson: (lessonId: number) => void;
  onBackToIndex: () => void;
}

type OuterStationKey = 'understanding' | 'mastery' | 'exercises' | 'anchor';

const LESSON_1_STATIONS: { key: OuterStationKey; label: string }[] = [
  { key: 'understanding', label: 'مرحلة الفهم' },
  { key: 'mastery', label: 'الإتقان' },
  { key: 'anchor', label: '3. المرسّخ البصري' },
];

const STANDARD_STATIONS: { key: OuterStationKey; label: string }[] = [
  { key: 'understanding', label: '1. العنوان والملخص' },
  { key: 'mastery', label: '2. قانون المحاضرة الجاف' },
  { key: 'exercises', label: '3. التمارين المتدرجة' },
  { key: 'anchor', label: '4. المرسّخ البصري' },
];

export function LessonPlayerScreen({
  user,
  lesson,
  warmupLesson,
  initialMode,
  phase: controlledPhase,
  stationIdx: controlledStationIdx,
  onStepChange,
  onCompleteLesson,
  onBackToIndex,
}: LessonPlayerScreenProps) {
  const notation = user.notation;

  // Phase: 'skip-gate' | 'warmup' | 'stations'
  const [internalPhase, setInternalPhase] = useState<'skip-gate' | 'warmup' | 'stations'>(() => {
    if (initialMode === 'skip-gate') return 'skip-gate';
    if (warmupLesson) return 'warmup';
    return 'stations';
  });
  const phase = controlledPhase !== undefined ? controlledPhase : internalPhase;

  // Skip Gate state
  const [skipIdx, setSkipIdx] = useState(0);
  const [skipScore, setSkipScore] = useState(0);
  const [skipFailed, setSkipFailed] = useState(false);

  // Warmup state
  const [warmupSelected, setWarmupSelected] = useState<number | null>(null);

  // Stations state
  const stations = lesson.id === 1 ? LESSON_1_STATIONS : STANDARD_STATIONS;
  const maxStationIdx = stations.length - 1;
  const [internalStationIdx, setInternalStationIdx] = useState(0);
  const stationIdx =
    controlledStationIdx !== undefined
      ? Math.max(0, Math.min(maxStationIdx, controlledStationIdx))
      : internalStationIdx;
  const activeStationKey: OuterStationKey = stations[stationIdx]?.key ?? 'understanding';

  function updateLessonStep(nextPhase: 'skip-gate' | 'warmup' | 'stations', nextStationIdx: number) {
    const clampedStation = Math.max(0, Math.min(maxStationIdx, nextStationIdx));
    if (onStepChange) {
      onStepChange(nextPhase, clampedStation);
    }
    if (controlledPhase === undefined) {
      setInternalPhase(nextPhase);
    }
    if (controlledStationIdx === undefined) {
      setInternalStationIdx(clampedStation);
    }
  }
  const [activeSymbolIdx, setActiveSymbolIdx] = useState<number | null>(null);
  const [dryRecallChoice, setDryRecallChoice] = useState<number | null>(null);
  const [masteryTab, setMasteryTab] = useState<'concepts' | 'major' | 'exercises'>('concepts');
  const [maxUnlockedStationIdx, setMaxUnlockedStationIdx] = useState<number>(() => stationIdx);
  const effectiveMaxUnlockedIdx = Math.max(maxUnlockedStationIdx, stationIdx);
  const [masteryExercisesProgress, setMasteryExercisesProgress] = useState({
    solved: 0,
    total: REQUIRED_EXERCISES_TO_UNLOCK,
  });

  const scrollContainerRef = useRef<HTMLElement | null>(null);

  const scrollViewportToTop = useCallback(() => {
    if (typeof window === 'undefined') return;

    const rafId = window.requestAnimationFrame(() => {
      try {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch {
        window.scrollTo(0, 0);
      }

      const scrollingEl = document.scrollingElement;
      if (scrollingEl && scrollingEl !== document.documentElement && scrollingEl.scrollTop > 0) {
        try {
          scrollingEl.scrollTo({ top: 0, behavior: 'smooth' });
        } catch {
          scrollingEl.scrollTop = 0;
        }
      }

      let node: HTMLElement | null = scrollContainerRef.current;
      while (node && node !== document.body && node !== document.documentElement) {
        if (node.scrollTop > 0) {
          try {
            node.scrollTo({ top: 0, behavior: 'smooth' });
          } catch {
            node.scrollTop = 0;
          }
        }
        node = node.parentElement;
      }
    });

    return () => window.cancelAnimationFrame(rafId);
  }, []);

  useEffect(() => {
    return scrollViewportToTop();
  }, [lesson.id, phase, stationIdx, masteryTab, scrollViewportToTop]);

  useEffect(() => {
    if (lesson.id === 1) {
      preloadMajorExamplesForLesson(lesson, user.major, notation);
    }
  }, [lesson, notation, user.major]);

  const handleMasteryExercisesProgress = useCallback((solved: number, total: number) => {
    setMasteryExercisesProgress((prev) =>
      prev.solved === solved && prev.total === total ? prev : { solved, total }
    );
  }, []);

  const previousLessons = useMemo(
    () => ALL_LESSONS.filter((l) => l.id < lesson.id),
    [lesson.id]
  );

  // Gemini AI expansion states
  const [extraExercises, setExtraExercises] = useState<ExerciseItem[]>([]);
  const [exLoading, setExLoading] = useState(false);
  const [exError, setExError] = useState<string | null>(null);

  // Graduated Exercise state
  const allExercises = [...lesson.exercises, ...extraExercises];
  const [exerciseIdx, setExerciseIdx] = useState(0);
  const [answerInput, setAnswerInput] = useState('');
  const [attemptCount, setAttemptCount] = useState(0);
  const [exerciseStatus, setExerciseStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [showSteps, setShowSteps] = useState(false);
  const [passedExercises, setPassedExercises] = useState<Record<string, boolean>>({});

  const currentExercise = allExercises[exerciseIdx];

  function handleSkipAnswer(optIdx: number) {
    const q = lesson.skipQuestions[skipIdx];
    const isCorrect = optIdx === q.correctIndex;
    const nextScore = isCorrect ? skipScore + 1 : skipScore;
    setSkipScore(nextScore);

    if (skipIdx + 1 < lesson.skipQuestions.length) {
      setSkipIdx((i) => i + 1);
    } else if (nextScore === lesson.skipQuestions.length) {
      onCompleteLesson(lesson.id);
    } else {
      setSkipFailed(true);
    }
  }

  function enterStationsFromSkipOrWarmup() {
    updateLessonStep('stations', 0);
  }

  async function handleGenerateMoreExercises() {
    setExLoading(true);
    setExError(null);
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'more-exercises',
          lessonTitle: lesson.title,
          notation,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذر توليد تمارين إضافية');
      const mapped: ExerciseItem[] = (data.items ?? []).map(
        (item: { prompt: string; differenceNote: string; answer: string; steps: string[] }, idx: number) => ({
          id: `ai-${lesson.id}-${Date.now()}-${idx}`,
          prompt: item.prompt,
          differenceNote: item.differenceNote,
          acceptableAnswers: [item.answer],
          displayAnswer: item.answer,
          steps: item.steps ?? [],
        })
      );
      setExtraExercises((prev) => [...prev, ...mapped]);
    } catch (err) {
      setExError(err instanceof Error ? err.message : 'تعذر الاتصال بالخادم');
    } finally {
      setExLoading(false);
    }
  }

  function handleCheckExercise() {
    if (!currentExercise) return;
    const correct = isMathAnswerCorrect(answerInput, currentExercise.acceptableAnswers);
    if (correct) {
      setExerciseStatus('correct');
      setShowSteps(true);
      setPassedExercises((prev) => ({ ...prev, [currentExercise.id]: true }));
    } else {
      const nextAttempts = attemptCount + 1;
      setAttemptCount(nextAttempts);
      setExerciseStatus('wrong');
      if (nextAttempts >= 2) {
        setShowSteps(true);
        setPassedExercises((prev) => ({ ...prev, [currentExercise.id]: true }));
      }
    }
  }

  function selectExerciseIndex(idx: number) {
    setExerciseIdx(idx);
    setAnswerInput('');
    setAttemptCount(0);
    setExerciseStatus('idle');
    setShowSteps(false);
  }

  function appendKeypadToken(token: string) {
    const formatted = formatMathText(token, notation);
    setAnswerInput((prev) => prev + formatted);
  }

  const passedCount = allExercises.filter((ex) => passedExercises[ex.id]).length;

  function getExerciseTierLabel(idx: number) {
    if (idx <= 1) return 'تمهيدي موجّه';
    if (idx <= 3) return 'تطبيق متوسط';
    return 'تحدٍّ متقدّم';
  }

  function renderExercisesWorkspace({
    showStationHeader,
    showAiGenerate,
  }: {
    showStationHeader: boolean;
    showAiGenerate: boolean;
  }) {
    if (!currentExercise) return null;

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            {showStationHeader ? (
              <div className="text-xs font-semibold text-blue-700">
                {formatMathText(`المحطة ${stationIdx + 1} · التمارين المتدرجة بالتغيير البسيط`, notation)}
              </div>
            ) : (
              <div className="text-xs font-semibold text-blue-700">
                تدرّب من الأسهل والأكثر توجيهاً إلى التمارين الأدق ضمن الدرس
              </div>
            )}
            <h2 className="font-display text-xl font-bold text-slate-900">
              {showStationHeader ? 'درّب عينك على التقاط الفرق الدقيق' : 'التمارين المتدرجة'} (
              {formatMathText(`${exerciseIdx + 1} / ${allExercises.length}`, notation)})
            </h2>
          </div>

          {showAiGenerate && (
            <button
              type="button"
              disabled={exLoading}
              onClick={handleGenerateMoreExercises}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-bold text-blue-800 hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-4 w-4" />
              <span>{exLoading ? 'جاري التوليد...' : 'توليد المزيد من التمارين'}</span>
            </button>
          )}
        </div>

        {/* Exercise switcher dots */}
        <div className="flex flex-wrap gap-2">
          {allExercises.map((ex, idx) => (
            <button
              key={ex.id}
              type="button"
              onClick={() => selectExerciseIndex(idx)}
              className={`min-h-[36px] min-w-[36px] rounded-lg px-3 text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                exerciseIdx === idx
                  ? 'bg-blue-700 text-white'
                  : passedExercises[ex.id]
                    ? 'border border-emerald-300 bg-emerald-50 text-emerald-800'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {formatMathText(String(idx + 1), notation)}
            </button>
          ))}
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold text-amber-800">
              ما الجديد هنا؟ {formatMathText(currentExercise.differenceNote, notation)}
            </div>
            <span className="rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-800">
              {getExerciseTierLabel(exerciseIdx)}
            </span>
          </div>

          <div className="font-display text-lg font-bold text-slate-900">
            {formatMathText(currentExercise.prompt, notation)}
          </div>

          <div className="space-y-3">
            <label htmlFor="exercise-answer-input" className="block text-xs font-semibold text-slate-700">
              اكتب إجابتك هنا (بالعربية أو الإنجليزية):
            </label>
            <input
              id="exercise-answer-input"
              type="text"
              value={answerInput}
              onChange={(e) => {
                setAnswerInput(e.target.value);
                if (exerciseStatus !== 'idle') setExerciseStatus('idle');
              }}
              placeholder="أدخل الناتج..."
              className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-4 font-math text-base text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />

            {/* Mini Math Keypad */}
            <div className="flex flex-wrap gap-1.5" aria-label="لوحة رموز رياضية مساعدة">
              {(currentExercise.keypadHints ?? ['0', '1', '2', '3', '-', '/', '^', '{x}']).map((tok) => (
                <button
                  key={tok}
                  type="button"
                  onClick={() => appendKeypadToken(tok)}
                  className="min-h-[38px] min-w-[40px] rounded-lg border border-slate-200 bg-white px-3 font-math text-sm font-bold text-slate-800 hover:bg-slate-100 cursor-pointer"
                >
                  {formatMathText(tok, notation)}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setAnswerInput('')}
                className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                مسح
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleCheckExercise}
              className="min-h-[42px] rounded-xl bg-blue-700 px-5 py-2 text-xs font-bold text-white hover:bg-blue-800 transition-colors cursor-pointer"
            >
              تصحيح الإجابة
            </button>
            <button
              type="button"
              onClick={() => setShowSteps((s) => !s)}
              className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Eye className="h-4 w-4" />
              <span>{showSteps ? 'إخفاء الخطوات' : 'عرض الإجابة والخطوات'}</span>
            </button>
          </div>

          {exerciseStatus === 'correct' && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-bold text-emerald-900">
              <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0" />
              <span>إجابة دقيقة! التقطت الفكرة بنجاح.</span>
            </div>
          )}

          {exerciseStatus === 'wrong' && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-medium text-rose-900">
              <XCircle className="h-5 w-5 text-rose-700 shrink-0" />
              <span>
                {attemptCount >= 2
                  ? 'لا بأس! عرضنا لك خطوات الحل بالأسفل لتتضح الفكرة وتنتقل للتمرين التالي.'
                  : 'قريبة جداً! راجع الإشارة أو التفصيل الذي تغير وجرب مرة ثانية.'}
              </span>
            </div>
          )}

          {showSteps && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
              <div className="text-xs font-bold text-blue-800">
                الإجابة الصحيحة:{' '}
                <span className="font-math">{formatMathText(currentExercise.displayAnswer, notation)}</span>
              </div>
              <ol className="space-y-1 text-xs text-slate-700 list-decimal list-inside">
                {currentExercise.steps.map((st, idx) => (
                  <li key={idx}>{formatMathText(st, notation)}</li>
                ))}
              </ol>
            </div>
          )}
        </div>

        {showAiGenerate && exError && (
          <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-900">
            {exError}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            {coreFiveDone
              ? 'أكملت التمارين الأساسية الخمسة بنجاح!'
              : formatMathText('جرّب حل التمارين من 1 إلى 5 بالتدرّج لاكتشاف الفروق الدقيقة.', notation)}
          </span>
          {exerciseIdx + 1 < allExercises.length && (
            <button
              type="button"
              onClick={() => selectExerciseIndex(exerciseIdx + 1)}
              className="font-bold text-blue-700 hover:underline cursor-pointer"
            >
              التمرين التالي ←
            </button>
          )}
        </div>
      </div>
    );
  }

  function renderQuickRecallPoll() {
    const hasSelected = dryRecallChoice !== null;
    const isCorrectSelection =
      hasSelected && dryRecallChoice === lesson.dryRecallCorrectIndex;
    const correctOptionText =
      lesson.dryRecallOptions[lesson.dryRecallCorrectIndex] ?? '';
    const recallSteps =
      lesson.dryRecallSteps && lesson.dryRecallSteps.length > 0
        ? lesson.dryRecallSteps
        : null;
    const recallWhy = lesson.dryRecallWhyCorrect || lesson.twoLineSolution;

    return (
      <div className="border-t border-slate-100 pt-5 space-y-3 text-right">
        <p className="text-sm font-bold text-slate-900 sm:text-base">
          سؤال سريع لينشط دماغك: {formatMathText(lesson.dryRecallPrompt, notation)}
        </p>

        <div className="space-y-2">
          {lesson.dryRecallOptions.map((opt, idx) => {
            const isCorrectOpt = idx === lesson.dryRecallCorrectIndex;
            const isSelectedOpt = idx === dryRecallChoice;

            let optionStyle =
              'border-slate-200 bg-slate-50 text-slate-800 hover:border-blue-600 hover:bg-blue-50/40';
            if (hasSelected) {
              if (isCorrectOpt) {
                optionStyle = isSelectedOpt
                  ? 'border-emerald-600 bg-emerald-100/80 text-emerald-950 font-bold ring-2 ring-emerald-500/25'
                  : 'border-emerald-500 bg-emerald-50 text-emerald-950 font-bold';
              } else if (isSelectedOpt) {
                optionStyle = 'border-rose-500 bg-rose-50 text-rose-950 font-semibold';
              } else {
                optionStyle = 'border-slate-200 bg-white text-slate-400';
              }
            }

            return (
              <button
                key={idx}
                type="button"
                onClick={() => setDryRecallChoice(idx)}
                className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-right text-sm transition-all cursor-pointer ${optionStyle}`}
              >
                <span>{formatMathText(opt, notation)}</span>
                {hasSelected && isCorrectOpt && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{isSelectedOpt ? 'إجابتك صحيحة' : 'الإجابة الصحيحة'}</span>
                  </span>
                )}
                {hasSelected && isSelectedOpt && !isCorrectOpt && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-bold text-white">
                    <XCircle className="h-3.5 w-3.5" />
                    <span>اختيارك غير صحيح</span>
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {hasSelected && (
          <div
            className={`rounded-xl border p-3.5 sm:p-4 space-y-2.5 text-right ${
              isCorrectSelection
                ? 'border-emerald-300 bg-emerald-50/80 text-emerald-950'
                : 'border-rose-200 bg-rose-50/70 text-slate-900'
            }`}
          >
            <div className="flex items-start gap-2">
              {isCorrectSelection ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
              ) : (
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              )}
              <div className="space-y-1">
                <div
                  className={`text-sm font-bold ${
                    isCorrectSelection ? 'text-emerald-900' : 'text-rose-900'
                  }`}
                >
                  {isCorrectSelection
                    ? 'أحسنت! إجابتك صحيحة.'
                    : 'اختيارك غير صحيح — راجع خطوات الحل أدناه لتصل إلى الإجابة الصحيحة.'}
                </div>
                {!isCorrectSelection && (
                  <div className="text-xs font-bold text-emerald-800 sm:text-sm">
                    الإجابة الصحيحة:{' '}
                    <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-950">
                      {formatMathText(correctOptionText, notation)}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-white/80 bg-white/90 p-3 space-y-2">
              {recallSteps && (
                <div className="space-y-1">
                  <div className="text-xs font-bold text-slate-800">خطوات الحل:</div>
                  <ol className="list-decimal list-inside space-y-1 text-xs leading-relaxed text-slate-800 sm:text-sm">
                    {recallSteps.map((step, i) => (
                      <li key={i}>{formatMathText(step, notation)}</li>
                    ))}
                  </ol>
                </div>
              )}

              <div
                className={`${
                  recallSteps ? 'border-t border-slate-100 pt-2' : ''
                } text-xs leading-relaxed text-slate-700 sm:text-sm`}
              >
                <strong className="text-slate-900">لماذا هذه الإجابة صحيحة؟ </strong>
                {formatMathText(recallWhy, notation)}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ------------------ SKIP GATE VIEW ------------------
  if (phase === 'skip-gate') {
    const q = lesson.skipQuestions[skipIdx];
    return (
      <main ref={scrollContainerRef} className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-6">
        <div className="flex items-center justify-between text-xs font-medium text-slate-500">
          <span>بوابة التخطي السريع · {formatMathText(`${skipIdx + 1} / 3`, notation)}</span>
          <button type="button" onClick={onBackToIndex} className="hover:text-slate-900 underline underline-offset-4">
            العودة للفهرس
          </button>
        </div>

        {skipFailed ? (
          <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 sm:p-8 space-y-4">
            <h1 className="font-display text-xl font-bold text-amber-950">
              أحسنت المحاولة يا {user.name}! هناك نقطة دقيقة تستحق دقيقتين من الفهم البصري.
            </h1>
            <p className="text-sm text-amber-900">
              نتيجتك في التخطي ({formatMathText(`${skipScore} / 3`, notation)}) تعني أن الدخول لمحتوى الدرس سيكشف لك الفكرة بسرعة دون حفظ.
            </p>
            <button
              type="button"
              onClick={() => {
                if (warmupLesson) {
                  updateLessonStep('warmup', 0);
                } else {
                  enterStationsFromSkipOrWarmup();
                }
              }}
              className="min-h-[44px] rounded-xl bg-blue-700 px-6 py-2.5 text-sm font-bold text-white hover:bg-blue-800 transition-colors"
            >
              ادخل لمحتوى الدرس الآن
            </button>
          </section>
        ) : (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-blue-700">تحدي عبور الدرس: {formatMathText(lesson.title, notation)}</div>
              <h1 className="font-display text-xl font-bold text-slate-900">
                {formatMathText(q.prompt, notation)}
              </h1>
            </div>

            <div className="space-y-3">
              {q.options.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSkipAnswer(idx)}
                  className="flex min-h-[48px] w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-right text-sm font-medium text-slate-900 hover:border-blue-600 hover:bg-blue-50 transition-colors"
                >
                  <span>{formatMathText(opt, notation)}</span>
                  <ArrowLeft className="h-4 w-4 text-slate-400" />
                </button>
              ))}
            </div>
          </section>
        )}
      </main>
    );
  }

  // ------------------ WARM-UP REVIEW FROM PREVIOUS LESSON ------------------
  if (phase === 'warmup' && warmupLesson) {
    const wq = warmupLesson.warmupQuestion;
    const isAnswered = warmupSelected !== null;
    const isCorrect = warmupSelected === wq.correctIndex;

    return (
      <main ref={scrollContainerRef} className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-6">
        <div className="flex items-center justify-between text-xs font-medium text-slate-500">
          <span>سؤال مراجعة سريع من الدرس السابق · تنشيط الذاكرة</span>
          <button type="button" onClick={onBackToIndex} className="hover:text-slate-900 underline underline-offset-4">
            العودة للفهرس
          </button>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-blue-700">
              قبل أن نبدأ هذا الدرس ({formatMathText(lesson.title, notation)})
            </p>
            <h1 className="font-display text-xl font-bold text-slate-900">
              {formatMathText(wq.prompt, notation)}
            </h1>
          </div>

          <div className="space-y-2.5">
            {wq.options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                disabled={isAnswered}
                onClick={() => setWarmupSelected(idx)}
                className={`flex min-h-[46px] w-full items-center justify-between rounded-xl border px-4 py-3 text-right text-sm font-medium transition-colors ${
                  !isAnswered
                    ? 'border-slate-200 bg-slate-50 text-slate-900 hover:border-blue-600 hover:bg-blue-50'
                    : idx === wq.correctIndex
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-950 font-bold'
                      : idx === warmupSelected
                        ? 'border-rose-500 bg-rose-50 text-rose-900'
                        : 'border-slate-200 bg-white text-slate-400'
                }`}
              >
                <span>{formatMathText(opt, notation)}</span>
              </button>
            ))}
          </div>

          {isAnswered && (
            <div className="space-y-4">
              {isCorrect ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-950">
                  <div className="flex items-center gap-2 font-bold">
                    <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                    <span>ذاكرتك حاضرة تماماً يا {user.name}!</span>
                  </div>
                  <p className="mt-1 text-xs text-emerald-900">{formatMathText(wq.quickFixNote, notation)}</p>
                </div>
              ) : (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-5 space-y-3">
                  <div className="font-display text-sm font-bold text-amber-950">
                    لا تقلق! تذكّر المرسّخ البصري للدرس السابق ({formatMathText(warmupLesson.visualAnchor.title, notation)}):
                  </div>
                  <p className="text-xs leading-relaxed text-amber-900">
                    {formatMathText(wq.quickFixNote, notation)}
                  </p>
                  <VisualAnchorGraphic type={warmupLesson.visualAnchor.visualType} notation={notation} />
                </div>
              )}

              <button
                type="button"
                onClick={enterStationsFromSkipOrWarmup}
                className="min-h-[46px] inline-flex items-center gap-2 rounded-xl bg-blue-700 px-6 py-2.5 text-sm font-bold text-white hover:bg-blue-800 transition-colors"
              >
                <span>ابدأ الدرس الجديد الآن</span>
                <ArrowLeft className="h-4 w-4" />
              </button>
            </div>
          )}
        </section>
      </main>
    );
  }

  // ------------------ 8 STATIONS LESSON PLAYER ------------------
  const coreFiveDone = lesson.exercises.every((e) => passedExercises[e.id]);

  return (
    <main ref={scrollContainerRef} className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
      {/* Lesson Header & Station Progress Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToIndex}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowRight className="h-4 w-4" />
          <span>العودة للفهرس</span>
        </button>

        <div className="text-xs font-medium text-slate-500 tabular-nums">
          {formatMathText(`الدرس ${lesson.id} · المحطة ${stationIdx + 1} من ${stations.length}`, notation)}
        </div>
      </div>

      {/* Interactive Station Stepper */}
      <div
        className={`flex gap-1.5 overflow-x-auto pb-1 md:grid ${
          lesson.id === 1 ? 'md:grid-cols-3' : 'md:grid-cols-4'
        } md:gap-2 md:overflow-visible md:pb-0`}
        role="tablist"
        aria-label="محطات الدرس"
      >
        {stations.map((station, idx) => {
          const isNotYetUnlocked = idx > effectiveMaxUnlockedIdx;
          const isAnchorGateLocked =
            lesson.id === 1 &&
            station.key === 'anchor' &&
            masteryExercisesProgress.solved < REQUIRED_EXERCISES_TO_UNLOCK;
          const isStationLocked = isNotYetUnlocked || isAnchorGateLocked;
          const isPastUnlocked = !isStationLocked && idx < stationIdx;
          const isFutureUnlocked = !isStationLocked && idx > stationIdx;

          return (
            <button
              key={station.key}
              type="button"
              role="tab"
              aria-selected={stationIdx === idx}
              aria-disabled={isStationLocked}
              disabled={isStationLocked}
              title={
                isStationLocked
                  ? isAnchorGateLocked
                    ? formatMathText(
                        `أكمل التمارين الأساسية الـ ${REQUIRED_EXERCISES_TO_UNLOCK} في «التمارين المتدرجة» أولاً`,
                        notation
                      )
                    : 'اضغط على «المحطة التالية» في الأسفل لفتح هذه المحطة'
                  : undefined
              }
              onClick={() => {
                if (isStationLocked) return;
                updateLessonStep('stations', idx);
              }}
              className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 md:whitespace-normal md:text-center ${
                stationIdx === idx
                  ? 'bg-blue-700 text-white'
                  : isStationLocked
                    ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                    : isPastUnlocked
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100/70 cursor-pointer'
                      : isFutureUnlocked
                        ? 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 cursor-pointer'
                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 cursor-pointer'
              }`}
            >
              {isStationLocked && <Lock className="h-3.5 w-3.5 shrink-0" />}
              <span>{formatMathText(station.label, notation)}</span>
            </button>
          );
        })}
      </div>

      {/* Station Card Content */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
        {/* STATION 1: Scientific Storytelling Title + Hook Summary + 5-Stage Discovery Journey */}
        {activeStationKey === 'understanding' && (
          <div className="space-y-6">
            <div className="text-xs font-semibold text-blue-700">
              {formatMathText(lesson.id === 1 ? 'مرحلة الفهم' : 'المحطة 1 · العنوان والملخص', notation)}
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                {lesson.id !== 1 && (
                  <div className="text-xs font-bold text-slate-500">
                    العنوان العلمي
                  </div>
                )}
                <h1 className="font-display text-2xl font-bold leading-snug text-slate-900 sm:text-3xl">
                  {formatMathText(lesson.scientificTitle, notation)}
                </h1>
              </div>

              <div className="border-r-4 border-blue-600 pr-3.5 py-0.5 space-y-0.5">
                {lesson.id !== 1 && (
                  <div className="text-[11px] font-bold text-blue-700">
                    العنوان القصصي
                  </div>
                )}
                <p className="font-display text-lg font-semibold leading-snug text-blue-900 sm:text-xl">
                  {formatMathText(lesson.storyTitle, notation)}
                </p>
              </div>
            </div>

            <p className="text-base leading-relaxed text-slate-700">
              {formatMathText(lesson.hookSummary, notation)}
            </p>

            {lesson.realWorldScene && (
              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-5 sm:p-6 space-y-4">
                <div className="border-b border-slate-200/80 pb-3">
                  <h2 className="font-display text-base font-bold text-slate-900 sm:text-lg">
                    {lesson.realWorldScene.title}
                  </h2>
                </div>

                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <img
                    src={lesson.realWorldScene.imageSrc}
                    alt={lesson.realWorldScene.imageAlt}
                    referrerPolicy="no-referrer"
                    className="w-full h-auto object-cover"
                  />
                </div>

                <p className="text-base leading-relaxed text-slate-800">
                  {formatMathText(lesson.realWorldScene.caption, notation)}
                </p>

                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm font-medium leading-relaxed text-amber-950">
                  {formatMathText(lesson.realWorldScene.challengeQuestion, notation)}
                </div>
              </div>
            )}

            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-5 sm:p-6 space-y-4">
              <div className="space-y-0.5 border-b border-slate-200/80 pb-3">
                <h2 className="font-display text-base font-bold text-slate-900 sm:text-lg">
                  الرحلة من الواقع إلى الاكتشاف
                </h2>
                <p className="text-xs text-slate-500">
                  كيف انتقلت الفكرة من حاجة واقعية إلى مفهوم رياضي متكامل؟
                </p>
              </div>

              <ol className="space-y-3.5">
                {[
                  {
                    step: '1',
                    label: 'الحياة قبل المشكلة',
                    text: lesson.discoveryJourney.lifeBeforeProblem,
                    accent: 'border-slate-300 bg-white text-slate-700',
                  },
                  {
                    step: '2',
                    label: 'ظهور المشكلة',
                    text: lesson.discoveryJourney.problemEmergence,
                    accent: 'border-amber-300 bg-amber-50 text-amber-800',
                  },
                  {
                    step: '3',
                    label: 'محاولات التعامل معها',
                    text: lesson.discoveryJourney.earlyAttempts,
                    accent: 'border-slate-300 bg-white text-slate-700',
                  },
                  {
                    step: '4',
                    label: 'لحظة الاكتشاف',
                    text: lesson.discoveryJourney.discoveryMoment,
                    accent: 'border-blue-300 bg-blue-50 text-blue-800',
                  },
                  {
                    step: '5',
                    label: 'الوصول إلى المفهوم الرياضي',
                    text: lesson.discoveryJourney.conceptConnection,
                    accent: 'border-emerald-300 bg-emerald-50 text-emerald-800',
                  },
                ].map((stage) => (
                  <li key={stage.step} className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-bold tabular-nums ${stage.accent}`}
                      aria-hidden="true"
                    >
                      {formatMathText(stage.step, notation)}
                    </span>
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold text-slate-900 sm:text-sm">
                        {stage.label}
                      </div>
                      <p className="text-sm leading-relaxed text-slate-700">
                        {formatMathText(stage.text, notation)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}

        {/* STATION 2: Mastery / Dry Professor Blackboard Law */}
        {activeStationKey === 'mastery' && (
          <div className="space-y-6">
            {lesson.id === 1 ? (
              <>
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-blue-700">
                    مرحلة الإتقان
                  </div>

                  {/* Mobile-Friendly 3-Tab Horizontal Switcher (شريط متحرك) */}
                  <div
                    className="rounded-xl border border-slate-200 bg-slate-100 p-1.5"
                    role="tablist"
                    aria-label="أقسام الإتقان"
                  >
                    <div className="flex gap-1.5 overflow-x-auto pb-0.5 sm:grid sm:grid-cols-3 sm:overflow-visible sm:pb-0">
                      {[
                        { id: 'concepts' as const, label: 'المفاهيم والمحاكاة', icon: BookOpen },
                        { id: 'major' as const, label: 'أمثلة من تخصصك', icon: GraduationCap },
                        { id: 'exercises' as const, label: 'التمارين المتدرجة', icon: Sparkles },
                      ].map((tab) => {
                        const Icon = tab.icon;
                        const isActive = masteryTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            onClick={() => setMasteryTab(tab.id)}
                            className={`min-h-[42px] inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-all duration-200 whitespace-nowrap cursor-pointer sm:w-full sm:text-sm ${
                              isActive
                                ? 'bg-blue-700 text-white shadow-xs'
                                : 'text-slate-700 hover:bg-white/80 hover:text-slate-950'
                            }`}
                          >
                            <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-white' : 'text-blue-700'}`} />
                            <span>{tab.label}</span>
                            {tab.id === 'exercises' && (
                              <span
                                className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                                  isActive ? 'bg-blue-600 text-blue-50' : 'bg-white text-slate-600'
                                }`}
                              >
                                {formatMathText(
                                  `${masteryExercisesProgress.solved}/${masteryExercisesProgress.total}`,
                                  notation
                                )}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* TAB 1: المفاهيم والمحاكاة */}
                {masteryTab === 'concepts' && (
                  <div className="space-y-6">
                    <section className="mb-10 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 sm:p-5 space-y-4 text-right">
                      <h2 className="font-display text-xl font-bold text-slate-900">
                        هذا ما كنت تراه على سبورة المدرسة:
                      </h2>

                      <ExplorationChalkboard lesson={lesson} notation={notation} />

                      <p className="pt-1 text-sm font-medium leading-relaxed text-slate-700 sm:text-base">
                        بعد أن عرفت المشكلة التي يحلها الدرس، هل ستظل تراها مجرد رموز على السبورة
                      </p>
                    </section>

                    <MasteryComparisonSim key={lesson.id} lesson={lesson} notation={notation} />

                    <ConceptSkillsAccordion key={`concepts-${lesson.id}`} lesson={lesson} notation={notation} />

                    {/* Quick Retrieval Poll */}
                    {renderQuickRecallPoll()}
                  </div>
                )}

                {/* TAB 2: أمثلة من تخصصك */}
                {masteryTab === 'major' && (
                  <MajorExamplesTab
                    key={`${lesson.id}-${user.major}`}
                    user={user}
                    lesson={lesson}
                    notation={notation}
                    onGoToExercises={() => setMasteryTab('exercises')}
                  />
                )}

                {/* TAB 3: التمارين المتدرجة */}
                <div className={masteryTab === 'exercises' ? 'block' : 'hidden'}>
                  <GraduatedExercisesTab
                    key={`smart-exercises-${lesson.id}`}
                    lesson={lesson}
                    previousLessons={previousLessons}
                    notation={notation}
                    onProgressChange={handleMasteryExercisesProgress}
                  />
                </div>
              </>
            ) : (
              <>
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-blue-700">
                    {formatMathText('المحطة 2 · الصدمة الجافة وتحفيز الاسترجاع', notation)}
                  </div>
                  <h2 className="font-display text-xl font-bold text-slate-900">
                    هذا ما يكتبه الدكتور على سبورة الجامعة:
                  </h2>
                </div>

                {/* Reusable Wooden-Framed Colored-Chalk Exploration Chalkboard */}
                <ExplorationChalkboard lesson={lesson} notation={notation} />

                {/* Interactive Symbol Translator ("Humanizing Notation") — kept for lessons without ConceptSkillsAccordion */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                    <HelpCircle className="h-4 w-4 text-blue-700" />
                    <span>مترجم الرموز — اضغط على أي رمز لتفهم معناه باللغة البشرية:</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {lesson.symbolGlossary.map((item, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveSymbolIdx(activeSymbolIdx === idx ? null : idx)}
                        className={`min-h-[40px] rounded-lg border px-3.5 py-2 font-math text-sm font-bold transition-colors ${
                          activeSymbolIdx === idx
                            ? 'border-blue-700 bg-blue-700 text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-900 hover:bg-slate-100'
                        }`}
                      >
                        {formatMathText(item.symbol, notation)}
                      </button>
                    ))}
                  </div>
                  {activeSymbolIdx !== null && (
                    <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 text-sm text-blue-950">
                      <strong className="font-math">{formatMathText(lesson.symbolGlossary[activeSymbolIdx].symbol, notation)}:</strong>{' '}
                      {formatMathText(lesson.symbolGlossary[activeSymbolIdx].humanMeaning, notation)}
                    </div>
                  )}
                </div>

                {/* Quick Retrieval Poll */}
                {renderQuickRecallPoll()}
              </>
            )}
          </div>
        )}

        {/* GRADUATED EXERCISES STATION (for lessons without the Mastery 3-tab switcher) */}
        {activeStationKey === 'exercises' &&
          renderExercisesWorkspace({ showStationHeader: true, showAiGenerate: true })}

        {/* FINAL VISUAL ANCHOR STATION */}
        {activeStationKey === 'anchor' && (
          <div className="space-y-6">
            <div className="text-xs font-semibold text-blue-700">
              {formatMathText(`المحطة ${stationIdx + 1} · المرسّخ البصري ليلة الامتحان`, notation)}
            </div>
            <div className="space-y-2">
              <h2 className="font-display text-2xl font-bold text-slate-900">
                {formatMathText(lesson.visualAnchor.title, notation)}
              </h2>
              <p className="text-base font-bold text-blue-800">
                {formatMathText(lesson.visualAnchor.mnemonicPhrase, notation)}
              </p>
              <p className="text-sm text-slate-600">
                {formatMathText(lesson.visualAnchor.ruleSummary, notation)}
              </p>
            </div>

            <VisualAnchorGraphic type={lesson.visualAnchor.visualType} notation={notation} />

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs font-medium text-emerald-900">
              يُحفظ هذا المرسّخ البصري تلقائياً في خزنتك لتراجعه في ثوانٍ قبل أي اختبار جامعي.
            </div>
          </div>
        )}

        {/* Bottom Navigation inside Lesson */}
        {(() => {
          const isMasteryGateContext =
            lesson.id === 1 && activeStationKey === 'mastery' && masteryTab === 'exercises';
          const solvedRequired = Math.min(
            masteryExercisesProgress.solved,
            REQUIRED_EXERCISES_TO_UNLOCK
          );
          const isNextStationLocked =
            isMasteryGateContext &&
            masteryExercisesProgress.solved < REQUIRED_EXERCISES_TO_UNLOCK;
          const isMasteryRequirementMet =
            isMasteryGateContext &&
            masteryExercisesProgress.solved >= REQUIRED_EXERCISES_TO_UNLOCK;

          return (
            <div className="border-t border-slate-100 pt-5 space-y-3">
              {isNextStationLocked && (
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-amber-200 bg-amber-50/75 px-3.5 py-2.5 text-xs text-amber-950">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 font-bold">
                      <Lock className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                      <span className="tabular-nums">
                        {formatMathText(
                          `تقدّم التمارين الأساسية: ${solvedRequired} من ${REQUIRED_EXERCISES_TO_UNLOCK} تمارين مكتملة`,
                          notation
                        )}
                      </span>
                    </div>
                    <p className="text-amber-900">
                      {formatMathText(
                        `أكمل الإجابة عن التمارين الـ ${REQUIRED_EXERCISES_TO_UNLOCK} الأساسية (3 تأسيس + 3 تطبيق متوسط + 2 تراكمي + 2 تكاملي) لفتح «المحطة التالية».`,
                        notation
                      )}
                    </p>
                  </div>
                </div>
              )}

              {isMasteryRequirementMet && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 text-xs font-bold text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
                  <span>
                    {formatMathText(
                      `أحسنت! أتممت جميع التمارين الأساسية المطلوبة (${solvedRequired} من ${REQUIRED_EXERCISES_TO_UNLOCK}) وأصبحت «المحطة التالية» متاحة الآن.`,
                      notation
                    )}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={stationIdx === 0}
                  onClick={() => {
                    if (lesson.id === 1 && activeStationKey === 'mastery') {
                      if (masteryTab === 'exercises') {
                        setMasteryTab('major');
                        return;
                      }
                      if (masteryTab === 'major') {
                        setMasteryTab('concepts');
                        return;
                      }
                    }
                    updateLessonStep('stations', Math.max(0, stationIdx - 1));
                  }}
                  className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                    stationIdx === 0
                      ? 'cursor-not-allowed text-slate-300'
                      : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 cursor-pointer'
                  }`}
                >
                  <ArrowRight className="h-4 w-4" />
                  <span>السابق</span>
                </button>

                {stationIdx < maxStationIdx ? (
                  <button
                    type="button"
                    disabled={isNextStationLocked}
                    onClick={() => {
                      if (isNextStationLocked) return;
                      if (lesson.id === 1 && activeStationKey === 'mastery') {
                        if (masteryTab === 'concepts') {
                          setMasteryTab('major');
                          return;
                        }
                        if (masteryTab === 'major') {
                          setMasteryTab('exercises');
                          return;
                        }
                      }
                      const nextIdx = Math.min(maxStationIdx, stationIdx + 1);
                      setMaxUnlockedStationIdx((prev) => Math.max(prev, nextIdx));
                      updateLessonStep('stations', nextIdx);
                    }}
                    className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-xl px-6 py-2 text-sm font-bold transition-colors ${
                      isNextStationLocked
                        ? 'border border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                        : 'bg-blue-700 text-white hover:bg-blue-800 cursor-pointer'
                    }`}
                  >
                    {isNextStationLocked && <Lock className="h-4 w-4 shrink-0" />}
                    <span>المحطة التالية</span>
                    {!isNextStationLocked && <ArrowLeft className="h-4 w-4" />}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onCompleteLesson(lesson.id)}
                    className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-6 py-2 text-sm font-bold text-white hover:bg-emerald-800 transition-colors cursor-pointer"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>إنهاء الدرس وحفظ المرسّخ</span>
                  </button>
                )}
              </div>
            </div>
          );
        })()}
      </section>
    </main>
  );
}

