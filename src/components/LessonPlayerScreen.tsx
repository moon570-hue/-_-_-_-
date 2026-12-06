import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  FlaskConical,
  GraduationCap,
  HelpCircle,
  Lightbulb,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type {
  ApplicationItem,
  ExerciseItem,
  LessonData,
  NotationMode,
  UserProfile,
} from '../types';
import { formatMathText, isMathAnswerCorrect } from '../utils/notation';
import { InteractiveSimulation } from './InteractiveSimulation';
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

interface GeneratedExperiment {
  title: string;
  instruction: string;
  observation: string;
}

const STATION_LABELS = [
  '1. العنوان والملخص',
  '2. قانون المحاضرة الجاف',
  '3. مشكلة العلماء القدماء',
  '4. التعريف والتمرين المحلول',
  '5. البرهان والمحاكاة التفاعلية',
  '6. تطبيقات وتخصصك',
  '7. التمارين المتدرجة',
  '8. المرسّخ البصري',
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

  // Stations state (0..7)
  const [internalStationIdx, setInternalStationIdx] = useState(0);
  const stationIdx =
    controlledStationIdx !== undefined
      ? Math.max(0, Math.min(7, controlledStationIdx))
      : internalStationIdx;

  function updateLessonStep(nextPhase: 'skip-gate' | 'warmup' | 'stations', nextStationIdx: number) {
    const clampedStation = Math.max(0, Math.min(7, nextStationIdx));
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

  // Gemini AI expansion states
  const [aiExperiments, setAiExperiments] = useState<GeneratedExperiment[]>([]);
  const [expLoading, setExpLoading] = useState(false);
  const [expError, setExpError] = useState<string | null>(null);

  const [aiMajorApps, setAiMajorApps] = useState<ApplicationItem[]>([]);
  const [appsLoading, setAppsLoading] = useState(false);
  const [appsError, setAppsError] = useState<string | null>(null);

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

  async function handleGenerateMoreExperiments() {
    setExpLoading(true);
    setExpError(null);
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'more-experiments',
          lessonTitle: lesson.title,
          notation,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذر توليد تجارب إضافية');
      setAiExperiments((prev) => [...prev, ...(data.items ?? [])]);
    } catch (err) {
      setExpError(err instanceof Error ? err.message : 'تعذر الاتصال بالخادم');
    } finally {
      setExpLoading(false);
    }
  }

  async function handleGenerateMajorExamples() {
    setAppsLoading(true);
    setAppsError(null);
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'major-examples',
          lessonTitle: lesson.title,
          major: user.major,
          notation,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذر توليد أمثلة من تخصصك');
      setAiMajorApps(data.items ?? []);
    } catch (err) {
      setAppsError(err instanceof Error ? err.message : 'تعذر الاتصال بالخادم');
    } finally {
      setAppsLoading(false);
    }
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

  // ------------------ SKIP GATE VIEW ------------------
  if (phase === 'skip-gate') {
    const q = lesson.skipQuestions[skipIdx];
    return (
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-6">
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
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-6">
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
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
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
          {formatMathText(`الدرس ${lesson.id} · المحطة ${stationIdx + 1} من 8`, notation)}
        </div>
      </div>

      {/* Interactive Station Stepper */}
      <div
        className="flex gap-1.5 overflow-x-auto pb-1 md:grid md:grid-cols-4 md:gap-2 md:overflow-visible md:pb-0"
        role="tablist"
        aria-label="محطات الدرس"
      >
        {STATION_LABELS.map((label, idx) => {
          const displayLabel =
            lesson.id === 1
              ? idx === 0
                ? 'مرحلة الفهم'
                : idx === 1
                  ? 'الإتقان'
                  : label
              : label;
          return (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={stationIdx === idx}
              onClick={() => updateLessonStep('stations', idx)}
              className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 md:whitespace-normal md:text-center ${
                stationIdx === idx
                  ? 'bg-blue-700 text-white'
                  : idx < stationIdx
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {formatMathText(displayLabel, notation)}
            </button>
          );
        })}
      </div>

      {/* Station Card Content */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
        {/* STATION 1: Scientific Storytelling Title + Hook Summary + 5-Stage Discovery Journey */}
        {stationIdx === 0 && (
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

        {/* STATION 2: Dry Professor Blackboard Law + Interactive Symbol Translator */}
        {stationIdx === 1 && (
          <div className="space-y-6">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-blue-700">{formatMathText('المحطة 2 · الصدمة الجافة وتحفيز الاسترجاع', notation)}</div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                هذا ما يكتبه الدكتور على سبورة الجامعة:
              </h2>
            </div>

            {/* Deep Slate Blackboard / Lesson 1 Decimal System Visual Card */}
            {lesson.id === 1 ? (
              <div className="rounded-2xl bg-slate-900 p-4 sm:p-5 text-white space-y-3 text-right">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                  <div className="text-xs font-semibold text-blue-300">
                    النظام العشري الذي توصلنا إليه
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {formatMathText('10 رموز فقط تكتب أي عدد', notation)}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-medium text-slate-300 ml-1">
                    الأرقام:
                  </span>
                  {['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                    <span
                      key={d}
                      className="inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-md border border-slate-700 bg-slate-800/90 font-math text-sm sm:text-base font-bold text-white tabular-nums"
                    >
                      {formatMathText(d, notation)}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-center" dir="ltr">
                  {[
                    {
                      place: 'الألوف',
                      digit: '5',
                      value: '5,000',
                      border: 'border-violet-400/35 bg-violet-500/10',
                      label: 'text-violet-300',
                      valColor: 'text-violet-200',
                    },
                    {
                      place: 'المئات',
                      digit: '5',
                      value: '500',
                      border: 'border-blue-400/35 bg-blue-500/10',
                      label: 'text-blue-300',
                      valColor: 'text-blue-200',
                    },
                    {
                      place: 'العشرات',
                      digit: '5',
                      value: '50',
                      border: 'border-emerald-400/35 bg-emerald-500/10',
                      label: 'text-emerald-300',
                      valColor: 'text-emerald-200',
                    },
                    {
                      place: 'الآحاد',
                      digit: '5',
                      value: '5',
                      border: 'border-amber-400/35 bg-amber-500/10',
                      label: 'text-amber-300',
                      valColor: 'text-amber-200',
                    },
                  ].map((col) => (
                    <div key={col.place} className={`rounded-xl border px-2 py-2 space-y-0.5 ${col.border}`}>
                      <div className={`text-[11px] font-semibold ${col.label}`}>{col.place}</div>
                      <div className="font-math text-lg font-bold text-white tabular-nums">
                        {formatMathText(col.digit, notation)}
                      </div>
                      <div className={`text-[11px] font-medium tabular-nums ${col.valColor}`} dir="rtl">
                        {formatMathText(`قيمته: ${col.value}`, notation)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl bg-slate-900 p-6 sm:p-8 text-center text-white space-y-2">
                <div className="text-xs text-slate-400">{formatMathText(lesson.drySubtitle, notation)}</div>
                <div className="font-math text-2xl font-bold tracking-wide text-white sm:text-3xl" dir="ltr">
                  {formatMathText(lesson.dryLaw, notation)}
                </div>
              </div>
            )}

            {lesson.id === 1 && (
              <>
                <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 sm:p-5 space-y-1.5 text-right">
                  <h3 className="font-display text-sm font-bold text-blue-950 sm:text-base">
                    ثانياً: إعادة النظر في القانون
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-800 sm:text-base">
                    نظرتك إلى القانون: بعد أن عرفت المشكلة التي يحلها الدرس، هل ستظل تراها مجرد رموز على السبورة؟
                  </p>
                </div>

                <Lesson1TallyVsDecimalSim notation={notation} />
              </>
            )}

            {/* Interactive Symbol Translator ("Humanizing Notation") */}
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
            <div className="border-t border-slate-100 pt-5 space-y-3">
              <p className="text-sm font-bold text-slate-900">
                سؤال سريع لينشط دماغك: {formatMathText(lesson.dryRecallPrompt, notation)}
              </p>
              <div className="space-y-2">
                {lesson.dryRecallOptions.map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setDryRecallChoice(idx)}
                    className={`flex min-h-[44px] w-full items-center justify-between rounded-xl border px-4 py-2.5 text-right text-sm transition-colors ${
                      dryRecallChoice === null
                        ? 'border-slate-200 bg-slate-50 text-slate-800 hover:border-blue-600'
                        : idx === lesson.dryRecallCorrectIndex
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-950 font-bold'
                          : idx === dryRecallChoice
                            ? 'border-amber-500 bg-amber-50 text-amber-950'
                            : 'border-slate-200 bg-white text-slate-400'
                    }`}
                  >
                    <span>{formatMathText(opt, notation)}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* STATION 3: Ancient Scientists' Problem + 2-Line Solution */}
        {stationIdx === 2 && (
          <div className="space-y-6">
            <div className="text-xs font-semibold text-blue-700">{formatMathText('المحطة 3 · لماذا اخترعه الإنسان؟', notation)}</div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              المشكلة التي حيرت العلماء القدماء
            </h2>
            <p className="text-base leading-relaxed text-slate-700">
              {formatMathText(lesson.scientistProblem, notation)}
            </p>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-bold text-emerald-900">
                <Lightbulb className="h-5 w-5 text-emerald-700 shrink-0" />
                <span>الحل العبقري في سطرين:</span>
              </div>
              <p className="text-base font-medium leading-relaxed text-emerald-950">
                {formatMathText(lesson.twoLineSolution, notation)}
              </p>
            </div>
          </div>
        )}

        {/* STATION 4: Simple Definition + Mechanism + Worked Example */}
        {stationIdx === 3 && (
          <div className="space-y-6">
            <div className="text-xs font-semibold text-blue-700">{formatMathText('المحطة 4 · التعريف البسيط والتمرين المحلول', notation)}</div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              كيف يعمل هذا القانون بلغة بشرية؟
            </h2>
            <p className="text-base leading-relaxed text-slate-800">
              {formatMathText(lesson.simpleDefinition, notation)}
            </p>

            <div className="space-y-2">
              <h3 className="text-sm font-bold text-slate-900">آلية العمل خطوة بخطوة:</h3>
              <ul className="space-y-2 text-sm text-slate-700 list-disc list-inside">
                {lesson.mechanismPoints.map((pt, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {formatMathText(pt, notation)}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-3">
              <div className="text-xs font-bold text-blue-800">تمرين محلول:</div>
              <div className="font-display text-base font-bold text-slate-900">
                {formatMathText(lesson.workedExample.problem, notation)}
              </div>
              <ol className="space-y-1.5 text-sm text-slate-700 list-decimal list-inside">
                {lesson.workedExample.steps.map((s, idx) => (
                  <li key={idx}>{formatMathText(s, notation)}</li>
                ))}
              </ol>
              <div className="pt-2 border-t border-slate-200 font-math text-sm font-bold text-emerald-800">
                الناتج النهائي: {formatMathText(lesson.workedExample.finalAnswer, notation)}
              </div>
            </div>
          </div>
        )}

        {/* STATION 5: Scientists' Proof + Interactive Slider Simulation + AI More Experiments */}
        {stationIdx === 4 && (
          <div className="space-y-6">
            <div className="text-xs font-semibold text-blue-700">{formatMathText('المحطة 5 · برهان العلماء وجرّبها بنفسك', notation)}</div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              كيف أثبت العلماء صحة الفكرة وما معنى رموزها؟
            </h2>
            <p className="text-sm leading-relaxed text-slate-700">
              {formatMathText(lesson.proofExplanation, notation)}
            </p>

            <div className="flex flex-wrap gap-2">
              {lesson.proofSymbols.map((ps, idx) => (
                <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                  <span className="font-math font-bold text-slate-900">{formatMathText(ps.symbol, notation)}</span>
                  <span className="mx-1.5 text-slate-400">·</span>
                  <span className="text-slate-600">{formatMathText(ps.humanMeaning, notation)}</span>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-100 pt-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    محاكاة تفاعلية (جرّبها بنفسك)
                  </h3>
                  <p className="text-xs text-slate-600">{formatMathText(lesson.simulationPrompt, notation)}</p>
                </div>
                <button
                  type="button"
                  disabled={expLoading}
                  onClick={handleGenerateMoreExperiments}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-bold text-blue-800 hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0"
                >
                  <FlaskConical className="h-4 w-4" />
                  <span>{expLoading ? 'جاري التوليد...' : 'توليد المزيد من التجارب'}</span>
                </button>
              </div>

              <InteractiveSimulation simulationId={lesson.simulationId} notation={notation} />

              {expError && (
                <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-900">
                  {expError}
                </p>
              )}

              {aiExperiments.length > 0 && (
                <div className="space-y-3 pt-2">
                  <h4 className="text-xs font-bold text-slate-700">تجارب إضافية مقترحة لك:</h4>
                  {aiExperiments.map((exp, idx) => (
                    <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
                      <div className="text-sm font-bold text-slate-900">{formatMathText(exp.title, notation)}</div>
                      <p className="text-xs text-slate-700">{formatMathText(exp.instruction, notation)}</p>
                      <p className="text-xs font-semibold text-emerald-800">الملاحظة: {formatMathText(exp.observation, notation)}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* STATION 6: Real-World & Major-Specific Applications */}
        {stationIdx === 5 && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-blue-700">{formatMathText('المحطة 6 · أين يعيش هذا القانون؟', notation)}</div>
                <h2 className="font-display text-2xl font-bold text-slate-900">
                  تطبيقات في الحياة والتكنولوجيا وتخصصك
                </h2>
              </div>

              <button
                type="button"
                disabled={appsLoading}
                onClick={handleGenerateMajorExamples}
                className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
              >
                <GraduationCap className="h-4 w-4" />
                <span>{appsLoading ? 'جاري التخصيص...' : `توليد أمثلة من تخصصي (${user.major})`}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {lesson.applications.map((app, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 space-y-2">
                  <div className="text-xs font-semibold text-blue-700">{formatMathText(app.context, notation)}</div>
                  <h3 className="font-display text-base font-bold text-slate-900">{formatMathText(app.title, notation)}</h3>
                  <p className="text-sm leading-relaxed text-slate-600">{formatMathText(app.explanation, notation)}</p>
                </div>
              ))}
            </div>

            {appsError && (
              <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-900">
                {appsError}
              </p>
            )}

            {aiMajorApps.length > 0 && (
              <div className="space-y-3 border-t border-slate-100 pt-5">
                <h3 className="text-sm font-bold text-slate-900">أمثلة مخصصة لتخصص {user.major}:</h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {aiMajorApps.map((app, idx) => (
                    <div key={idx} className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-1.5">
                      <div className="text-xs font-semibold text-emerald-800">{formatMathText(app.context, notation)}</div>
                      <div className="text-sm font-bold text-slate-900">{formatMathText(app.title, notation)}</div>
                      <p className="text-xs leading-relaxed text-slate-700">{formatMathText(app.explanation, notation)}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* STATION 7: Graduated Variation-Theory Exercises + Math Keypad */}
        {stationIdx === 6 && currentExercise && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-blue-700">{formatMathText('المحطة 7 · التمارين المتدرجة بالتغيير البسيط', notation)}</div>
                <h2 className="font-display text-xl font-bold text-slate-900">
                  درّب عينك على التقاط الفرق الدقيق ({formatMathText(`${exerciseIdx + 1} / ${allExercises.length}`, notation)})
                </h2>
              </div>

              <button
                type="button"
                disabled={exLoading}
                onClick={handleGenerateMoreExercises}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-bold text-blue-800 hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0"
              >
                <Sparkles className="h-4 w-4" />
                <span>{exLoading ? 'جاري التوليد...' : 'توليد المزيد من التمارين'}</span>
              </button>
            </div>

            {/* Exercise switcher dots */}
            <div className="flex flex-wrap gap-2">
              {allExercises.map((ex, idx) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => selectExerciseIndex(idx)}
                  className={`min-h-[36px] min-w-[36px] rounded-lg px-3 text-xs font-bold tabular-nums transition-colors ${
                    exerciseIdx === idx
                      ? 'bg-blue-700 text-white'
                      : passedExercises[ex.id]
                        ? 'border border-emerald-300 bg-emerald-50 text-emerald-800'
                        : 'border border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                >
                  {formatMathText(String(idx + 1), notation)}
                </button>
              ))}
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 space-y-4">
              <div className="text-xs font-semibold text-amber-800">
                ما الجديد هنا؟ {formatMathText(currentExercise.differenceNote, notation)}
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
                      className="min-h-[38px] min-w-[40px] rounded-lg border border-slate-200 bg-white px-3 font-math text-sm font-bold text-slate-800 hover:bg-slate-100"
                    >
                      {formatMathText(tok, notation)}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setAnswerInput('')}
                    className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                  >
                    مسح
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleCheckExercise}
                  className="min-h-[42px] rounded-xl bg-blue-700 px-5 py-2 text-xs font-bold text-white hover:bg-blue-800 transition-colors"
                >
                  تصحيح الإجابة
                </button>
                <button
                  type="button"
                  onClick={() => setShowSteps((s) => !s)}
                  className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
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
                    الإجابة الصحيحة: <span className="font-math">{formatMathText(currentExercise.displayAnswer, notation)}</span>
                  </div>
                  <ol className="space-y-1 text-xs text-slate-700 list-decimal list-inside">
                    {currentExercise.steps.map((st, idx) => (
                      <li key={idx}>{formatMathText(st, notation)}</li>
                    ))}
                  </ol>
                </div>
              )}
            </div>

            {exError && (
              <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-900">
                {exError}
              </p>
            )}

            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>
                {coreFiveDone
                  ? 'أكملت التمارين الأساسية الخمسة! يمكنك الانتقال للمرسّخ البصري.'
                  : formatMathText('جرّب حل التمارين من 1 إلى 5 لاكتشاف الفروق الدقيقة.', notation)}
              </span>
              {exerciseIdx + 1 < allExercises.length && (
                <button
                  type="button"
                  onClick={() => selectExerciseIndex(exerciseIdx + 1)}
                  className="font-bold text-blue-700 hover:underline"
                >
                  التمرين التالي ←
                </button>
              )}
            </div>
          </div>
        )}

        {/* STATION 8: Final Visual Anchor */}
        {stationIdx === 7 && (
          <div className="space-y-6">
            <div className="text-xs font-semibold text-blue-700">{formatMathText('المحطة 8 · المرسّخ البصري ليلة الامتحان', notation)}</div>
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
        <div className="flex items-center justify-between border-t border-slate-100 pt-5">
          <button
            type="button"
            disabled={stationIdx === 0}
            onClick={() => updateLessonStep('stations', Math.max(0, stationIdx - 1))}
            className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
              stationIdx === 0
                ? 'cursor-not-allowed text-slate-300'
                : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
            }`}
          >
            <ArrowRight className="h-4 w-4" />
            <span>السابق</span>
          </button>

          {stationIdx < 7 ? (
            <button
              type="button"
              onClick={() => updateLessonStep('stations', Math.min(7, stationIdx + 1))}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-6 py-2 text-sm font-bold text-white hover:bg-blue-800 transition-colors"
            >
              <span>المحطة التالية</span>
              <ArrowLeft className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onCompleteLesson(lesson.id)}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-6 py-2 text-sm font-bold text-white hover:bg-emerald-800 transition-colors"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>إنهاء الدرس وحفظ المرسّخ</span>
            </button>
          )}
        </div>
      </section>
    </main>
  );
}

function Lesson1TallyVsDecimalSim({ notation }: { notation: NotationMode }) {
  const [selectedNumber, setSelectedNumber] = useState(24);

  const hundreds = Math.floor(selectedNumber / 100);
  const tens = Math.floor((selectedNumber % 100) / 10);
  const ones = selectedNumber % 10;

  const placeColumns: Array<{
    key: string;
    label: string;
    digit: number;
    valueText: string;
    accentClass: string;
    labelClass: string;
    digitClass: string;
    valueClass: string;
  }> = [];

  if (selectedNumber >= 100) {
    placeColumns.push({
      key: 'hundreds',
      label: 'المئات',
      digit: hundreds,
      valueText: `قيمتها ${hundreds * 100}`,
      accentClass: 'border-blue-200 bg-blue-50/80',
      labelClass: 'text-blue-800',
      digitClass: 'text-blue-950',
      valueClass: 'text-blue-700',
    });
  }

  if (selectedNumber >= 10) {
    placeColumns.push({
      key: 'tens',
      label: 'العشرات',
      digit: tens,
      valueText: tens === 0 ? 'تحفظ الخانة الفارغة' : `قيمتها ${tens * 10}`,
      accentClass: 'border-emerald-200 bg-emerald-50/80',
      labelClass: 'text-emerald-800',
      digitClass: 'text-emerald-950',
      valueClass: 'text-emerald-700',
    });
  }

  placeColumns.push({
    key: 'ones',
    label: 'الآحاد',
    digit: ones,
    valueText: ones === 0 ? 'تحفظ الخانة الفارغة' : `قيمتها ${ones}`,
    accentClass: 'border-amber-200 bg-amber-50/80',
    labelClass: 'text-amber-800',
    digitClass: 'text-amber-950',
    valueClass: 'text-amber-700',
  });

  const placeBreakdownParts: string[] = [];
  if (selectedNumber >= 100) {
    placeBreakdownParts.push(`${hundreds} مئات`);
  }
  if (selectedNumber >= 10) {
    placeBreakdownParts.push(`${tens} عشرات`);
  }
  placeBreakdownParts.push(`${ones} آحاد`);
  const placeBreakdownLine = placeBreakdownParts.join(' + ');

  const marksDensityClass =
    selectedNumber <= 20
      ? 'text-lg gap-x-1.5 gap-y-1.5 leading-snug'
      : selectedNumber <= 75
        ? 'text-base gap-x-1 gap-y-1 leading-tight'
        : 'text-xs gap-x-0.5 gap-y-0.5 leading-none';

  const tallyObservation =
    selectedNumber <= 12
      ? 'عدد قليل من العلامات يمكن تمييزه وعدّه بنظرة واحدة.'
      : selectedNumber <= 60
        ? 'تبدأ الخطوط بالتزاحم، فتحتاج إلى عدّها واحدةً تلو الأخرى لمعرفة الكمية.'
        : 'كثافة عالية من الخطوط المتشابهة؛ يصعب عدّها أو تمييزها بسرعة بنظرة خاطفة.';

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 sm:p-5 space-y-4 text-right">
      <h3 className="font-display text-sm font-bold text-slate-900 sm:text-base">
        ثالثاً: المحاكاة التفاعلية
      </h3>

      {/* Top control block */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="l1-number-sim-slider"
            className="text-sm font-bold text-slate-900"
          >
            جرّب بنفسك: كيف نسجل العدد؟
          </label>
          <span
            className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1 font-math text-lg font-bold text-blue-900 tabular-nums"
            dir="ltr"
          >
            {formatMathText(String(selectedNumber), notation)}
          </span>
        </div>

        <input
          id="l1-number-sim-slider"
          type="range"
          min={1}
          max={250}
          step={1}
          value={selectedNumber}
          onChange={(e) => setSelectedNumber(Number(e.target.value))}
          className="math-slider w-full cursor-pointer"
        />

        <div className="flex items-center justify-between text-xs font-medium text-slate-500 tabular-nums">
          <span>{formatMathText('1', notation)}</span>
          <span>{formatMathText('250', notation)}</span>
        </div>
      </div>

      {/* Two comparison cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Card 1: Tally Marks System */}
        <div className="rounded-xl border border-amber-200 bg-white p-4 flex flex-col justify-between space-y-3">
          <div className="space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-0.5">
                <h4 className="font-display text-sm font-bold text-amber-950">
                  نظام الخطوط
                </h4>
                <div className="text-[11px] font-medium text-amber-800/85">
                  علامة لكل وحدة
                </div>
              </div>
              <span className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-900 tabular-nums">
                {formatMathText(`${selectedNumber} علامة`, notation)}
              </span>
            </div>

            <div
              className={`blueprint-grid rounded-lg border border-amber-200/80 p-3 min-h-[144px] max-h-[190px] overflow-y-auto flex flex-wrap content-start font-math font-bold text-amber-900 select-none ${marksDensityClass}`}
              aria-label={formatMathText(`${selectedNumber} علامة`, notation)}
            >
              {Array.from({ length: selectedNumber }, (_, idx) => (
                <span key={idx} aria-hidden="true" className="inline-block">
                  |
                </span>
              ))}
            </div>
          </div>

          <p className="text-xs leading-relaxed text-amber-900/90">
            {tallyObservation}
          </p>
        </div>

        {/* Card 2: Decimal Place-Value System */}
        <div className="rounded-xl border border-blue-200 bg-white p-4 flex flex-col justify-between space-y-3">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-display text-sm font-bold text-blue-950">
                نظام العد
              </h4>
              <span className="rounded-md border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
                {formatMathText('10 رموز (0–9)', notation)}
              </span>
            </div>

            <div className="rounded-lg border border-blue-100 bg-blue-50/50 p-3 text-center space-y-1">
              <div className="text-xs font-semibold text-blue-800">
                تمثيل العدد بالرموز
              </div>
              <div
                className="font-math text-3xl font-bold tracking-wider text-slate-900 tabular-nums"
                dir="ltr"
              >
                {formatMathText(String(selectedNumber), notation)}
              </div>
            </div>

            <div className="space-y-2">
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-center text-xs font-bold text-slate-800 sm:text-sm">
                {formatMathText(placeBreakdownLine, notation)}
              </div>

              <div
                className={`grid gap-2 text-center ${
                  placeColumns.length === 3
                    ? 'grid-cols-3'
                    : placeColumns.length === 2
                      ? 'grid-cols-2'
                      : 'grid-cols-1'
                }`}
                dir="ltr"
              >
                {placeColumns.map((col) => (
                  <div
                    key={col.key}
                    className={`rounded-lg border p-2.5 ${col.accentClass}`}
                  >
                    <div className={`text-[11px] font-semibold ${col.labelClass}`}>
                      {col.label}
                    </div>
                    <div className={`mt-0.5 font-math text-xl font-bold tabular-nums ${col.digitClass}`}>
                      {formatMathText(String(col.digit), notation)}
                    </div>
                    <div className={`mt-0.5 text-[11px] font-medium ${col.valueClass}`} dir="rtl">
                      {formatMathText(col.valueText, notation)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-blue-900/90">
            {formatMathText(
              `رموز معدودة ومكان كل رمز يحدّد قيمته بوضوح من أول نظرة (${placeColumns.length} ${placeColumns.length === 1 ? 'خانة' : 'خانات'} فقط).`,
              notation,
            )}
          </p>
        </div>
      </div>

      <p className="border-t border-slate-200/80 pt-3 text-xs leading-relaxed text-slate-500">
        هذه تجربة توضيحية مبسطة لمقارنة أساليب تسجيل العدد، وليست قياساً تاريخياً للوقت أو الجهد.
      </p>
    </div>
  );
}

