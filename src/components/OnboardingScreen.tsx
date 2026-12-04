import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, CheckCircle2, ChevronDown, Lock } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  GOAL_OPTIONS,
  MAJOR_OPTIONS,
  MAJOR_PRACTICAL_APPLICATIONS,
  PRESET_GOALS,
  WELCOME_INSPIRATION,
} from '../data/constants';
import { validateRealName } from '../utils/validation';
import type { OnboardingHistoryStep } from '../utils/historyNavigation';

export interface OnboardingDraft {
  nameInput: string;
  confirmedName: string;
  showWelcomeBanner: boolean;
  selectedMajor: string;
  selectedGoalType: string;
  customGoalText: string;
}

interface OnboardingScreenProps {
  initialName?: string;
  initialMajor?: string;
  initialGoal?: string;
  draft?: OnboardingDraft;
  onDraftChange?: (nextDraft: OnboardingDraft) => void;
  historyStep?: OnboardingHistoryStep;
  onHistoryStepChange?: (step: OnboardingHistoryStep) => void;
  popScrollToken?: number;
  onComplete: (data: { name: string; major: string; goal: string }) => void;
}

export function OnboardingScreen({
  initialName = '',
  initialMajor = '',
  initialGoal = '',
  draft: controlledDraft,
  onDraftChange,
  historyStep,
  onHistoryStepChange,
  popScrollToken = 0,
  onComplete,
}: OnboardingScreenProps) {
  const formSectionRef = useRef<HTMLElement>(null);
  const nameSectionRef = useRef<HTMLFormElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const majorSectionRef = useRef<HTMLDivElement>(null);
  const majorButtonRef = useRef<HTMLButtonElement>(null);
  const goalSectionRef = useRef<HTMLDivElement>(null);
  const readySectionRef = useRef<HTMLDivElement>(null);
  const customGoalInputRef = useRef<HTMLInputElement>(null);
  const nameConfirmTimerRef = useRef<number | null>(null);
  const nameFocusTimerRef = useRef<number | null>(null);
  const nameHighlightTimerRef = useRef<number | null>(null);
  const majorFocusTimerRef = useRef<number | null>(null);
  const majorHighlightTimerRef = useRef<number | null>(null);
  const lastPopScrollTokenRef = useRef(popScrollToken);

  const [internalFormOpen, setInternalFormOpen] = useState(
    Boolean(initialName || initialMajor || initialGoal)
  );
  const [internalDraft, setInternalDraft] = useState<OnboardingDraft>(() => ({
    nameInput: initialName,
    confirmedName: initialName ? initialName : '',
    showWelcomeBanner: Boolean(initialName),
    selectedMajor: MAJOR_OPTIONS.some((m) => m.label === initialMajor) ? initialMajor : '',
    selectedGoalType:
      initialGoal && !PRESET_GOALS.includes(initialGoal) ? 'custom' : initialGoal,
    customGoalText:
      initialGoal && !PRESET_GOALS.includes(initialGoal) ? initialGoal : '',
  }));

  const activeDraft = controlledDraft ?? internalDraft;
  const {
    nameInput,
    confirmedName,
    showWelcomeBanner,
    selectedMajor,
    selectedGoalType,
    customGoalText,
  } = activeDraft;

  const isFormOpen = historyStep !== undefined ? historyStep !== 'hero' : internalFormOpen;

  function updateDraft(patch: Partial<OnboardingDraft>) {
    const nextDraft = { ...activeDraft, ...patch };
    if (onDraftChange) {
      onDraftChange(nextDraft);
    } else {
      setInternalDraft(nextDraft);
    }
  }

  const [nameError, setNameError] = useState<string | null>(null);
  const [highlightName, setHighlightName] = useState(false);
  const [namePrerequisiteWarning, setNamePrerequisiteWarning] = useState(false);

  const [majorOpen, setMajorOpen] = useState(false);
  const [highlightMajor, setHighlightMajor] = useState(false);
  const [majorPrerequisiteWarning, setMajorPrerequisiteWarning] = useState(false);

  const [goalOpen, setGoalOpen] = useState(false);

  const isNameConfirmed = Boolean(confirmedName);
  const selectedMajorOption = MAJOR_OPTIONS.find((m) => m.label === selectedMajor) ?? null;
  const isMajorSelected = Boolean(isNameConfirmed && selectedMajorOption);
  const effectiveGoal = selectedGoalType === 'custom' ? customGoalText.trim() : selectedGoalType;
  const isReady = Boolean(isNameConfirmed && isMajorSelected && effectiveGoal.length >= 3);
  const practicalExamples = selectedMajorOption
    ? MAJOR_PRACTICAL_APPLICATIONS[selectedMajorOption.label] ?? []
    : [];

  function clearPendingNameConfirmTimer() {
    if (nameConfirmTimerRef.current !== null) {
      window.clearTimeout(nameConfirmTimerRef.current);
      nameConfirmTimerRef.current = null;
    }
    if (nameFocusTimerRef.current !== null) {
      window.clearTimeout(nameFocusTimerRef.current);
      nameFocusTimerRef.current = null;
    }
    if (majorFocusTimerRef.current !== null) {
      window.clearTimeout(majorFocusTimerRef.current);
      majorFocusTimerRef.current = null;
    }
  }

  function clearNameHighlight() {
    if (nameHighlightTimerRef.current !== null) {
      window.clearTimeout(nameHighlightTimerRef.current);
      nameHighlightTimerRef.current = null;
    }
    setHighlightName(false);
  }

  function triggerNameHighlight() {
    setMajorOpen(false);
    setGoalOpen(false);

    if (nameHighlightTimerRef.current !== null) {
      window.clearTimeout(nameHighlightTimerRef.current);
    }
    setHighlightName(true);
    nameHighlightTimerRef.current = window.setTimeout(() => {
      setHighlightName(false);
      nameHighlightTimerRef.current = null;
    }, 3200);

    const target = nameSectionRef.current ?? nameInputRef.current;
    target?.scrollIntoView({ behavior: 'smooth', block: 'center' });

    if (nameFocusTimerRef.current !== null) {
      window.clearTimeout(nameFocusTimerRef.current);
    }
    nameFocusTimerRef.current = window.setTimeout(() => {
      nameFocusTimerRef.current = null;
      nameInputRef.current?.focus({ preventScroll: true });
    }, 320);
  }

  function handleNameConfirm(e: React.FormEvent) {
    e.preventDefault();
    clearPendingNameConfirmTimer();
    clearMajorHighlight();
    clearNameHighlight();
    setNamePrerequisiteWarning(false);
    const res = validateRealName(nameInput);
    if (!res.valid) {
      setNameError(res.error ?? 'الاسم غير صالح');
      updateDraft({ confirmedName: '', showWelcomeBanner: false });
      return;
    }
    setNameError(null);
    updateDraft({ confirmedName: res.cleaned, showWelcomeBanner: true });
    onHistoryStepChange?.('major');
    nameConfirmTimerRef.current = window.setTimeout(() => {
      nameConfirmTimerRef.current = null;
      handleRevealMajorField();
    }, 2000);
  }

  function handleScrollToForm() {
    const wasClosed = !isFormOpen;
    if (wasClosed) {
      if (historyStep === undefined) {
        setInternalFormOpen(true);
      }
      onHistoryStepChange?.('name');
    }

    window.setTimeout(
      () => {
        const target = formSectionRef.current ?? nameInputRef.current;
        target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      },
      wasClosed ? 80 : 0
    );

    window.setTimeout(
      () => {
        nameInputRef.current?.focus({ preventScroll: true });
      },
      wasClosed ? 420 : 350
    );
  }

  useEffect(() => {
    if (!isNameConfirmed && majorOpen) {
      setMajorOpen(false);
    }
  }, [isNameConfirmed, majorOpen]);

  useEffect(() => {
    if (!isMajorSelected && goalOpen) {
      setGoalOpen(false);
    }
  }, [isMajorSelected, goalOpen]);

  useEffect(() => {
    if (popScrollToken === lastPopScrollTokenRef.current) return;
    lastPopScrollTokenRef.current = popScrollToken;

    clearPendingNameConfirmTimer();
    clearMajorHighlight();
    clearNameHighlight();
    setMajorOpen(false);
    setGoalOpen(false);

    if (historyStep === 'hero') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    window.setTimeout(() => {
      if (historyStep === 'name') {
        (nameSectionRef.current ?? formSectionRef.current)?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      } else if (historyStep === 'major') {
        (majorSectionRef.current ?? majorButtonRef.current)?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      } else if (historyStep === 'goal') {
        goalSectionRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      } else if (historyStep === 'ready') {
        (readySectionRef.current ?? goalSectionRef.current)?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }
    }, 90);
  }, [popScrollToken, historyStep]);

  useEffect(() => {
    return () => {
      clearPendingNameConfirmTimer();
      if (nameHighlightTimerRef.current !== null) {
        window.clearTimeout(nameHighlightTimerRef.current);
      }
      if (majorHighlightTimerRef.current !== null) {
        window.clearTimeout(majorHighlightTimerRef.current);
      }
    };
  }, []);

  function clearMajorHighlight() {
    if (majorHighlightTimerRef.current !== null) {
      window.clearTimeout(majorHighlightTimerRef.current);
      majorHighlightTimerRef.current = null;
    }
    setHighlightMajor(false);
  }

  function handleRevealMajorField() {
    setGoalOpen(false);

    if (majorHighlightTimerRef.current !== null) {
      window.clearTimeout(majorHighlightTimerRef.current);
    }
    setHighlightMajor(true);
    majorHighlightTimerRef.current = window.setTimeout(() => {
      setHighlightMajor(false);
      majorHighlightTimerRef.current = null;
    }, 3200);

    const target = majorSectionRef.current ?? majorButtonRef.current;
    target?.scrollIntoView({ behavior: 'smooth', block: 'center' });

    majorFocusTimerRef.current = window.setTimeout(() => {
      majorFocusTimerRef.current = null;
      majorButtonRef.current?.focus({ preventScroll: true });
    }, 320);
  }

  return (
    <main className="mx-auto max-w-6xl px-3.5 py-6 sm:px-6 sm:py-8 lg:py-10 space-y-8">
      {/* Hero Section: Centered vertical flow (1. Text block -> 2. Engineering illustration -> 3. Action button) */}
      <section dir="rtl" className="mx-auto flex max-w-3xl flex-col items-center text-center space-y-4 sm:space-y-6">
        {/* 1. Arabic Hero Text Block */}
        <div className="w-full max-w-3xl space-y-2.5 sm:space-y-3.5">
          <p className="text-xs font-semibold text-blue-700 sm:text-sm">
            لطلاب الهندسة والتقنية
          </p>
          <h1 className="font-display whitespace-nowrap text-[clamp(0.875rem,4.05vw,1.35rem)] font-bold leading-tight text-slate-900 sm:text-[1.65rem] md:text-3xl lg:text-[2.1rem]">
            الدكتور يشرح… وأنت تحاول تذكّر الأساسيات؟
          </h1>
          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            أحيانًا تعتمد فكرة المحاضرة على أساس رياضي أو فيزيائي نسيته من المدرسة. وبدل التشتت بين الكتب والفيديوهات، راجع المفاهيم التي تحتاجها وحلّ تمارينها في مكان واحد.
          </p>
        </div>

        {/* 2. Seamless Engineering/Physics Illustration */}
        <div dir="ltr" className="mx-auto w-full max-w-[260px] sm:max-w-[340px] lg:max-w-[380px]">
          <svg
            viewBox="0 0 620 420"
            role="img"
            aria-label="رسم توضيحي هندسي وفيزيائي يجمع الفرجار والمثلثات الهندسية والدوائر الكهربائية والموجات"
            className="mx-auto block h-auto max-h-[175px] w-full select-none sm:max-h-[230px] lg:max-h-[255px]"
          >
            {/* Top-left 30° right triangle */}
            <polygon
              points="20,108 148,108 148,20"
              fill="#dbeafe"
              fillOpacity="0.75"
              stroke="#0f172a"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d="M 58 108 A 38 38 0 0 0 53 89 L 20 108 Z"
              fill="#93c5fd"
              fillOpacity="0.85"
              stroke="#0f172a"
              strokeWidth="2"
            />
            <text
              x="70"
              y="98"
              fill="#0f172a"
              fontSize="16"
              fontWeight="700"
              fontFamily="IBM Plex Sans Arabic, sans-serif"
            >
              ٣٠°
            </text>

            {/* Coordinate axes (bottom-left) */}
            <g stroke="#0f172a" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round" fill="none">
              <line x1="62" y1="382" x2="62" y2="142" />
              <polyline points="55,154 62,142 69,154" />
              <line x1="42" y1="366" x2="252" y2="366" />
              <polyline points="240,359 252,366 240,373" />
            </g>
            <text
              x="40"
              y="152"
              fill="#0f172a"
              fontSize="18"
              fontWeight="700"
              fontFamily="IBM Plex Sans Arabic, sans-serif"
            >
              ص
            </text>
            <text
              x="252"
              y="388"
              fill="#0f172a"
              fontSize="18"
              fontWeight="700"
              fontFamily="IBM Plex Sans Arabic, sans-serif"
            >
              س
            </text>

            {/* Precision geometric drafting compass */}
            <g>
              {/* Steel needle tip on left leg */}
              <polygon points="103,335 113,339 98,366" fill="#334155" stroke="#0f172a" strokeWidth="2" />
              {/* Left compass leg */}
              <polygon
                points="154,174 167,178 117,340 101,334"
                fill="#1d4ed8"
                stroke="#0f172a"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              {/* Right compass leg */}
              <polygon
                points="182,174 169,178 214,328 230,322"
                fill="#1d4ed8"
                stroke="#0f172a"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              {/* Adjustment crossbar & thumbwheel */}
              <line x1="120" y1="234" x2="216" y2="234" stroke="#0f172a" strokeWidth="3.2" strokeLinecap="round" />
              <rect x="163" y="220" width="10" height="28" rx="4" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
              {/* Compass top grip & hinge */}
              <rect x="161" y="102" width="14" height="26" rx="4" fill="#1e293b" stroke="#0f172a" strokeWidth="2.5" />
              <rect x="150" y="128" width="36" height="48" rx="10" fill="#1e293b" stroke="#0f172a" strokeWidth="3" />
              <circle cx="168" cy="152" r="10" fill="#f8fafc" stroke="#0f172a" strokeWidth="2.5" />
              {/* Pencil attachment on right leg */}
              <rect x="225" y="250" width="15" height="78" rx="3" fill="#1e293b" stroke="#0f172a" strokeWidth="2.5" />
              <rect x="225" y="242" width="15" height="11" rx="2" fill="#059669" stroke="#0f172a" strokeWidth="2.5" />
              <rect x="216" y="294" width="29" height="14" rx="3" fill="#1d4ed8" stroke="#0f172a" strokeWidth="2.5" />
              <polygon points="225,328 240,328 232.5,365" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2.5" strokeLinejoin="round" />
              <polygon points="230,351 235,351 232.5,365" fill="#0f172a" />
            </g>

            {/* RLC circuit schematic (top-right) */}
            <g stroke="#0f172a" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
              <circle cx="272" cy="56" r="6" fill="#f8fafc" />
              <line x1="278" y1="56" x2="306" y2="56" />
              {/* Resistor */}
              <polyline points="306,56 314,40 326,72 338,40 350,72 362,40 370,56" />
              <line x1="370" y1="56" x2="402" y2="56" />
              {/* Capacitor */}
              <line x1="402" y1="34" x2="402" y2="78" />
              <line x1="418" y1="34" x2="418" y2="78" />
              <line x1="418" y1="56" x2="448" y2="56" />
              {/* Inductor */}
              <path d="M 448 56 A 13 13 0 0 1 474 56 A 13 13 0 0 1 500 56 A 13 13 0 0 1 526 56" />
              <line x1="526" y1="56" x2="564" y2="56" />
              <circle cx="570" cy="56" r="6" fill="#f8fafc" />
            </g>

            {/* Sine wave on coordinate axes (middle-right) */}
            <g>
              <g stroke="#0f172a" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round" fill="none">
                <line x1="314" y1="286" x2="314" y2="122" />
                <polyline points="307,134 314,122 321,134" />
                <line x1="290" y1="204" x2="594" y2="204" />
                <polyline points="582,197 594,204 582,211" />
              </g>
              <text
                x="292"
                y="134"
                fill="#0f172a"
                fontSize="18"
                fontWeight="700"
                fontFamily="IBM Plex Sans Arabic, sans-serif"
              >
                ص
              </text>
              <text
                x="592"
                y="228"
                fill="#0f172a"
                fontSize="18"
                fontWeight="700"
                fontFamily="IBM Plex Sans Arabic, sans-serif"
              >
                س
              </text>
              <path
                d="M 314 204 C 336 138, 356 138, 378 204 C 400 270, 420 270, 442 204 C 464 138, 484 138, 506 204 C 528 270, 548 270, 570 204"
                fill="none"
                stroke="#1d4ed8"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
            </g>

            {/* Bottom-right physics vector arrows & 45° triangle */}
            <g>
              {/* Vector arrows */}
              <line x1="300" y1="336" x2="430" y2="336" stroke="#0f172a" strokeWidth="3.5" strokeLinecap="round" />
              <polygon points="424,326 446,336 424,346" fill="#059669" stroke="#0f172a" strokeWidth="2.5" strokeLinejoin="round" />

              <line x1="300" y1="384" x2="404" y2="384" stroke="#0f172a" strokeWidth="3.5" strokeLinecap="round" />
              <polygon points="398,374 420,384 398,394" fill="#1d4ed8" stroke="#0f172a" strokeWidth="2.5" strokeLinejoin="round" />

              <line x1="454" y1="392" x2="454" y2="328" stroke="#0f172a" strokeWidth="3.5" strokeLinecap="round" />
              <polygon points="444,334 454,312 464,334" fill="#059669" stroke="#0f172a" strokeWidth="2.5" strokeLinejoin="round" />

              {/* 45° Right Triangle */}
              <polygon
                points="488,392 588,392 588,298"
                fill="#d1fae5"
                fillOpacity="0.8"
                stroke="#0f172a"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <path
                d="M 522 392 A 34 34 0 0 0 512 369 L 488 392 Z"
                fill="#059669"
                fillOpacity="0.85"
                stroke="#0f172a"
                strokeWidth="2"
              />
              <text
                x="532"
                y="381"
                fill="#0f172a"
                fontSize="16"
                fontWeight="700"
                fontFamily="IBM Plex Sans Arabic, sans-serif"
              >
                ٤٥°
              </text>
            </g>
          </svg>
        </div>

        {/* 3. Action Button right below the illustration */}
        <div className="flex justify-center">
          <button
            type="button"
            aria-expanded={isFormOpen}
            onClick={handleScrollToForm}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-blue-700 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-600/30 cursor-pointer"
          >
            <span>ابدا وأدخل بياناتك</span>
            <ArrowDown className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Onboarding Step Card (smoothly expands/slides down when triggered) */}
      <AnimatePresence initial={false}>
        {isFormOpen && (
          <motion.section
            ref={formSectionRef}
            initial={{ opacity: 0, height: 0, y: -12 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0, y: -12 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto max-w-3xl overflow-hidden"
          >
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
          {/* Step 1: Real Name */}
          <form
            ref={nameSectionRef}
            onSubmit={handleNameConfirm}
            className={`space-y-3 rounded-2xl border p-3.5 -mx-3.5 transition-all duration-500 ${
              highlightName
                ? 'border-blue-500 bg-blue-50/70 ring-4 ring-blue-500/20 shadow-sm'
                : 'border-transparent bg-transparent ring-0'
            }`}
          >
            <label htmlFor="student-name-input" className="block text-sm font-semibold text-slate-900">
              ١. أدخل اسمك
            </label>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <input
                ref={nameInputRef}
                id="student-name-input"
                type="text"
                value={nameInput}
                onChange={(e) => {
                  const nextVal = e.target.value;
                  clearPendingNameConfirmTimer();
                  if (highlightName) clearNameHighlight();
                  if (namePrerequisiteWarning) setNamePrerequisiteWarning(false);
                  if (highlightMajor) clearMajorHighlight();
                  if (nameError) setNameError(null);
                  updateDraft({
                    nameInput: nextVal,
                    ...(confirmedName ? { confirmedName: '' } : {}),
                    ...(showWelcomeBanner ? { showWelcomeBanner: false } : {}),
                  });
                }}
                placeholder="مثال: محمد أو سارة"
                className={`min-h-[44px] flex-1 rounded-xl border bg-white px-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 transition-colors ${
                  highlightName ? 'border-blue-500' : 'border-slate-300'
                }`}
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

          {/* Welcome Banner: dynamically pops in only after valid name confirmation */}
          <AnimatePresence initial={false}>
            {showWelcomeBanner && confirmedName && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: -8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: -6 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-1.5"
              >
                <div className="flex items-center gap-2 text-base font-bold text-emerald-950">
                  <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0" />
                  <span>أهلاً وسهلاً بك يا {confirmedName}</span>
                </div>
                <p className="text-sm leading-relaxed text-emerald-900">{WELCOME_INSPIRATION}</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Step 2: Strict Major Dropdown (locked until valid name is confirmed) */}
          <div
            ref={majorSectionRef}
            className={`space-y-2 rounded-2xl border p-3.5 -mx-3.5 transition-all duration-500 ${
              highlightMajor
                ? 'border-blue-500 bg-blue-50/70 ring-4 ring-blue-500/20 shadow-sm'
                : 'border-transparent bg-transparent ring-0'
            }`}
          >
            <span
              className={`block text-sm font-semibold transition-colors ${
                isNameConfirmed ? 'text-slate-900' : 'text-slate-400'
              }`}
            >
              ٢. اختر تخصصك الجامعي
            </span>
            <button
              ref={majorButtonRef}
              type="button"
              aria-disabled={!isNameConfirmed}
              aria-expanded={isNameConfirmed && majorOpen}
              onClick={() => {
                if (!isNameConfirmed) {
                  setMajorOpen(false);
                  setGoalOpen(false);
                  setNamePrerequisiteWarning(true);
                  triggerNameHighlight();
                  return;
                }
                setNamePrerequisiteWarning(false);
                setMajorOpen((o) => !o);
                setGoalOpen(false);
                if (highlightMajor) clearMajorHighlight();
                if (majorPrerequisiteWarning) setMajorPrerequisiteWarning(false);
              }}
              className={`flex min-h-[44px] w-full items-center justify-between rounded-xl border px-4 py-2.5 text-sm font-medium transition-all ${
                !isNameConfirmed
                  ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                  : highlightMajor
                    ? 'border-blue-500 bg-white text-slate-800 hover:bg-slate-50 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 cursor-pointer'
                    : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 cursor-pointer'
              }`}
            >
              {!isNameConfirmed ? (
                <span>أكد اسمك أولاً لاختيار التخصص</span>
              ) : selectedMajorOption ? (
                <span className="flex items-center gap-2">
                  <span aria-hidden="true" className="text-base leading-none">
                    {selectedMajorOption.icon}
                  </span>
                  <span>{selectedMajorOption.label}</span>
                </span>
              ) : (
                <span className="text-slate-500">اختر تخصصك الجامعي</span>
              )}
              {isNameConfirmed ? (
                <ChevronDown className={`h-4 w-4 text-slate-500 transition-transform ${majorOpen ? 'rotate-180' : ''}`} />
              ) : (
                <Lock className="h-4 w-4 text-slate-400 shrink-0" />
              )}
            </button>

            {namePrerequisiteWarning && !isNameConfirmed && (
              <p role="alert" className="text-xs font-medium text-blue-700">
                يرجى إدخال وتأكيد اسمك أولاً قبل اختيار التخصص.
              </p>
            )}

            <AnimatePresence initial={false}>
              {isNameConfirmed && majorOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {MAJOR_OPTIONS.map((m) => (
                        <button
                          key={m.label}
                          type="button"
                          onClick={() => {
                            updateDraft({ selectedMajor: m.label });
                            setMajorOpen(false);
                            clearMajorHighlight();
                            setMajorPrerequisiteWarning(false);
                            onHistoryStepChange?.('goal');
                          }}
                          className={`flex min-h-[42px] items-center gap-2.5 rounded-lg px-3 py-2 text-right text-xs font-medium transition-colors ${
                            selectedMajor === m.label
                              ? 'bg-blue-700 text-white'
                              : 'bg-white text-slate-800 hover:bg-blue-50'
                          }`}
                        >
                          <span aria-hidden="true" className="text-base leading-none shrink-0">
                            {m.icon}
                          </span>
                          <span>{m.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Goal Guidance Message: dynamically pops in once a valid major is selected */}
          <AnimatePresence initial={false}>
            {isMajorSelected && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: -8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: -6 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="rounded-xl border border-blue-200 bg-blue-50/70 p-4"
              >
                <div className="flex items-start gap-2.5 text-sm font-medium leading-relaxed text-blue-950">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 text-blue-700 shrink-0" />
                  <p>
                    أهلا وسهلا يا مهندس/ ـة {confirmedName}، اكتب الآن هدفك من التعلم؛ فهدفك هو الدافع الذي يساعدك على إكمال رحلتك بثبات.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Step 3: Goal Dropdown + Custom Goal (locked until major is selected) */}
          <div ref={goalSectionRef} className="space-y-2">
            <span
              className={`block text-sm font-semibold transition-colors ${
                isMajorSelected ? 'text-slate-900' : 'text-slate-400'
              }`}
            >
              ٣. أدخل هدفك من هذه المراجعة
            </span>
            <button
              type="button"
              aria-disabled={!isMajorSelected}
              aria-expanded={isMajorSelected && goalOpen}
              onClick={() => {
                if (!isNameConfirmed) {
                  setGoalOpen(false);
                  setNamePrerequisiteWarning(true);
                  triggerNameHighlight();
                  return;
                }
                if (!isMajorSelected) {
                  setGoalOpen(false);
                  setMajorPrerequisiteWarning(true);
                  handleRevealMajorField();
                  return;
                }
                setMajorPrerequisiteWarning(false);
                setGoalOpen((o) => !o);
                setMajorOpen(false);
              }}
              className={`flex min-h-[44px] w-full items-center justify-between rounded-xl border px-4 py-2.5 text-sm font-medium transition-all ${
                isMajorSelected
                  ? 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50 cursor-pointer'
                  : 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
            >
              <span>
                {!isMajorSelected
                  ? 'اختر تخصصك أولاً لتحديد هدفك'
                  : selectedGoalType === 'custom'
                    ? 'كتابة هدف خاص'
                    : selectedGoalType || 'اختر هدفك أو اكتبه بنفسك'}
              </span>
              {isMajorSelected ? (
                <ChevronDown className={`h-4 w-4 text-slate-500 transition-transform ${goalOpen ? 'rotate-180' : ''}`} />
              ) : (
                <Lock className="h-4 w-4 text-slate-400 shrink-0" />
              )}
            </button>

            {majorPrerequisiteWarning && !isMajorSelected && (
              <p role="alert" className="text-xs font-medium text-blue-700">
                يرجى اختيار تخصصك أولاً لفتح حدد هدفك.
              </p>
            )}

            <AnimatePresence initial={false}>
              {isMajorSelected && goalOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {GOAL_OPTIONS.map((g) => {
                        const isSelected = g.isCustom
                          ? selectedGoalType === 'custom'
                          : selectedGoalType === g.title;

                        return (
                          <button
                            key={g.title}
                            type="button"
                            onClick={() => {
                              if (g.isCustom) {
                                updateDraft({ selectedGoalType: 'custom' });
                                setGoalOpen(false);
                                if (customGoalText.trim().length >= 3) {
                                  onHistoryStepChange?.('ready');
                                }
                                window.setTimeout(() => {
                                  customGoalInputRef.current?.focus();
                                }, 80);
                              } else {
                                updateDraft({ selectedGoalType: g.title });
                                setGoalOpen(false);
                                onHistoryStepChange?.('ready');
                              }
                            }}
                            className={`flex flex-col items-start justify-between gap-1.5 rounded-xl border p-4 text-right transition-all ${
                              g.isCustom ? 'sm:col-span-2' : ''
                            } ${
                              isSelected
                                ? 'border-blue-600 bg-blue-50/90 ring-2 ring-blue-600/20 shadow-sm'
                                : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50/80'
                            }`}
                          >
                            <div className="flex w-full items-center justify-between gap-2">
                              <span
                                className={`text-sm font-bold leading-snug ${
                                  isSelected ? 'text-blue-950' : 'text-slate-900'
                                }`}
                              >
                                {g.title}
                              </span>
                              {isSelected && (
                                <CheckCircle2 className="h-4 w-4 text-blue-700 shrink-0" />
                              )}
                            </div>
                            <p
                              className={`text-xs leading-relaxed ${
                                isSelected ? 'text-blue-900' : 'text-slate-600'
                              }`}
                            >
                              {g.description}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {isMajorSelected && selectedGoalType === 'custom' && (
              <div className="pt-1">
                <label htmlFor="custom-goal-input" className="sr-only">
                  اكتب هدفك الشخصي
                </label>
                <input
                  ref={customGoalInputRef}
                  id="custom-goal-input"
                  type="text"
                  value={customGoalText}
                  onChange={(e) => {
                    const nextGoal = e.target.value;
                    updateDraft({ customGoalText: nextGoal });
                    if (isNameConfirmed && isMajorSelected && nextGoal.trim().length >= 3 && historyStep !== 'ready') {
                      onHistoryStepChange?.('ready');
                    }
                  }}
                  placeholder="اكتب هدفك هنا (مثلاً: التفوق في مقرر تفاضل ١)..."
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
            )}
          </div>

          {/* Step 4: Encouragement Banner + Practical Application Card + Primary Next-Step CTA (revealed after goal selection) */}
          <AnimatePresence initial={false}>
            {isReady && selectedMajorOption && (
              <motion.div
                ref={readySectionRef}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-4 pt-2 border-t border-slate-100"
              >
                {/* Goal Encouragement Banner */}
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/75 p-4">
                  <p className="text-sm font-semibold leading-relaxed text-emerald-950">
                    ✨ رائع! اجعل هدفك دافعك الدائم؛ وإليك كيف تُستخدم الأساسيات في تخصصك.
                  </p>
                </div>

                {/* Practical Application Card */}
                <section
                  aria-label="تطبيق عملي"
                  className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-slate-900">
                      كيف تُستخدم أساسيات اليوم في تخصص {selectedMajorOption.label}
                    </h3>
                    <span className="inline-flex items-center rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-800 shrink-0">
                      تطبيق عملي
                    </span>
                  </div>

                  <ol className="space-y-3">
                    {practicalExamples.map((example, idx) => {
                      const arabicNumber = ['١', '٢', '٣'][idx] ?? String(idx + 1);
                      return (
                        <li
                          key={example.id}
                          className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 sm:p-4"
                        >
                          <span
                            aria-hidden="true"
                            className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-blue-700 text-xs font-bold text-white"
                          >
                            {arabicNumber}
                          </span>
                          <p className="min-w-0 flex-1 text-right text-sm leading-relaxed text-slate-800">
                            {example.segments.map((segment, segIdx) =>
                              segment.highlight ? (
                                <strong key={segIdx} className="font-bold text-amber-700">
                                  {segment.text}
                                </strong>
                              ) : (
                                <span key={segIdx}>{segment.text}</span>
                              )
                            )}
                          </p>
                        </li>
                      );
                    })}
                  </ol>
                </section>

                {/* Primary Next-Step Button */}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      onComplete({
                        name: confirmedName,
                        major: selectedMajorOption.label,
                        goal: effectiveGoal,
                      })
                    }
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-600/30 cursor-pointer"
                  >
                    <span>ابدأ التقييم التشخيصي</span>
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </main>
  );
}
