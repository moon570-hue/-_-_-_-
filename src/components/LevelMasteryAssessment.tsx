import { useState } from 'react';
import { ArrowLeft, CheckCircle2, Lock, X, XCircle } from 'lucide-react';
import type { MasteryQuestion, NotationMode, UnitData } from '../types';
import { formatMathText } from '../utils/notation';
import {
  LEVEL_MASTERY_PASS_SCORE,
  LEVEL_MASTERY_QUESTION_COUNT,
  buildLevelMasteryQuestions,
  evaluateLevelMastery,
  getLevelLabel,
  getLevelTopicTitle,
} from '../utils/curriculum';

interface LevelMasteryAssessmentProps {
  notation: NotationMode;
  units: UnitData[];
  variant?: 'inline' | 'modal';
  onCompleteUnitRetest: (unitId: number, passed: boolean) => void;
  onGoToUnitLessons: (unitId: number) => void;
  onFinalizePlacement?: () => void;
  onClose?: () => void;
  onBackToResults?: () => void;
}

export function LevelMasteryAssessment({
  notation,
  units,
  variant = 'inline',
  onCompleteUnitRetest,
  onGoToUnitLessons,
  onFinalizePlacement,
  onClose,
  onBackToResults,
}: LevelMasteryAssessmentProps) {
  const [retestUnitIdx, setRetestUnitIdx] = useState(0);
  const [highestUnlockedUnitIdx, setHighestUnlockedUnitIdx] = useState(0);
  const [passedRetestUnitIds, setPassedRetestUnitIds] = useState<number[]>([]);
  const [retestQuestions, setRetestQuestions] = useState<MasteryQuestion[]>(() =>
    buildLevelMasteryQuestions(units[0]?.id ?? 1)
  );
  const [lastAttemptIdsByUnit, setLastAttemptIdsByUnit] = useState<Record<number, string[]>>({});
  const [retestQIdx, setRetestQIdx] = useState(0);
  const [retestCorrectCount, setRetestCorrectCount] = useState(0);
  const [retestAttemptResults, setRetestAttemptResults] = useState<
    { question: MasteryQuestion; selectedIndex: number; isCorrect: boolean }[]
  >([]);
  const [retestUnitOutcome, setRetestUnitOutcome] = useState<'passed' | 'gap' | null>(null);

  const retestUnit = units[retestUnitIdx];
  const activeRetestQuestion = retestQuestions[retestQIdx];

  if (!retestUnit) return null;

  function loadQuestionsForUnit(unitId: number, prevIds: string[] = []) {
    const nextQuestions = buildLevelMasteryQuestions(unitId, prevIds);
    setRetestQuestions(nextQuestions);
    setRetestQIdx(0);
    setRetestCorrectCount(0);
    setRetestAttemptResults([]);
    setRetestUnitOutcome(null);
  }

  function answerRetestQuestion(optIdx: number) {
    if (!activeRetestQuestion || !retestUnit) return;
    const isCorrect = optIdx === activeRetestQuestion.correctIndex;
    const nextCorrect = isCorrect ? retestCorrectCount + 1 : retestCorrectCount;
    const nextResults = [
      ...retestAttemptResults,
      { question: activeRetestQuestion, selectedIndex: optIdx, isCorrect },
    ];
    setRetestCorrectCount(nextCorrect);
    setRetestAttemptResults(nextResults);

    if (retestQIdx + 1 < retestQuestions.length) {
      setRetestQIdx((i) => i + 1);
    } else {
      const { passed } = evaluateLevelMastery(nextCorrect, retestQuestions.length);
      onCompleteUnitRetest(retestUnit.id, passed);
      setLastAttemptIdsByUnit((prev) => ({
        ...prev,
        [retestUnit.id]: retestQuestions.map((q) => q.id),
      }));
      if (passed) {
        setPassedRetestUnitIds((prev) =>
          prev.includes(retestUnit.id) ? prev : [...prev, retestUnit.id]
        );
        if (retestUnitIdx + 1 < units.length) {
          setHighestUnlockedUnitIdx((prev) => Math.max(prev, retestUnitIdx + 1));
        }
      }
      setRetestUnitOutcome(passed ? 'passed' : 'gap');
    }
  }

  function selectUnlockedLevel(idx: number) {
    if (idx > highestUnlockedUnitIdx || idx < 0 || idx >= units.length) return;
    const targetUnit = units[idx];
    setRetestUnitIdx(idx);
    loadQuestionsForUnit(targetUnit.id, lastAttemptIdsByUnit[targetUnit.id] ?? []);
  }

  function moveToNextRetestUnit() {
    if (retestUnitIdx + 1 < units.length) {
      const nextIdx = retestUnitIdx + 1;
      const nextUnit = units[nextIdx];
      setHighestUnlockedUnitIdx((prev) => Math.max(prev, nextIdx));
      setRetestUnitIdx(nextIdx);
      loadQuestionsForUnit(nextUnit.id, lastAttemptIdsByUnit[nextUnit.id] ?? []);
    } else {
      onGoToUnitLessons(retestUnit.id);
    }
  }

  const evalResult = evaluateLevelMastery(retestCorrectCount, retestQuestions.length);
  const nextUnit = retestUnitIdx + 1 < units.length ? units[retestUnitIdx + 1] : null;
  const wrongAttempts = retestAttemptResults.filter((r) => !r.isCorrect);
  const levelQuestionPct =
    retestQuestions.length > 0
      ? Math.round(((retestQIdx + 1) / retestQuestions.length) * 100)
      : 0;

  return (
    <section
      className={
        variant === 'modal'
          ? 'rounded-2xl border border-blue-200 bg-white p-5 sm:p-6 space-y-5 shadow-2xl'
          : 'rounded-2xl border border-blue-200 bg-blue-50/40 p-5 sm:p-6 space-y-5'
      }
      aria-label="اختبار مفصل مستوى بمستوى"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-bold text-blue-700">
            اختبار مفصل مستوى بمستوى · {getLevelLabel(retestUnit.id)}:{' '}
            {formatMathText(getLevelTopicTitle(retestUnit.title), notation)}
          </p>
          <p className="text-xs sm:text-sm text-slate-600">
            {formatMathText(
              `يتكون كل مستوى من ${LEVEL_MASTERY_QUESTION_COUNT} أسئلة متوسطة إلى متقدمة. يلزم الحصول على ${LEVEL_MASTERY_PASS_SCORE} من ${LEVEL_MASTERY_QUESTION_COUNT} (80%) على الأقل لفتح المستوى التالي.`,
              notation
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {variant === 'inline' && onBackToResults && (
            <button
              type="button"
              onClick={() => {
                if (retestUnitOutcome !== null) {
                  onFinalizePlacement?.();
                }
                onBackToResults();
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              العودة إلى النتيجة
            </button>
          )}
          {variant === 'inline' && (
            <button
              type="button"
              onClick={() => {
                if (retestUnitOutcome !== null) {
                  onFinalizePlacement?.();
                }
                onGoToUnitLessons(retestUnit.id);
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              العودة إلى الدروس
            </button>
          )}
          {variant === 'modal' && onClose && (
            <button
              type="button"
              onClick={() => {
                if (retestUnitOutcome !== null) {
                  onFinalizePlacement?.();
                }
                onClose();
              }}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800 transition-colors cursor-pointer"
              aria-label="إغلاق الاختبار المفصل"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Sequential Levels Progress Bar */}
      <div
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2"
        role="list"
        aria-label="تدرج المستويات"
      >
        {units.map((u, idx) => {
          const isPassed = passedRetestUnitIds.includes(u.id);
          const isCurrent = idx === retestUnitIdx;
          const isUnlocked = idx <= highestUnlockedUnitIdx;

          return (
            <button
              key={u.id}
              type="button"
              disabled={!isUnlocked}
              onClick={() => selectUnlockedLevel(idx)}
              className={`flex items-center justify-between gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                isCurrent
                  ? 'border-blue-600 bg-blue-600 text-white shadow-xs cursor-pointer'
                  : isPassed
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 cursor-pointer'
                    : isUnlocked
                      ? 'border-slate-200 bg-white text-slate-700 hover:border-blue-500 cursor-pointer'
                      : 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
            >
              <span className="truncate">{getLevelLabel(u.id)}</span>
              {isPassed ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : !isUnlocked ? (
                <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : null}
            </button>
          );
        })}
      </div>

      {retestUnitOutcome === null && activeRetestQuestion ? (
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold tabular-nums">
              <span className="text-slate-600">
                السؤال {formatMathText(`${retestQIdx + 1} من ${retestQuestions.length}`, notation)}
              </span>
              <span
                className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${
                  activeRetestQuestion.difficulty === 'hard'
                    ? 'border-amber-200 bg-amber-50 text-amber-800'
                    : 'border-blue-200 bg-blue-50 text-blue-700'
                }`}
              >
                {activeRetestQuestion.difficulty === 'hard' ? 'صعوبة متقدمة' : 'صعوبة متوسطة'}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full bg-blue-600 transition-all duration-300"
                style={{ width: `${levelQuestionPct}%` }}
              />
            </div>
          </div>

          <div className="font-display text-base sm:text-lg font-bold text-slate-900 leading-relaxed">
            {formatMathText(activeRetestQuestion.prompt, notation)}
          </div>

          <div className="space-y-2.5">
            {activeRetestQuestion.options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => answerRetestQuestion(idx)}
                className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-right text-sm font-medium text-slate-900 hover:border-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
              >
                <span>{formatMathText(opt, notation)}</span>
                <ArrowLeft className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      ) : retestUnitOutcome === 'passed' ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 font-display text-base sm:text-lg font-bold text-emerald-950">
              <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0" aria-hidden="true" />
              <span>أحسنت! اجتزت {getLevelLabel(retestUnit.id)} بنجاح</span>
            </div>
            <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-300 bg-white px-3 py-1 text-sm font-bold text-emerald-800 tabular-nums">
              <span>
                {formatMathText(`${retestCorrectCount} / ${retestQuestions.length}`, notation)}
              </span>
              <span>({formatMathText(`${evalResult.percentage}%`, notation)})</span>
            </div>
          </div>

          <p className="text-sm text-emerald-900">
            {nextUnit
              ? `تم إتقان ${getLevelLabel(retestUnit.id)} وفتح ${getLevelLabel(nextUnit.id)} للانتقال إليه الآن.`
              : 'أكملت جميع المستويات الستة بنجاح متواصل! أنت مستعد تماماً لمقررات الجامعة.'}
          </p>

          <div className="flex flex-wrap gap-2.5">
            {nextUnit ? (
              <button
                type="button"
                onClick={moveToNextRetestUnit}
                className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2 text-xs sm:text-sm font-bold text-white hover:bg-emerald-800 transition-colors cursor-pointer"
              >
                <span>الانتقال إلى {getLevelLabel(nextUnit.id)}</span>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onFinalizePlacement?.();
                  onGoToUnitLessons(retestUnit.id);
                }}
                className="min-h-[42px] rounded-xl bg-emerald-700 px-5 py-2 text-xs sm:text-sm font-bold text-white hover:bg-emerald-800 transition-colors cursor-pointer"
              >
                العودة إلى الدروس
              </button>
            )}

            {nextUnit && (
              <button
                type="button"
                onClick={() => {
                  onFinalizePlacement?.();
                  onGoToUnitLessons(retestUnit.id);
                }}
                className="min-h-[42px] rounded-xl border border-emerald-300 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-emerald-900 hover:bg-emerald-100/50 transition-colors cursor-pointer"
              >
                العودة إلى دروس {getLevelLabel(retestUnit.id)}
              </button>
            )}

            {onBackToResults && (
              <button
                type="button"
                onClick={() => {
                  onFinalizePlacement?.();
                  onBackToResults();
                }}
                className="min-h-[42px] rounded-xl border border-emerald-300 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-emerald-900 hover:bg-emerald-100/50 transition-colors cursor-pointer"
              >
                العودة إلى النتيجة
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 font-display text-base sm:text-lg font-bold text-amber-950">
              <XCircle className="h-5 w-5 text-red-600 shrink-0" aria-hidden="true" />
              <span>أنت في {getLevelLabel(retestUnit.id)} وتحتاج إلى تعزيز</span>
            </div>
            <div className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-3 py-1 text-sm font-bold text-red-700 tabular-nums">
              <span>
                {formatMathText(`${retestCorrectCount} / ${retestQuestions.length}`, notation)}
              </span>
              <span>({formatMathText(`${evalResult.percentage}%`, notation)})</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-bold tabular-nums">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-3 py-1 text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>صحيحة: {formatMathText(String(retestCorrectCount), notation)}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1 text-red-600">
              <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                خاطئة:{' '}
                {formatMathText(
                  String(Math.max(0, retestQuestions.length - retestCorrectCount)),
                  notation
                )}
              </span>
            </span>
          </div>

          <p className="text-sm text-amber-900 leading-relaxed">
            {formatMathText(
              `حصلت على ${retestCorrectCount} من ${retestQuestions.length}، والمطلوب ${evalResult.requiredScore} من ${retestQuestions.length} (80%) على الأقل لاجتياز ${getLevelLabel(retestUnit.id)} والانتقال للمستوى التالي، لذا ستبقى في ${getLevelLabel(retestUnit.id)} لتعزيز مهاراته عبر الدروس.`,
              notation
            )}
          </p>

          {wrongAttempts.length > 0 && (
            <div className="rounded-xl border border-amber-200/80 bg-white/90 p-3.5 space-y-2 max-h-56 overflow-y-auto">
              <div className="text-xs font-bold text-slate-800">
                مراجعة سريعة للأسئلة التي أخطأت فيها (
                {formatMathText(String(wrongAttempts.length), notation)}):
              </div>
              <div className="space-y-2">
                {wrongAttempts.map(({ question, selectedIndex }) => (
                  <div
                    key={question.id}
                    className="rounded-lg border border-red-100 bg-red-50/40 px-3 py-2 text-xs space-y-0.5"
                  >
                    <div className="font-bold text-slate-900">
                      {formatMathText(question.prompt, notation)}
                    </div>
                    <div className="flex flex-wrap gap-x-3 text-[11px]">
                      <span className="text-red-600 font-medium">
                        إجابتك:{' '}
                        {selectedIndex >= 0
                          ? formatMathText(question.options[selectedIndex], notation)
                          : 'لم تختر'}
                      </span>
                      <span className="text-emerald-700 font-semibold">
                        الصحيح: {formatMathText(question.options[question.correctIndex], notation)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => {
                onFinalizePlacement?.();
                onGoToUnitLessons(retestUnit.id);
              }}
              className="min-h-[42px] rounded-xl bg-blue-700 px-5 py-2 text-xs sm:text-sm font-bold text-white hover:bg-blue-800 transition-colors cursor-pointer"
            >
              العودة إلى دروس {getLevelLabel(retestUnit.id)}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
