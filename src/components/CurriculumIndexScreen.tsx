import { useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  Layers,
  RotateCcw,
  Wrench,
  Zap,
} from 'lucide-react';
import type { LessonData, UnitData, UserProfile } from '../types';
import { formatMathText, toArabicDigits } from '../utils/notation';
import { isUnitLessonsComplete } from '../utils/curriculum';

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
  onOpenGapHunter?: () => void;
  onCloseGapHunter?: () => void;
  onEnterLessonDirect: (lessonId: number) => void;
  onStartLessonSkipGate: (lessonId: number) => void;
  onOpenUnitWorkshop: (unitId: number) => void;
  onCompleteUnitRetest: (unitId: number, passed: boolean) => void;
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
  onOpenGapHunter,
  onCloseGapHunter,
  onEnterLessonDirect,
  onStartLessonSkipGate,
  onOpenUnitWorkshop,
  onCompleteUnitRetest,
}: CurriculumIndexScreenProps) {
  const notation = user.notation;
  const [internalExpandedUnitId, setInternalExpandedUnitId] = useState<number>(units[0]?.id ?? 1);
  const [internalModalLessonId, setInternalModalLessonId] = useState<number | null>(null);

  // Unit-by-unit Gap Hunter state
  const [internalRetestActive, setInternalRetestActive] = useState(initialOpenUnitRetest);
  const [retestUnitIdx, setRetestUnitIdx] = useState(0);
  const [retestQIdx, setRetestQIdx] = useState(0);
  const [retestCorrectCount, setRetestCorrectCount] = useState(0);
  const [retestUnitOutcome, setRetestUnitOutcome] = useState<'passed' | 'gap' | null>(null);

  const expandedUnitId =
    controlledExpandedUnitId !== undefined ? controlledExpandedUnitId : internalExpandedUnitId;
  const activeModalLessonId =
    controlledModalLessonId !== undefined ? controlledModalLessonId : internalModalLessonId;
  const selectedLessonModal =
    activeModalLessonId !== null ? lessons.find((l) => l.id === activeModalLessonId) ?? null : null;
  const retestActive =
    controlledRetestActive !== undefined ? controlledRetestActive : internalRetestActive;

  function setExpandedUnit(unitId: number) {
    if (onExpandedUnitIdChange) {
      onExpandedUnitIdChange(unitId);
    } else {
      setInternalExpandedUnitId(unitId);
    }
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

  const retestUnit = units[retestUnitIdx];
  const retestQuestions = retestUnit?.retestQuestions ?? [];
  const totalCompleted = completedLessonIds.length;
  const progressPct = Math.round((totalCompleted / lessons.length) * 100);

  function startGapHunter() {
    if (onOpenGapHunter) {
      onOpenGapHunter();
    } else {
      setInternalRetestActive(true);
    }
    setRetestUnitIdx(0);
    setRetestQIdx(0);
    setRetestCorrectCount(0);
    setRetestUnitOutcome(null);
  }

  function answerRetestQuestion(optIdx: number) {
    const q = retestQuestions[retestQIdx];
    const isCorrect = optIdx === q.correctIndex;
    const nextCorrect = isCorrect ? retestCorrectCount + 1 : retestCorrectCount;
    setRetestCorrectCount(nextCorrect);

    if (retestQIdx + 1 < retestQuestions.length) {
      setRetestQIdx((i) => i + 1);
    } else {
      const passed = nextCorrect === retestQuestions.length;
      onCompleteUnitRetest(retestUnit.id, passed);
      setRetestUnitOutcome(passed ? 'passed' : 'gap');
    }
  }

  function moveToNextRetestUnit() {
    if (retestUnitIdx + 1 < units.length) {
      setRetestUnitIdx((i) => i + 1);
      setRetestQIdx(0);
      setRetestCorrectCount(0);
      setRetestUnitOutcome(null);
    } else {
      closeGapHunter();
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-8">
      {/* Top Retest Banner + Progress */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-blue-700">
              {user.name} · {user.major}
            </p>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              فهرس الوحدات والمستويات ({toArabicDigits(`${totalCompleted} / ${lessons.length}`)} درس)
            </h1>
            <p className="text-sm text-slate-600">هدفك: {user.goal}</p>
          </div>

          <button
            type="button"
            onClick={startGapHunter}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-4 w-4 text-blue-700" />
            <span>لست راضياً عن النتيجة؟ أعد الاختبار وحدة بوحدة</span>
          </button>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-600 tabular-nums">
            <span>التقدم الكلي في المراجعة</span>
            <span>{toArabicDigits(`${progressPct}%`)}</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div className="h-full bg-blue-700 transition-all duration-300" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      </section>

      {/* Unit-by-Unit Gap Hunter Modal / Inline Panel */}
      {retestActive && retestUnit && (
        <section className="rounded-2xl border border-blue-200 bg-blue-50/40 p-6 space-y-5" aria-label="اختبار تحديد الفجوات وحدة بوحدة">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-blue-700">
                فحص وحدة بوحدة · {retestUnit.title}
              </p>
              <p className="text-xs text-slate-600">
                أجب على جميع أسئلة المستوى للانتقال التلقائي للمستوى التالي، أو تحديد الفجوة بدقة.
              </p>
            </div>
            <button
              type="button"
              onClick={closeGapHunter}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              إغلاق الفحص
            </button>
          </div>

          {retestUnitOutcome === null ? (
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="text-xs font-semibold text-slate-500 tabular-nums">
                السؤال {toArabicDigits(`${retestQIdx + 1} من ${retestQuestions.length}`)}
              </div>
              <div className="font-display text-base font-bold text-slate-900">
                {formatMathText(retestQuestions[retestQIdx].prompt, notation)}
              </div>
              <div className="space-y-2.5">
                {retestQuestions[retestQIdx].options.map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => answerRetestQuestion(idx)}
                    className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-right text-sm font-medium text-slate-900 hover:border-blue-600 hover:bg-blue-50 transition-colors"
                  >
                    <span>{formatMathText(opt, notation)}</span>
                    <ArrowLeft className="h-4 w-4 text-slate-400" />
                  </button>
                ))}
              </div>
            </div>
          ) : retestUnitOutcome === 'passed' ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 space-y-3">
              <div className="flex items-center gap-2 font-display text-base font-bold text-emerald-950">
                <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                <span>أنت متقن في {retestUnit.title}! تم تمييزها كمتقنة.</span>
              </div>
              <button
                type="button"
                onClick={moveToNextRetestUnit}
                className="min-h-[42px] rounded-xl bg-emerald-700 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-800 transition-colors"
              >
                {retestUnitIdx + 1 < units.length ? 'انتقل لاختبار الوحدة التالية ←' : 'إنهاء الفحص'}
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 space-y-3">
              <div className="font-display text-base font-bold text-amber-950">
                اكتشفنا فجوتك هنا في {retestUnit.title}!
              </div>
              <p className="text-sm text-amber-900">
                أنت قوي في المراحل السابقة، وهذه الوحدة فقط تحتاج مراجعة سريعة بأسلوبنا البصري.
              </p>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    if (!onCloseGapHunter) setInternalRetestActive(false);
                    setExpandedUnit(retestUnit.id);
                    onEnterLessonDirect(retestUnit.lessonIds[0]);
                  }}
                  className="min-h-[42px] rounded-xl bg-blue-700 px-5 py-2 text-xs font-bold text-white hover:bg-blue-800 transition-colors"
                >
                  عالج هذه الفجوة الآن
                </button>
                {retestUnitIdx + 1 < units.length && (
                  <button
                    type="button"
                    onClick={moveToNextRetestUnit}
                    className="min-h-[42px] rounded-xl border border-amber-300 bg-white px-4 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-100/50 transition-colors"
                  >
                    تخطى مؤقتاً وأكمل فحص باقي الوحدات
                  </button>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Units Roadmap */}
      <section className="space-y-4" aria-label="قائمة الوحدات والدروس">
        {units.map((unit) => {
          const unitLessons = lessons.filter((l) => unit.lessonIds.includes(l.id));
          const isMastered = masteredUnitIds.includes(unit.id);
          const isGap = gapUnitIds.includes(unit.id);
          const lessonsDoneCount = unitLessons.filter((l) => completedLessonIds.includes(l.id)).length;
          const allLessonsDone = isUnitLessonsComplete(unit, completedLessonIds);
          const isOpen = expandedUnitId === unit.id;

          return (
            <div key={unit.id} className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
              <button
                type="button"
                onClick={() => setExpandedUnit(isOpen ? -1 : unit.id)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-4 p-5 sm:p-6 text-right hover:bg-slate-50/70 transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="tabular-nums">
                      {toArabicDigits(`${lessonsDoneCount}/${unitLessons.length}`)} دروس مكتملة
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
                  <h2 className="font-display text-lg font-bold text-slate-900">{toArabicDigits(unit.title)}</h2>
                  <p className="text-sm text-slate-600">{unit.subtitle}</p>
                </div>

                <div className="shrink-0">
                  {isMastered ? (
                    <Award className="h-6 w-6 text-emerald-700" />
                  ) : (
                    <Layers className="h-6 w-6 text-slate-400" />
                  )}
                </div>
              </button>

              {isOpen && (
                <div className="border-t border-slate-100 bg-slate-50/50 p-5 sm:p-6 space-y-4">
                  <div className="grid grid-cols-1 gap-3">
                    {unitLessons.map((lesson) => {
                      const done = completedLessonIds.includes(lesson.id);
                      return (
                        <button
                          key={lesson.id}
                          type="button"
                          onClick={() => openLessonModal(lesson)}
                          className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 text-right hover:border-blue-600 transition-colors"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 text-xs text-slate-500">
                              <span>الدرس {toArabicDigits(String(lesson.id))}</span>
                              <span aria-hidden="true">·</span>
                              <span className={done ? 'font-bold text-emerald-700' : 'text-slate-500'}>
                                {done ? 'مكتمل' : 'غير مكتمل'}
                              </span>
                            </div>
                            <div className="font-display text-base font-bold text-slate-900">
                              {formatMathText(lesson.title, notation)}
                            </div>
                            <p className="text-xs text-slate-600 line-clamp-1">
                              {formatMathText(lesson.hookSummary, notation)}
                            </p>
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
                      onClick={() => onOpenUnitWorkshop(unit.id)}
                      className={`min-h-[42px] rounded-xl px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                        allLessonsDone
                          ? 'bg-blue-700 text-white hover:bg-blue-800'
                          : 'border border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      افتح الورشة والاختبار التركيبي
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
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
                الدرس {toArabicDigits(String(selectedLessonModal.id))}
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
                  <div className="text-sm font-bold text-slate-900">إجراء اختبار سريع (٣ أسئلة للعبور)</div>
                  <div className="mt-0.5 text-xs text-slate-600">
                    إذا أجبت على الـ ٣ أسئلة بنجاح، يُحسب الدرس مكتملاً وتنتقل للدرس التالي مباشرة.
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
