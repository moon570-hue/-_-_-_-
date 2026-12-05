import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Award, CheckCircle2, Clock, Compass, Layers, RotateCcw, X, XCircle } from 'lucide-react';
import type {
  NotationMode,
  QuickTestQuestionResult,
  QuickTestSummary,
  QuizQuestion,
  UnitData,
  UserProfile,
} from '../types';
import { formatMathText } from '../utils/notation';
import { getLevelLabel, getLevelTopicTitle, scoreQuickTest } from '../utils/curriculum';
import {
  clearQuickTestSession,
  ensureQuickTestSession,
  formatCountdown,
  getRemainingSeconds,
  loadQuickTestSession,
  QUICK_TEST_STORAGE_KEY,
} from '../utils/quickTestTimer';
import { LevelMasteryAssessment } from './LevelMasteryAssessment';

interface QuickTestScreenProps {
  user: UserProfile;
  questions: QuizQuestion[];
  units: UnitData[];
  currentIdx?: number;
  answers?: Record<string, number>;
  endTimestamp?: number;
  onSelectAnswer?: (questionId: string, optionIdx: number, nextIdx: number) => void;
  onFinishTest: (summary: QuickTestSummary) => void;
}

export function QuickTestScreen({
  user,
  questions,
  units,
  currentIdx: controlledIdx,
  answers: controlledAnswers,
  endTimestamp: controlledEndTimestamp,
  onSelectAnswer,
  onFinishTest,
}: QuickTestScreenProps) {
  const [internalIdx, setInternalIdx] = useState(0);
  const [internalAnswers, setInternalAnswers] = useState<Record<string, number>>({});
  const [internalEndTimestamp, setInternalEndTimestamp] = useState<number>(
    () => controlledEndTimestamp ?? ensureQuickTestSession().endTimestamp
  );
  const activeEndTimestamp = controlledEndTimestamp ?? internalEndTimestamp;
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const rawIdx = controlledIdx !== undefined ? controlledIdx : internalIdx;
  const currentIdx = Math.max(0, Math.min(questions.length - 1, rawIdx));
  const answers = controlledAnswers !== undefined ? controlledAnswers : internalAnswers;
  const notation: NotationMode = user.notation;

  const hasSubmittedRef = useRef(false);
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const questionsRef = useRef(questions);
  questionsRef.current = questions;
  const unitsRef = useRef(units);
  unitsRef.current = units;
  const onFinishTestRef = useRef(onFinishTest);
  onFinishTestRef.current = onFinishTest;

  useEffect(() => {
    if (activeEndTimestamp > Date.now()) {
      hasSubmittedRef.current = false;
    }

    function syncTimer() {
      const currentNow = Date.now();
      setNowMs(currentNow);
      const secsLeft = getRemainingSeconds(activeEndTimestamp, currentNow);
      if (secsLeft <= 0 && !hasSubmittedRef.current) {
        hasSubmittedRef.current = true;
        clearQuickTestSession();
        const summary = scoreQuickTest(
          answersRef.current,
          questionsRef.current,
          unitsRef.current
        );
        onFinishTestRef.current({ ...summary, timedOut: true });
      }
    }

    syncTimer();
    const intervalId = window.setInterval(syncTimer, 250);

    function handleStorage(e: StorageEvent) {
      if (e.key !== QUICK_TEST_STORAGE_KEY) return;
      const updated = loadQuickTestSession();
      if (updated && controlledEndTimestamp === undefined) {
        setInternalEndTimestamp(updated.endTimestamp);
      }
      syncTimer();
    }

    window.addEventListener('focus', syncTimer);
    document.addEventListener('visibilitychange', syncTimer);
    window.addEventListener('storage', handleStorage);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', syncTimer);
      document.removeEventListener('visibilitychange', syncTimer);
      window.removeEventListener('storage', handleStorage);
    };
  }, [activeEndTimestamp, controlledEndTimestamp]);

  const remainingSeconds = getRemainingSeconds(activeEndTimestamp, nowMs);
  const formattedTime = formatCountdown(remainingSeconds);
  const isFinalMinute = remainingSeconds <= 60;

  const q = questions[currentIdx];
  const selectedForCurrent = answers[q.id];
  const progress = Math.round(((currentIdx + 1) / questions.length) * 100);

  function handleSelectOption(optionIdx: number) {
    if (hasSubmittedRef.current) return;
    const nextAnswers = { ...answers, [q.id]: optionIdx };
    if (controlledAnswers === undefined) {
      setInternalAnswers(nextAnswers);
    }

    if (currentIdx + 1 < questions.length) {
      const nextIdx = currentIdx + 1;
      if (onSelectAnswer) {
        onSelectAnswer(q.id, optionIdx, nextIdx);
      }
      if (controlledIdx === undefined) {
        setInternalIdx(nextIdx);
      }
    } else {
      hasSubmittedRef.current = true;
      if (onSelectAnswer) {
        onSelectAnswer(q.id, optionIdx, currentIdx);
      }
      clearQuickTestSession();
      const summary = scoreQuickTest(nextAnswers, questions, units);
      onFinishTest(summary);
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10 space-y-6">
      {/* Dedicated Test Status & Countdown Header (clearly separated above progress bar & question card) */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 sm:px-5 sm:py-3.5 shadow-xs">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-500">
              الاختبار السريع لتحديد الفجوات
            </p>
            <p className="font-display text-sm font-bold text-slate-900 tabular-nums">
              السؤال {formatMathText(`${currentIdx + 1} من ${questions.length}`, notation)}
            </p>
            <p className="text-xs sm:text-sm font-semibold text-black">
              أكمل الاختبار في أقل من{' '}
              <span className="font-bold text-[#D4AF37]">
                {formatMathText('5 دقائق', notation)}
              </span>
            </p>
          </div>

          <div
            role="timer"
            aria-live="off"
            aria-label={formatMathText(`الوقت المتبقي ${formattedTime}`, notation)}
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 font-math text-sm font-bold tabular-nums transition-colors ${
              isFinalMinute
                ? 'border-rose-400 bg-rose-50 text-rose-800 ring-2 ring-rose-500/20'
                : 'border-amber-300 bg-amber-50 text-amber-900'
            }`}
          >
            {isFinalMinute && (
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-rose-600 animate-pulse"
              />
            )}
            <Clock
              className={`h-4 w-4 ${isFinalMinute ? 'text-rose-600' : 'text-amber-600'}`}
              aria-hidden="true"
            />
            <span className="font-sans text-[11px] font-semibold">
              الوقت المتبقي:
            </span>
            <span dir="ltr">{formatMathText(formattedTime, notation)}</span>
          </div>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
          <div className="h-full bg-blue-700 transition-all duration-200" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-xs">
        <h1 className="font-display text-xl font-bold leading-relaxed text-slate-900">
          {formatMathText(q.prompt, notation)}
        </h1>

        <div className="space-y-3">
          {q.options.map((opt, idx) => {
            const isSelected = selectedForCurrent === idx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelectOption(idx)}
                className={`flex min-h-[52px] w-full items-center justify-between rounded-xl border px-4 py-3 text-right text-sm font-medium transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50 text-blue-950 ring-2 ring-blue-600/20'
                    : 'border-slate-200 bg-slate-50/70 text-slate-900 hover:border-blue-600 hover:bg-blue-50'
                }`}
              >
                <span>{formatMathText(opt, notation)}</span>
                <ArrowLeft className={`h-4 w-4 ${isSelected ? 'text-blue-700' : 'text-slate-400'}`} />
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
}

interface QuickTestResultsScreenProps {
  user: UserProfile;
  summary: QuickTestSummary;
  units: UnitData[];
  assessmentLocked?: boolean;
  onGoToIndex: (focusUnitId?: number) => void;
  onRetakeQuickTest: () => void;
  onCompleteUnitRetest?: (unitId: number, passed: boolean) => void;
  onFinalizePlacement?: () => void;
  onStartUnitByUnitRetest?: () => void;
}

export function QuickTestResultsScreen({
  user,
  summary,
  units,
  assessmentLocked = false,
  onGoToIndex,
  onRetakeQuickTest,
  onCompleteUnitRetest,
  onFinalizePlacement,
}: QuickTestResultsScreenProps) {
  const notation = user.notation;
  const weakUnits = units.filter((u) => summary.weakUnitIds.includes(u.id));
  const startingUnit = weakUnits[0] ?? null;
  const [showRetakeChoiceModal, setShowRetakeChoiceModal] = useState(false);
  const [showLevelMasteryModal, setShowLevelMasteryModal] = useState(false);

  useEffect(() => {
    if ((!showRetakeChoiceModal && !showLevelMasteryModal) || typeof window === 'undefined') return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (showLevelMasteryModal) {
          setShowLevelMasteryModal(false);
        } else {
          setShowRetakeChoiceModal(false);
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showRetakeChoiceModal, showLevelMasteryModal]);

  // Build per-question result list (fallback cleanly if questionResults is omitted)
  const allResults: QuickTestQuestionResult[] = summary.questionResults
    ? summary.questionResults
    : summary.wrongItems.map((item) => ({
        question: item.question,
        selectedIndex: item.selectedIndex,
        isCorrect: false,
      }));

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10 space-y-6">
      {summary.timedOut && (
        <div
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs sm:text-sm font-semibold text-amber-900"
        >
          {formatMathText(
            'انتهى وقت الاختبار السريع (٥ دقائق) — تم حفظ وتقييم الإجابات التي سجلتها تلقائياً.',
            notation
          )}
        </div>
      )}

      {/* 1. Top Header & Summary Cards */}
      <section className="space-y-4" aria-label="ملخص النتيجة">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-blue-700">
            نتيجة التقييم السريع · {user.name}
          </p>
          <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            {summary.scoreOutOf100 >= 85
              ? 'أساسك ممتاز جداً! تبقت نقاط بسيطة للتعزيز.'
              : summary.scoreOutOf100 >= 50
                ? 'بداية قوية — حددنا لك مستواك ومهاراتك بدقة.'
                : 'اكتشفنا نقاط التعزيز مبكراً؛ سنبنيها معاً خطوة بخطوة!'}
          </h1>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="grid grid-cols-3">
            {/* Column 1: Total Score (Black) */}
            <div className="p-3 sm:p-5 text-center space-y-1">
              <div className="text-[11px] sm:text-xs font-bold text-black leading-snug">
                النتيجة الكلية
              </div>
              <div className="font-display text-2xl sm:text-3xl font-bold text-black tabular-nums">
                {formatMathText(`${summary.scoreOutOf100}%`, notation)}
              </div>
              <div className="text-[10px] sm:text-xs text-slate-500 tabular-nums" dir="ltr">
                {formatMathText(`${summary.scoreOutOf100} / 100`, notation)}
              </div>
            </div>

            {/* Column 2: Correct Answers (Green) */}
            <div className="border-s border-slate-200 p-3 sm:p-5 text-center space-y-1">
              <div className="text-[11px] sm:text-xs font-bold text-emerald-700 leading-snug">
                الإجابات الصحيحة
              </div>
              <div
                className="font-display text-2xl sm:text-3xl font-bold text-emerald-700 tabular-nums"
                dir="ltr"
              >
                {formatMathText(`${summary.correctCount}/${summary.totalCount}`, notation)}
              </div>
              <div className="text-[10px] sm:text-xs text-slate-500 tabular-nums">
                من أصل {formatMathText(String(summary.totalCount), notation)}
              </div>
            </div>

            {/* Column 3: Levels Needing Reinforcement (Red) */}
            <div className="border-s border-slate-200 p-3 sm:p-5 text-center space-y-1">
              <div className="text-[11px] sm:text-xs font-bold text-red-600 leading-snug">
                مستويات تحتاج تعزيز
              </div>
              <div className="font-display text-2xl sm:text-3xl font-bold text-red-600 tabular-nums">
                {formatMathText(String(weakUnits.length), notation)}
              </div>
              <div className="text-[10px] sm:text-xs text-slate-500 tabular-nums">
                من أصل {formatMathText(String(units.length), notation)}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Starting Level Card */}
      <section
        aria-label="مستوى البداية"
        className={`rounded-2xl border p-5 sm:p-6 shadow-xs space-y-4 ${
          startingUnit
            ? 'border-blue-200 bg-blue-50/50'
            : 'border-emerald-200 bg-emerald-50/60'
        }`}
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <div
              className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                startingUnit ? 'text-blue-700' : 'text-emerald-700'
              }`}
            >
              {startingUnit ? (
                <Compass className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Award className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{startingUnit ? 'مستوى البداية المقترح لك' : 'إتقان شامل للمسار'}</span>
            </div>

            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
              {startingUnit
                ? `${getLevelLabel(startingUnit.id)}: ${formatMathText(getLevelTopicTitle(startingUnit.title), notation)}`
                : 'جميع المستويات متقنة بالكامل'}
            </h2>

            <p className="text-sm text-slate-600">
              {startingUnit
                ? formatMathText(startingUnit.subtitle, notation)
                : 'أجبت عن جميع أسئلة التقييم بنجاح؛ يمكنك استعراض الدروس أو خوض التحديات التركيبية مباشرة.'}
            </p>

            <p className="text-xs font-semibold text-slate-700 pt-1">
              هدفك: {user.goal}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-1">
          <button
            type="button"
            onClick={() => onGoToIndex(startingUnit?.id)}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-blue-700 px-6 py-2.5 text-sm font-bold text-white hover:bg-blue-800 transition-colors cursor-pointer"
          >
            <span>
              {startingUnit
                ? `ابدأ من ${getLevelLabel(startingUnit.id)}`
                : 'الانتقال إلى خريطة المستويات'}
            </span>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          {!summary.isRetake && !assessmentLocked && (
            <button
              type="button"
              onClick={() => setShowRetakeChoiceModal(true)}
              className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              لست راضياً؟ أعد التقييم
            </button>
          )}
        </div>
      </section>

      {/* 3. Detailed Breakdown ("مهارات تفصيلية") */}
      <section className="space-y-4" aria-label="مهارات تفصيلية">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-bold text-slate-900">
            مهارات تفصيلية
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            تفصيل أدائك في كل مستوى والمهارات المرتبطة به ومواضع الأخطاء إن وجدت.
          </p>
        </div>

        <div className="space-y-4">
          {units.map((unit) => {
            const unitResults = allResults.filter((r) => r.question.unitId === unit.id);
            const isWeak = summary.weakUnitIds.includes(unit.id);
            const levelLabel = getLevelLabel(unit.id);
            const topicTitle = getLevelTopicTitle(unit.title);
            const unitTotal = unitResults.length || unit.lessonIds.length;
            const unitCorrect = summary.questionResults
              ? unitResults.filter((r) => r.isCorrect).length
              : Math.max(0, unitTotal - unitResults.length);

            return (
              <div
                key={unit.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-3"
              >
                {/* Level Summary Header */}
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-3">
                  <div className="space-y-0.5">
                    <h3 className="font-display text-base sm:text-lg font-bold text-slate-900">
                      {levelLabel}
                      {topicTitle ? `: ${formatMathText(topicTitle, notation)}` : ''}
                    </h3>
                    <p className="text-xs text-slate-600">
                      {formatMathText(unit.subtitle, notation)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-800 tabular-nums">
                      {formatMathText(`${unitCorrect} / ${unitTotal}`, notation)}
                    </span>
                    <span
                      className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${
                        isWeak
                          ? 'border-amber-200 bg-amber-50 text-amber-800'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      }`}
                    >
                      {isWeak ? 'يحتاج تعزيزاً' : 'متقن'}
                    </span>
                  </div>
                </div>

                {/* Compact Question Items */}
                <div className="space-y-2">
                  {unitResults.map(({ question, selectedIndex, isCorrect }) => (
                    <div
                      key={question.id}
                      className={`rounded-xl border px-3.5 py-2.5 space-y-1 ${
                        isCorrect
                          ? 'border-emerald-200/80 bg-emerald-50/25'
                          : 'border-red-200/80 bg-red-50/25'
                      }`}
                    >
                      {/* 1. Question text */}
                      <div className="font-display text-sm font-bold text-slate-900 leading-snug">
                        {formatMathText(question.prompt, notation)}
                      </div>

                      {/* 2. User answer (and correct answer if wrong) */}
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 text-xs">
                        <span className={isCorrect ? 'font-medium text-slate-700' : 'font-medium text-red-600'}>
                          إجابتك:{' '}
                          {selectedIndex >= 0
                            ? formatMathText(question.options[selectedIndex], notation)
                            : 'لم تختر'}
                        </span>
                        {!isCorrect && (
                          <span className="font-semibold text-emerald-700">
                            الإجابة الصحيحة:{' '}
                            {formatMathText(question.options[question.correctIndex], notation)}
                          </span>
                        )}
                      </div>

                      {/* 3. Status label: صح (green) or غلط (red) */}
                      <div>
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-bold ${
                            isCorrect ? 'text-emerald-700' : 'text-red-600'
                          }`}
                        >
                          {isCorrect ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span>صح</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span>غلط</span>
                            </>
                          )}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {!summary.isRetake && !assessmentLocked && showRetakeChoiceModal && (
        <div
          dir="rtl"
          role="dialog"
          aria-modal="true"
          aria-labelledby="retake-choice-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          onClick={() => setShowRetakeChoiceModal(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <h2 id="retake-choice-title" className="font-display text-lg sm:text-xl font-bold text-slate-900">
                  كيف تود إعادة التقييم؟
                </h2>
                <p className="text-xs sm:text-sm text-slate-600">
                  اختر الطريقة التي تفضلها لإعادة قياس مستواك في المهارات الأساسية:
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowRetakeChoiceModal(false)}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800 transition-colors cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => {
                  setShowRetakeChoiceModal(false);
                  onRetakeQuickTest();
                }}
                className="flex w-full items-start gap-3.5 rounded-xl border border-blue-200 bg-blue-50/40 p-4 text-right hover:border-blue-500 hover:bg-blue-50 transition-colors cursor-pointer"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                  <RotateCcw className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <div className="font-display text-sm sm:text-base font-bold text-slate-900">
                    إعادة الاختبار السريع
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600">
                    {formatMathText(
                      'بدء اختبار سريع جديد مدته 5 دقائق بأسئلة مختلفة ومبعثرة عن محاولتك السابقة.',
                      notation
                    )}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowRetakeChoiceModal(false);
                  setShowLevelMasteryModal(true);
                }}
                className="flex w-full items-start gap-3.5 rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-right hover:border-blue-500 hover:bg-blue-50/40 transition-colors cursor-pointer"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-200/80 text-slate-700">
                  <Layers className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <div className="font-display text-sm sm:text-base font-bold text-slate-900">
                    اختبار مفصل مستوى بمستوى
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600">
                    تقييم تفصيلي لكل مستوى على حدة للتأكد من إتقان كل وحدة بدقة خطوة بخطوة.
                  </p>
                </div>
              </button>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setShowRetakeChoiceModal(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {showLevelMasteryModal && (
        <div
          dir="rtl"
          role="dialog"
          aria-modal="true"
          aria-label="اختبار مفصل مستوى بمستوى"
          className="fixed inset-0 z-50 flex items-start sm:items-center justify-center overflow-y-auto bg-slate-900/50 p-3 sm:p-5 backdrop-blur-xs"
          onClick={() => setShowLevelMasteryModal(false)}
        >
          <div
            className="w-full max-w-3xl my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <LevelMasteryAssessment
              notation={notation}
              units={units}
              variant="modal"
              onCompleteUnitRetest={onCompleteUnitRetest ?? (() => {})}
              onFinalizePlacement={onFinalizePlacement}
              onGoToUnitLessons={(unitId) => {
                setShowLevelMasteryModal(false);
                onGoToIndex(unitId);
              }}
              onClose={() => setShowLevelMasteryModal(false)}
            />
          </div>
        </div>
      )}
    </main>
  );
}
