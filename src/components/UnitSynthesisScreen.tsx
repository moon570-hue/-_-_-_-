import { useState } from 'react';
import { ArrowLeft, ArrowRight, Award, CheckCircle2, Wrench, XCircle } from 'lucide-react';
import type { LessonData, UnitData, UserProfile } from '../types';
import { formatMathText } from '../utils/notation';
import { diagnoseComboMistake } from '../utils/curriculum';
import { VisualAnchorGraphic } from './VisualAnchorGraphic';

interface UnitSynthesisScreenProps {
  user: UserProfile;
  unit: UnitData;
  allLessons: LessonData[];
  step?: 'workshop' | 'combo-test' | 'passed';
  onStepChange?: (step: 'workshop' | 'combo-test' | 'passed') => void;
  onMasterUnit: (unitId: number) => void;
  onBackToIndex: () => void;
}

export function UnitSynthesisScreen({
  user,
  unit,
  allLessons,
  step: controlledStep,
  onStepChange,
  onMasterUnit,
  onBackToIndex,
}: UnitSynthesisScreenProps) {
  const notation = user.notation;
  const [internalStep, setInternalStep] = useState<'workshop' | 'combo-test' | 'passed'>('workshop');
  const step = controlledStep !== undefined ? controlledStep : internalStep;

  function setStep(next: 'workshop' | 'combo-test' | 'passed') {
    if (onStepChange) {
      onStepChange(next);
    } else {
      setInternalStep(next);
    }
  }

  const [qIdx, setQIdx] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);

  const currentCombo = unit.comboQuestions[qIdx];
  const diagnosis =
    selectedIdx !== null && currentCombo ? diagnoseComboMistake(currentCombo, selectedIdx) : null;
  const weakLesson =
    diagnosis && diagnosis.weakLessonId
      ? allLessons.find((l) => l.id === diagnosis.weakLessonId) ?? null
      : null;

  function handleNextCombo() {
    if (selectedIdx === null) return;
    const isCorrect = selectedIdx === currentCombo.correctIndex;
    const nextCorrect = isCorrect ? correctCount + 1 : correctCount;

    if (qIdx + 1 < unit.comboQuestions.length) {
      setCorrectCount(nextCorrect);
      setQIdx((i) => i + 1);
      setSelectedIdx(null);
    } else {
      if (nextCorrect >= Math.ceil(unit.comboQuestions.length * 0.6)) {
        onMasterUnit(unit.id);
        setStep('passed');
      } else {
        // Allow immediate retry from Q1 with clear feedback
        setCorrectCount(0);
        setQIdx(0);
        setSelectedIdx(null);
      }
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToIndex}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowRight className="h-4 w-4" />
          <span>العودة للفهرس</span>
        </button>
        <span className="text-xs font-semibold text-blue-700">{formatMathText(unit.title, notation)}</span>
      </div>

      {step === 'workshop' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-blue-700">
              <Wrench className="h-4 w-4" />
              <span>محطة دمج الأدوات</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-slate-900">{formatMathText(unit.workshop.title, notation)}</h1>
            <p className="text-sm leading-relaxed text-slate-600">{formatMathText(unit.workshop.storyIntro, notation)}</p>
          </div>

          <div className="rounded-2xl bg-slate-900 p-6 text-center text-white space-y-2">
            <div className="text-xs text-slate-400">مسألة جامعة تدمج أدوات الوحدة معاً:</div>
            <div className="font-math text-xl font-bold sm:text-2xl" dir="ltr">
              {formatMathText(unit.workshop.combinedProblem, notation)}
            </div>
            <div className="text-xs font-semibold text-emerald-400">
              النتيجة المبسطة: <span className="font-math">{formatMathText(unit.workshop.combinedResult, notation)}</span>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-bold text-slate-900">شاهد كيف تشتغل كل أداة بالترتيب:</h2>
            {unit.workshop.colorSteps.map((cs, idx) => (
              <div key={idx} className={`rounded-xl border p-4 space-y-1 ${cs.colorClass}`}>
                <div className="text-xs font-bold">{formatMathText(cs.toolName, notation)}</div>
                <p className="text-sm font-medium">{formatMathText(cs.stepText, notation)}</p>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1">
            <div className="text-xs font-bold text-slate-800">ماذا تنتج هذه الأدوات في الواقع الهندسي؟</div>
            <div className="text-sm font-bold text-blue-900">{formatMathText(unit.workshop.realWorldAssemblyTitle, notation)}</div>
            <p className="text-xs text-slate-600">{formatMathText(unit.workshop.realWorldAssemblyDesc, notation)}</p>
          </div>

          <button
            type="button"
            onClick={() => setStep('combo-test')}
            className="min-h-[46px] inline-flex items-center gap-2 rounded-xl bg-blue-700 px-6 py-2.5 text-sm font-bold text-white hover:bg-blue-800 transition-colors"
          >
            <span>ابدأ اختبار الوحدة التركيبي</span>
            <ArrowLeft className="h-4 w-4" />
          </button>
        </section>
      )}

      {step === 'combo-test' && currentCombo && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>الاختبار التركيبي · يدمج أدوات الوحدة معاً</span>
            <span className="tabular-nums font-semibold">
              {formatMathText(`${qIdx + 1} / ${unit.comboQuestions.length}`, notation)}
            </span>
          </div>

          <h2 className="font-display text-xl font-bold text-slate-900">
            {formatMathText(currentCombo.prompt, notation)}
          </h2>

          <div className="space-y-2.5">
            {currentCombo.options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                disabled={selectedIdx !== null}
                onClick={() => setSelectedIdx(idx)}
                className={`flex min-h-[48px] w-full items-center justify-between rounded-xl border px-4 py-3 text-right text-sm font-medium transition-colors ${
                  selectedIdx === null
                    ? 'border-slate-200 bg-slate-50 text-slate-900 hover:border-blue-600 hover:bg-blue-50'
                    : idx === currentCombo.correctIndex
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-950 font-bold'
                      : idx === selectedIdx
                        ? 'border-rose-500 bg-rose-50 text-rose-900'
                        : 'border-slate-200 bg-white text-slate-400'
                }`}
              >
                <span>{formatMathText(opt, notation)}</span>
              </button>
            ))}
          </div>

          {selectedIdx !== null && diagnosis && (
            <div className="space-y-4">
              {diagnosis.isCorrect ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950 space-y-1">
                  <div className="flex items-center gap-2 font-bold">
                    <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                    <span>ممتاز! ربطت الأدوات بنجاح.</span>
                  </div>
                  <p className="text-xs">{formatMathText(currentCombo.explanation, notation)}</p>
                </div>
              ) : (
                <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-5 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-amber-950">
                    <XCircle className="h-5 w-5 text-rose-600 shrink-0" />
                    <span>
                      تشخيص دقيق: تعثرت في أداة ({weakLesson ? formatMathText(weakLesson.title, notation) : 'الدرس'})
                    </span>
                  </div>
                  <p className="text-xs text-amber-900">{formatMathText(currentCombo.explanation, notation)}</p>
                  {weakLesson && (
                    <div className="space-y-2 pt-1">
                      <div className="text-xs font-bold text-slate-800">تذكّر المرسّخ البصري لهذه الأداة:</div>
                      <VisualAnchorGraphic type={weakLesson.visualAnchor.visualType} notation={notation} />
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={handleNextCombo}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-blue-700 px-6 py-2.5 text-sm font-bold text-white hover:bg-blue-800 transition-colors"
              >
                <span>
                  {qIdx + 1 < unit.comboQuestions.length ? 'السؤال التركيبي التالي' : 'اعتماد نتيجة الوحدة'}
                </span>
                <ArrowLeft className="h-4 w-4" />
              </button>
            </div>
          )}
        </section>
      )}

      {step === 'passed' && (
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-8 text-center space-y-4">
          <Award className="mx-auto h-12 w-12 text-emerald-700" />
          <h2 className="font-display text-2xl font-bold text-emerald-950">
            تهانينا يا {user.name}! أتقنت {formatMathText(unit.title, notation)} بالكامل
          </h2>
          <p className="mx-auto max-w-lg text-sm text-emerald-900">
            أدوات هذه الوحدة أصبحت الآن مترابطة في ذهنك وجاهزة للعمل معاً في مسائل الجامعة.
          </p>
          <button
            type="button"
            onClick={onBackToIndex}
            className="min-h-[46px] rounded-xl bg-emerald-700 px-6 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 transition-colors"
          >
            العودة للفهرس لمتابعة الرحلة
          </button>
        </section>
      )}
    </main>
  );
}
