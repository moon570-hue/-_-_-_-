import { useState } from 'react';
import { ArrowLeft, CheckCircle2, ChevronDown } from 'lucide-react';
import {
  ENGINEERING_MAJORS,
  PRESET_GOALS,
  TECH_MAJORS,
  WELCOME_INSPIRATION,
} from '../data/constants';
import { validateRealName } from '../utils/validation';

interface OnboardingScreenProps {
  initialName?: string;
  initialMajor?: string;
  initialGoal?: string;
  onComplete: (data: { name: string; major: string; goal: string }) => void;
}

export function OnboardingScreen({
  initialName = '',
  initialMajor = '',
  initialGoal = '',
  onComplete,
}: OnboardingScreenProps) {
  const [nameInput, setNameInput] = useState(initialName);
  const [confirmedName, setConfirmedName] = useState(initialName ? initialName : '');
  const [nameError, setNameError] = useState<string | null>(null);

  const [majorOpen, setMajorOpen] = useState(false);
  const [selectedMajor, setSelectedMajor] = useState(initialMajor);

  const [goalOpen, setGoalOpen] = useState(false);
  const [selectedGoalType, setSelectedGoalType] = useState<string>(
    initialGoal && !PRESET_GOALS.includes(initialGoal) ? 'custom' : initialGoal
  );
  const [customGoalText, setCustomGoalText] = useState(
    initialGoal && !PRESET_GOALS.includes(initialGoal) ? initialGoal : ''
  );

  const effectiveGoal = selectedGoalType === 'custom' ? customGoalText.trim() : selectedGoalType;
  const isReady = Boolean(confirmedName && selectedMajor && effectiveGoal.length >= 3);

  function handleNameConfirm(e: React.FormEvent) {
    e.preventDefault();
    const res = validateRealName(nameInput);
    if (!res.valid) {
      setNameError(res.error ?? 'الاسم غير صالح');
      setConfirmedName('');
      return;
    }
    setNameError(null);
    setConfirmedName(res.cleaned);
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:py-14">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-start">
        {/* Right Column (RTL primary narrative) */}
        <section className="lg:col-span-5 space-y-5">
          <p className="text-xs font-semibold text-blue-700">
            منهج تأسيس مكثف لطلاب الهندسة والتقنية
          </p>
          <h1 className="font-display text-3xl font-bold leading-tight text-slate-900 sm:text-4xl">
            افهم لماذا اخترع الإنسان الرياضيات قبل أن تحفظ قوانينها.
          </h1>
          <p className="text-base leading-relaxed text-slate-600">
            إذا دخلت سنتك الأولى في الهندسة أو التقنية ووجدت فجوات من المدرسة تعرقلك في المحاضرات،
            فهذا المسار يربط الرموز الجافة بحدس بصري واضح وبأسلوب قصصي ممتع دون تشتت بين الكتب.
          </p>

          <div className="border-t border-slate-200 pt-5 grid grid-cols-2 gap-4 text-center">
            <div>
              <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">٦</div>
              <div className="mt-0.5 text-xs text-slate-500">وحدات مترابطة</div>
            </div>
            <div>
              <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">١٤</div>
              <div className="mt-0.5 text-xs text-slate-500">درساً تفاعلياً</div>
            </div>
          </div>
        </section>

        {/* Left Column: Onboarding Step Card */}
        <section className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
          {/* Step 1: Real Name */}
          <form onSubmit={handleNameConfirm} className="space-y-3">
            <label htmlFor="student-name-input" className="block text-sm font-semibold text-slate-900">
              ١. أدخل اسمك الحقيقي
            </label>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <input
                id="student-name-input"
                type="text"
                value={nameInput}
                onChange={(e) => {
                  setNameInput(e.target.value);
                  if (nameError) setNameError(null);
                  if (confirmedName) setConfirmedName('');
                }}
                placeholder="مثال: محمد أو سارة"
                className="min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                تأكيد الاسم
              </button>
            </div>
            {nameError && (
              <p role="alert" className="text-xs font-medium text-rose-700">
                {nameError}
              </p>
            )}
          </form>

          {/* Welcome Dropdown / Banner after name validation */}
          {confirmedName && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-base font-bold text-emerald-950">
                <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0" />
                <span>أهلاً وسهلاً بك يا {confirmedName}</span>
              </div>
              <p className="text-sm leading-relaxed text-emerald-900">{WELCOME_INSPIRATION}</p>
            </div>
          )}

          {/* Step 2: Major Dropdown */}
          <div className="space-y-2">
            <span className="block text-sm font-semibold text-slate-900">
              ٢. اختر تخصصك الجامعي
            </span>
            <button
              type="button"
              onClick={() => {
                setMajorOpen((o) => !o);
                setGoalOpen(false);
              }}
              aria-expanded={majorOpen}
              className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors"
            >
              <span>{selectedMajor || 'اختر تخصصك (الهندسة أو التقنية)'}</span>
              <ChevronDown className={`h-4 w-4 text-slate-500 transition-transform ${majorOpen ? 'rotate-180' : ''}`} />
            </button>

            {majorOpen && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-3">
                <div>
                  <div className="mb-1.5 text-xs font-semibold text-slate-500">التخصصات الهندسية</div>
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {ENGINEERING_MAJORS.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          setSelectedMajor(m);
                          setMajorOpen(false);
                        }}
                        className={`min-h-[40px] rounded-lg px-3 py-2 text-right text-xs font-medium transition-colors ${
                          selectedMajor === m
                            ? 'bg-blue-700 text-white'
                            : 'bg-white text-slate-800 hover:bg-blue-50'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="mb-1.5 text-xs font-semibold text-slate-500">التخصصات التقنية</div>
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {TECH_MAJORS.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          setSelectedMajor(m);
                          setMajorOpen(false);
                        }}
                        className={`min-h-[40px] rounded-lg px-3 py-2 text-right text-xs font-medium transition-colors ${
                          selectedMajor === m
                            ? 'bg-blue-700 text-white'
                            : 'bg-white text-slate-800 hover:bg-blue-50'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Step 3: Goal Dropdown + Custom Goal */}
          <div className="space-y-2">
            <span className="block text-sm font-semibold text-slate-900">
              ٣. أدخل هدفك من هذه المراجعة
            </span>
            <button
              type="button"
              onClick={() => {
                setGoalOpen((o) => !o);
                setMajorOpen(false);
              }}
              aria-expanded={goalOpen}
              className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors"
            >
              <span>
                {selectedGoalType === 'custom'
                  ? 'هدف مخصص (اكتب هدفك بالأسفل)'
                  : selectedGoalType || 'اختر هدفك أو اكتبه بنفسك'}
              </span>
              <ChevronDown className={`h-4 w-4 text-slate-500 transition-transform ${goalOpen ? 'rotate-180' : ''}`} />
            </button>

            {goalOpen && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1.5">
                {PRESET_GOALS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => {
                      setSelectedGoalType(g);
                      setGoalOpen(false);
                    }}
                    className={`min-h-[40px] w-full rounded-lg px-3 py-2 text-right text-xs font-medium transition-colors ${
                      selectedGoalType === g
                        ? 'bg-blue-700 text-white'
                        : 'bg-white text-slate-800 hover:bg-blue-50'
                    }`}
                  >
                    {g}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedGoalType('custom');
                    setGoalOpen(false);
                  }}
                  className={`min-h-[40px] w-full rounded-lg px-3 py-2 text-right text-xs font-semibold transition-colors ${
                    selectedGoalType === 'custom'
                      ? 'bg-blue-700 text-white'
                      : 'bg-white text-blue-800 hover:bg-blue-50'
                  }`}
                >
                  هدف آخر (اكتب هدفك بنفسك)
                </button>
              </div>
            )}

            {selectedGoalType === 'custom' && (
              <div className="pt-1">
                <label htmlFor="custom-goal-input" className="sr-only">
                  اكتب هدفك الشخصي
                </label>
                <input
                  id="custom-goal-input"
                  type="text"
                  value={customGoalText}
                  onChange={(e) => setCustomGoalText(e.target.value)}
                  placeholder="اكتب هدفك هنا (مثلاً: التفوق في مقرر تفاضل ١)..."
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
            )}
          </div>

          {/* Step 4: Start CTA */}
          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={!isReady}
              onClick={() =>
                onComplete({
                  name: confirmedName,
                  major: selectedMajor,
                  goal: effectiveGoal,
                })
              }
              className={`flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-bold transition-colors ${
                isReady
                  ? 'bg-blue-700 text-white hover:bg-blue-800'
                  : 'cursor-not-allowed bg-slate-100 text-slate-400'
              }`}
            >
              <span>ابدأ رحلتك</span>
              <ArrowLeft className="h-4 w-4" />
            </button>
            {!isReady && (
              <p className="mt-2 text-center text-xs text-slate-500">
                أكمل تأكيد الاسم واختيار التخصص والهدف لتفعيل زر ابدأ رحلتك.
              </p>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
