import { useState } from 'react';
import { ArrowLeft, CheckCircle2, XCircle } from 'lucide-react';
import type { NotationMode, QuickTestSummary, QuizQuestion, UnitData, UserProfile } from '../types';
import { formatMathText, toArabicDigits } from '../utils/notation';
import { scoreQuickTest } from '../utils/curriculum';

interface QuickTestScreenProps {
  user: UserProfile;
  questions: QuizQuestion[];
  units: UnitData[];
  currentIdx?: number;
  answers?: Record<string, number>;
  onSelectAnswer?: (questionId: string, optionIdx: number, nextIdx: number) => void;
  onFinishTest: (summary: QuickTestSummary) => void;
  onCancel: () => void;
}

export function QuickTestScreen({
  user,
  questions,
  units,
  currentIdx: controlledIdx,
  answers: controlledAnswers,
  onSelectAnswer,
  onFinishTest,
  onCancel,
}: QuickTestScreenProps) {
  const [internalIdx, setInternalIdx] = useState(0);
  const [internalAnswers, setInternalAnswers] = useState<Record<string, number>>({});
  const rawIdx = controlledIdx !== undefined ? controlledIdx : internalIdx;
  const currentIdx = Math.max(0, Math.min(questions.length - 1, rawIdx));
  const answers = controlledAnswers !== undefined ? controlledAnswers : internalAnswers;
  const notation: NotationMode = user.notation;

  const q = questions[currentIdx];
  const selectedForCurrent = answers[q.id];
  const progress = Math.round(((currentIdx + 1) / questions.length) * 100);

  function handleSelectOption(optionIdx: number) {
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
      if (onSelectAnswer) {
        onSelectAnswer(q.id, optionIdx, currentIdx);
      }
      const summary = scoreQuickTest(nextAnswers, questions, units);
      onFinishTest(summary);
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-6">
      <div className="flex items-center justify-between text-xs font-medium text-slate-500">
        <span>الاختبار السريع لتحديد الفجوات · {formatMathText(`${currentIdx + 1} / ${questions.length}`, notation)}</span>
        <button type="button" onClick={onCancel} className="text-slate-600 hover:text-slate-900 underline underline-offset-4">
          عودة لاختيار المسار
        </button>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
        <div className="h-full bg-blue-700 transition-all duration-200" style={{ width: `${progress}%` }} />
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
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
  onGoToIndex: () => void;
  onStartUnitByUnitRetest: () => void;
}

export function QuickTestResultsScreen({
  user,
  summary,
  units,
  onGoToIndex,
  onStartUnitByUnitRetest,
}: QuickTestResultsScreenProps) {
  const notation = user.notation;
  const weakUnits = units.filter((u) => summary.weakUnitIds.includes(u.id));

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-8">
      {/* Summary Score Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-blue-700">نتيجة التقييم السريع · {user.name}</p>
            <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
              {summary.scoreOutOf100 >= 85
                ? 'أساسك ممتاز جداً! تبقت نقاط بسيطة للتعزيز.'
                : summary.scoreOutOf100 >= 50
                  ? 'بداية قوية — حددنا لك الفجوات بدقة لتعالجها بسرعة.'
                  : 'اكتشفنا فجواتك مبكراً؛ سنعالجها معاً بأسلوب بصري ممتع!'}
            </h1>
          </div>

          <div className="shrink-0 rounded-2xl border border-slate-200 bg-slate-50 px-6 py-4 text-center">
            <div className="font-display text-4xl font-bold text-blue-800 tabular-nums">
              {formatMathText(`${summary.scoreOutOf100}`, notation)}
              <span className="text-lg font-medium text-slate-500"> / {formatMathText('100', notation)}</span>
            </div>
            <div className="mt-1 text-xs font-medium text-slate-600 tabular-nums">
              الإجابات الصحيحة: {formatMathText(`${summary.correctCount} من ${summary.totalCount}`, notation)}
            </div>
          </div>
        </div>

        {/* Weak Units */}
        <div className="border-t border-slate-100 pt-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-900">المستويات التي تحتاج تعزيزاً</h2>
          {weakUnits.length === 0 ? (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm font-medium text-emerald-900">
              <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0" />
              <span>أجبت على جميع الأسئلة بشكل صحيح! يمكنك الدخول للفهرس لمراجعة أي درس أو الانتقال للتحديات التركيبية.</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {weakUnits.map((u) => (
                <div key={u.id} className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                  <div className="text-xs font-bold text-amber-800">فجوة تحتاج مراجعة</div>
                  <div className="mt-1 font-display text-sm font-bold text-slate-900">{toArabicDigits(u.title)}</div>
                  <div className="mt-0.5 text-xs text-slate-600">{toArabicDigits(u.subtitle)}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={onGoToIndex}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-blue-700 px-6 py-2.5 text-sm font-bold text-white hover:bg-blue-800 transition-colors"
          >
            <span>الانتقال إلى الفهرس والمستويات</span>
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onStartUnitByUnitRetest}
            className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
          >
            لست راضياً؟ اختبرني وحدة بوحدة
          </button>
        </div>
      </section>

      {/* Wrong Answers Mini Exam Review */}
      {summary.wrongItems.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-900">
            مراجعة الأسئلة التي أخطأت فيها ({formatMathText(String(summary.wrongItems.length), notation)})
          </h2>
          <div className="space-y-3">
            {summary.wrongItems.map(({ question, selectedIndex }) => (
              <div key={question.id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-2.5">
                <div className="font-display text-sm font-bold text-slate-900">
                  {formatMathText(question.prompt, notation)}
                </div>
                <div className="flex flex-col gap-1.5 text-xs sm:flex-row sm:gap-6">
                  <span className="inline-flex items-center gap-1.5 text-rose-700 font-medium">
                    <XCircle className="h-4 w-4 shrink-0" />
                    إجابتك: {selectedIndex >= 0 ? formatMathText(question.options[selectedIndex], notation) : 'لم تختر'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    الإجابة الصحيحة: {formatMathText(question.options[question.correctIndex], notation)}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-slate-600">
                  {formatMathText(question.explanation, notation)}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
