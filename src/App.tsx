import { useEffect, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import type { AppScreen, NotationMode, QuickTestSummary, QuizQuestion, UserProfile } from './types';
import { ALL_LESSONS, ALL_UNITS, QUICK_TEST_14_QUESTIONS } from './data/unitsData';
import { MAJOR_OPTIONS, PRESET_GOALS } from './data/constants';
import { buildShuffledQuickTestQuestions, getWarmupLessonId } from './utils/curriculum';
import {
  clearQuickTestSession,
  createQuickTestSession,
  loadQuickTestSession,
  updateQuickTestProgress,
} from './utils/quickTestTimer';
import { preloadMajorExamplesForLesson } from './utils/majorExamplesCache';
import {
  applyPopStateToStack,
  areRoutesEquivalent,
  buildUrlWithRouteHash,
  createHistoryStackState,
  createRoute,
  createSeededInitialStack,
  findBackDeltaToPredicate,
  findForwardDeltaToPredicate,
  isValidHistoryRoute,
  pushRouteToStack,
  replaceRouteInStack,
  type AppHistoryRoute,
  type HistoryStackState,
  type OnboardingHistoryStep,
  type WorkshopStep,
} from './utils/historyNavigation';
import { TopBar } from './components/TopBar';
import { OnboardingScreen, type OnboardingDraft } from './components/OnboardingScreen';
import { SubjectAndPathScreen } from './components/SubjectAndPathScreen';
import { QuickTestResultsScreen, QuickTestScreen } from './components/QuickTestScreen';
import { CurriculumIndexScreen } from './components/CurriculumIndexScreen';
import { LessonPlayerScreen } from './components/LessonPlayerScreen';
import { UnitSynthesisScreen } from './components/UnitSynthesisScreen';
import { AnchorVaultScreen, GraduationScreen } from './components/AnchorVaultAndGraduation';

const STORAGE_KEY = 'math_bridge_state_v1';
const SESSION_HISTORY_KEY = 'math_bridge_history_stack_v1';
const SESSION_SUMMARY_KEY = 'math_bridge_quick_test_summary_v1';
const SESSION_QT_QUESTIONS_KEY = 'math_bridge_quick_test_questions_v1';
const SESSION_QT_IS_RETAKE_KEY = 'math_bridge_quick_test_is_retake_v1';

function loadSessionPendingQuickTestIsRetake(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return sessionStorage.getItem(SESSION_QT_IS_RETAKE_KEY) === '1';
  } catch {
    return false;
  }
}

function loadSessionHistoryStack(
  hasUser: boolean,
  persisted?: PersistedState
): HistoryStackState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(SESSION_HISTORY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<HistoryStackState>;
    if (
      !parsed ||
      !Array.isArray(parsed.entries) ||
      parsed.entries.length === 0 ||
      typeof parsed.cursor !== 'number' ||
      parsed.cursor < 0 ||
      parsed.cursor >= parsed.entries.length ||
      typeof parsed.nextSeq !== 'number'
    ) {
      return null;
    }
    if (!parsed.entries.every((e) => isValidHistoryRoute(e))) {
      return null;
    }
    const active = parsed.entries[parsed.cursor];
    if (!active || active.isExitSentinel) return null;
    if (!hasUser && active.screen !== 'onboarding') return null;

    const savedSummary = loadSessionQuickTestSummary();
    const isLocked = Boolean(persisted?.assessmentLocked || savedSummary?.isRetake);
    const hasCompletedQT = Boolean(persisted?.hasCompletedQuickTest || savedSummary !== null);
    const savedQt = loadQuickTestSession();
    const hasLiveQt = Boolean(savedQt && savedQt.endTimestamp > Date.now());

    if (active.screen === 'quick-test' && (isLocked || (hasCompletedQT && !hasLiveQt))) {
      const targetScreen: AppScreen = savedSummary ? 'test-results' : 'index';
      const fallbackRoute = createRoute(
        {
          ...active,
          screen: targetScreen,
          indexSubView: 'none',
          openUnitRetestOnIndex: false,
        },
        parsed.nextSeq
      );
      return {
        entries: [...parsed.entries.slice(0, parsed.cursor), fallbackRoute],
        cursor: parsed.cursor,
        nextSeq: parsed.nextSeq + 1,
      };
    }

    if (isLocked && active.indexSubView === 'gap-hunter') {
      const cleaned = createRoute(
        {
          ...active,
          indexSubView: 'none',
          openUnitRetestOnIndex: false,
        },
        active.seq
      );
      const nextEntries = [...parsed.entries];
      nextEntries[parsed.cursor] = cleaned;
      return {
        entries: nextEntries,
        cursor: parsed.cursor,
        nextSeq: parsed.nextSeq,
      };
    }

    return {
      entries: parsed.entries,
      cursor: parsed.cursor,
      nextSeq: parsed.nextSeq,
    };
  } catch {
    return null;
  }
}

function loadSessionQuickTestSummary(): QuickTestSummary | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(SESSION_SUMMARY_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as QuickTestSummary;
  } catch {
    return null;
  }
}

function loadSessionQuickTestQuestions(): QuizQuestion[] {
  if (typeof window === 'undefined') return QUICK_TEST_14_QUESTIONS;
  try {
    const raw = sessionStorage.getItem(SESSION_QT_QUESTIONS_KEY);
    if (!raw) return QUICK_TEST_14_QUESTIONS;
    const parsed = JSON.parse(raw) as QuizQuestion[];
    if (Array.isArray(parsed) && parsed.length === QUICK_TEST_14_QUESTIONS.length) {
      return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return QUICK_TEST_14_QUESTIONS;
}

interface PersistedState {
  user: UserProfile | null;
  hasSelectedNotation?: boolean;
  hasCompletedQuickTest?: boolean;
  assessmentLocked?: boolean;
  completedLessonIds: number[];
  masteredUnitIds: number[];
  gapUnitIds: number[];
  savedAnchorLessonIds: number[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as PersistedState;
    }
  } catch {
    // Ignore corrupted storage
  }
  return {
    user: null,
    hasSelectedNotation: false,
    hasCompletedQuickTest: false,
    assessmentLocked: false,
    completedLessonIds: [],
    masteredUnitIds: [],
    gapUnitIds: [],
    savedAnchorLessonIds: [],
  };
}

function createInitialDraftFromUser(user: UserProfile | null): OnboardingDraft {
  if (!user) {
    return {
      nameInput: '',
      confirmedName: '',
      showWelcomeBanner: false,
      selectedMajor: '',
      selectedGoalType: '',
      customGoalText: '',
    };
  }
  const matchedMajor = MAJOR_OPTIONS.some((m) => m.label === user.major) ? user.major : '';
  const isPresetGoal = PRESET_GOALS.includes(user.goal);
  return {
    nameInput: user.name,
    confirmedName: user.name,
    showWelcomeBanner: Boolean(user.name),
    selectedMajor: matchedMajor,
    selectedGoalType: user.goal ? (isPresetGoal ? user.goal : 'custom') : '',
    customGoalText: user.goal && !isPresetGoal ? user.goal : '',
  };
}

function clampOnboardingStep(
  requested: OnboardingHistoryStep,
  draft: OnboardingDraft
): OnboardingHistoryStep {
  if (requested === 'hero') return 'hero';
  const hasConfirmedName = Boolean(draft.confirmedName);
  if (!hasConfirmedName) return 'name';

  const hasValidMajor = MAJOR_OPTIONS.some((m) => m.label === draft.selectedMajor);
  if (!hasValidMajor) {
    return requested === 'name' ? 'name' : 'major';
  }

  const effectiveGoal =
    draft.selectedGoalType === 'custom' ? draft.customGoalText.trim() : draft.selectedGoalType;
  const hasValidGoal = effectiveGoal.length >= 3;
  if (!hasValidGoal) {
    if (requested === 'name' || requested === 'major') return requested;
    return 'goal';
  }

  return requested;
}

function buildInitialRoute(
  isAutostart: boolean,
  hasUser: boolean,
  persisted?: PersistedState
): AppHistoryRoute {
  const savedSummary = loadSessionQuickTestSummary();
  const isLocked = Boolean(persisted?.assessmentLocked || savedSummary?.isRetake);
  const hasCompletedQT = Boolean(persisted?.hasCompletedQuickTest || savedSummary !== null);
  const savedSession = loadQuickTestSession();
  const hasLiveQt = Boolean(savedSession && savedSession.endTimestamp > Date.now());

  if (typeof window !== 'undefined' && isValidHistoryRoute(window.history.state)) {
    const existing = window.history.state;
    if (isAutostart && existing.screen === 'onboarding') {
      return createRoute({ ...existing, screen: 'index' }, existing.seq);
    }
    if (!hasUser && !isAutostart && existing.screen !== 'onboarding') {
      return createRoute({ screen: 'onboarding', onboardingStep: 'hero' }, existing.seq);
    }
    if (existing.screen === 'quick-test' && (isLocked || (hasCompletedQT && !hasLiveQt))) {
      return createRoute(
        {
          ...existing,
          screen: savedSummary ? 'test-results' : 'index',
          indexSubView: 'none',
          openUnitRetestOnIndex: false,
        },
        existing.seq
      );
    }
    if (isLocked && existing.indexSubView === 'gap-hunter') {
      return createRoute(
        { ...existing, indexSubView: 'none', openUnitRetestOnIndex: false },
        existing.seq
      );
    }
    return existing;
  }

  if (typeof window !== 'undefined' && hasUser) {
    const hash = window.location.hash;
    const qtMatch = /^#quick-test-(\d+)$/.exec(hash);
    if (qtMatch) {
      if (isLocked || (hasCompletedQT && !hasLiveQt)) {
        return createRoute(
          {
            screen: savedSummary ? 'test-results' : 'index',
            expandedUnitId: ALL_UNITS[0]?.id ?? 1,
          },
          1
        );
      }
      const idx = savedSession
        ? savedSession.currentIdx
        : Math.max(0, Number(qtMatch[1]) - 1);
      return createRoute(
        {
          screen: 'quick-test',
          testQuestionIdx: idx,
          expandedUnitId: ALL_UNITS[0]?.id ?? 1,
        },
        1
      );
    }
  }

  return createRoute(
    {
      screen: isAutostart || hasUser ? 'index' : 'onboarding',
      onboardingStep: hasUser ? 'ready' : 'hero',
      expandedUnitId: ALL_UNITS[0]?.id ?? 1,
    },
    1
  );
}

const LESSON_LOCKED_SCREENS: ReadonlySet<AppScreen> = new Set<AppScreen>([
  'index',
  'lesson',
  'unit-workshop',
  'unit-test',
  'anchor-vault',
  'graduation',
]);

export default function App() {
  const isAutostart =
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('autostart') === '1';

  const [state, setState] = useState<PersistedState>(() => {
    const loaded = loadInitialState();
    if (isAutostart && !loaded.user) {
      return {
        ...loaded,
        user: {
          name: 'محمد',
          major: 'كهربائية',
          goal: 'ربط الأساسيات بسوق العمل',
          notation: 'AR',
        },
      };
    }
    return loaded;
  });

  const [onboardingDraft, setOnboardingDraft] = useState<OnboardingDraft>(() =>
    createInitialDraftFromUser(state.user)
  );
  const [popScrollToken, setPopScrollToken] = useState(0);
  const [showExitConfirmModal, setShowExitConfirmModal] = useState(false);
  const [sessionEpoch, setSessionEpoch] = useState(0);

  const [historyStack, setHistoryStack] = useState<HistoryStackState>(() => {
    const loaded = loadInitialState();
    const hasUser = Boolean(loaded.user);
    const savedStack = !isAutostart ? loadSessionHistoryStack(hasUser, loaded) : null;
    if (savedStack) {
      const active = savedStack.entries[savedStack.cursor];
      if (active.screen !== 'quick-test') {
        const savedSession = loadQuickTestSession();
        if (savedSession && savedSession.endTimestamp <= Date.now()) {
          clearQuickTestSession();
        }
      }
      return savedStack;
    }
    const initialRoute = buildInitialRoute(isAutostart, hasUser, loaded);
    if (initialRoute.screen !== 'quick-test') {
      const savedSession = loadQuickTestSession();
      if (savedSession && savedSession.endTimestamp <= Date.now()) {
        clearQuickTestSession();
      }
    }
    return createHistoryStackState(initialRoute);
  });

  const route = historyStack.entries[historyStack.cursor];

  const [quickTestSummary, setQuickTestSummary] = useState<QuickTestSummary | null>(() =>
    loadSessionQuickTestSummary()
  );
  const [quickTestQuestions, setQuickTestQuestions] = useState<QuizQuestion[]>(() =>
    loadSessionQuickTestQuestions()
  );
  const [quickTestAnswers, setQuickTestAnswers] = useState<Record<string, number>>(
    () => loadQuickTestSession()?.answers ?? {}
  );
  const [quickTestEndTimestamp, setQuickTestEndTimestamp] = useState<number | undefined>(
    () => loadQuickTestSession()?.endTimestamp
  );
  const [pendingQuickTestIsRetake, setPendingQuickTestIsRetake] = useState<boolean>(() =>
    loadSessionPendingQuickTestIsRetake()
  );
  const [lessonsUnlocked, setLessonsUnlocked] = useState<boolean>(() =>
    Boolean(
      isAutostart ||
        state.completedLessonIds.length > 0 ||
        state.masteredUnitIds.length > 0 ||
        state.gapUnitIds.length > 0
    )
  );

  const hasCompletedQuickTest = Boolean(state.hasCompletedQuickTest || quickTestSummary !== null);
  const isAssessmentLocked = Boolean(state.assessmentLocked || quickTestSummary?.isRetake);
  const quickTestStartedOrLocked = hasCompletedQuickTest || isAssessmentLocked;

  const stackRef = useRef<HistoryStackState>(historyStack);
  stackRef.current = historyStack;
  const routeRef = useRef<AppHistoryRoute>(route);
  routeRef.current = route;
  const hasUserRef = useRef(Boolean(state.user));
  hasUserRef.current = Boolean(state.user);
  const draftRef = useRef(onboardingDraft);
  draftRef.current = onboardingDraft;
  const hasTestResultsRef = useRef(Boolean(quickTestSummary));
  hasTestResultsRef.current = Boolean(quickTestSummary);
  const hasCompletedQuickTestRef = useRef(hasCompletedQuickTest);
  hasCompletedQuickTestRef.current = hasCompletedQuickTest;
  const isAssessmentLockedRef = useRef(isAssessmentLocked);
  isAssessmentLockedRef.current = isAssessmentLocked;
  const canAccessLessonsRef = useRef(
    Boolean(
      state.user &&
        (lessonsUnlocked ||
          quickTestSummary !== null ||
          isAssessmentLocked ||
          LESSON_LOCKED_SCREENS.has(route.screen))
    )
  );
  canAccessLessonsRef.current = Boolean(
    state.user &&
      (lessonsUnlocked ||
        quickTestSummary !== null ||
        isAssessmentLocked ||
        LESSON_LOCKED_SCREENS.has(route.screen))
  );
  const hasActivatedSentinelRef = useRef(false);

  function isUserActivated(fromGesture = false): boolean {
    if (typeof navigator === 'undefined') return false;
    const ua = (
      navigator as Navigator & {
        userActivation?: { hasBeenActive?: boolean; isActive?: boolean };
      }
    ).userActivation;
    if (ua) {
      return Boolean(ua.hasBeenActive || ua.isActive);
    }
    return fromGesture;
  }

  function ensureGestureActivatedSentinel(fromGesture = false) {
    if (hasActivatedSentinelRef.current || typeof window === 'undefined') return;
    if (!isUserActivated(fromGesture)) return;

    hasActivatedSentinelRef.current = true;
    if (stackRef.current.entries.length > 2) return;
    const current = routeRef.current;
    const baseSeq = stackRef.current.nextSeq;
    const freshSentinel = createRoute(
      {
        screen: 'onboarding',
        onboardingStep: 'hero',
        isExitSentinel: true,
        expandedUnitId: current.expandedUnitId,
      },
      baseSeq
    );

    if (current.screen === 'onboarding') {
      const freshCurrent = createRoute(
        {
          ...current,
          isExitSentinel: false,
          onboardingStep: clampOnboardingStep(current.onboardingStep, draftRef.current),
        },
        baseSeq + 1
      );
      const nextStack: HistoryStackState = {
        entries: [freshSentinel, freshCurrent],
        cursor: 1,
        nextSeq: baseSeq + 2,
      };
      stackRef.current = nextStack;
      routeRef.current = freshCurrent;
      setHistoryStack(nextStack);
      try {
        window.history.replaceState(
          freshSentinel,
          '',
          buildUrlWithRouteHash(window.location.href, freshSentinel)
        );
        window.history.pushState(
          freshCurrent,
          '',
          buildUrlWithRouteHash(window.location.href, freshCurrent)
        );
      } catch {
        // Ignore restricted history environments
      }
      return;
    }

    const onboardingBridge = createRoute(
      {
        screen: 'onboarding',
        onboardingStep: hasUserRef.current ? 'ready' : 'hero',
        isExitSentinel: false,
        isSyntheticBridge: true,
        expandedUnitId: current.expandedUnitId,
      },
      baseSeq + 1
    );
    const freshCurrent = createRoute({ ...current, isExitSentinel: false }, baseSeq + 2);
    const nextStack: HistoryStackState = {
      entries: [freshSentinel, onboardingBridge, freshCurrent],
      cursor: 2,
      nextSeq: baseSeq + 3,
    };
    stackRef.current = nextStack;
    routeRef.current = freshCurrent;
    setHistoryStack(nextStack);
    try {
      window.history.replaceState(
        freshSentinel,
        '',
        buildUrlWithRouteHash(window.location.href, freshSentinel)
      );
      window.history.pushState(
        onboardingBridge,
        '',
        buildUrlWithRouteHash(window.location.href, onboardingBridge)
      );
      window.history.pushState(
        freshCurrent,
        '',
        buildUrlWithRouteHash(window.location.href, freshCurrent)
      );
    } catch {
      // Ignore restricted history environments
    }
  }

  useEffect(() => {
    try {
      const isEmpty =
        !state.user &&
        state.completedLessonIds.length === 0 &&
        state.masteredUnitIds.length === 0 &&
        state.gapUnitIds.length === 0 &&
        state.savedAnchorLessonIds.length === 0;
      if (isEmpty) {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    if (state.user?.major && ALL_LESSONS[0]) {
      preloadMajorExamplesForLesson(ALL_LESSONS[0], state.user.major, state.user.notation);
    }
  }, [state.user?.major, state.user?.notation]);

  useEffect(() => {
    try {
      sessionStorage.setItem(SESSION_HISTORY_KEY, JSON.stringify(historyStack));
    } catch {
      // Ignore storage quota errors
    }
  }, [historyStack]);

  useEffect(() => {
    try {
      if (quickTestSummary) {
        sessionStorage.setItem(SESSION_SUMMARY_KEY, JSON.stringify(quickTestSummary));
      } else {
        sessionStorage.removeItem(SESSION_SUMMARY_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [quickTestSummary]);

  useEffect(() => {
    try {
      sessionStorage.setItem(SESSION_QT_QUESTIONS_KEY, JSON.stringify(quickTestQuestions));
    } catch {
      // Ignore storage quota errors
    }
  }, [quickTestQuestions]);

  useEffect(() => {
    if (!showExitConfirmModal || typeof window === 'undefined') return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        handleStayOnPage1();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showExitConfirmModal]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (isUserActivated()) {
      hasActivatedSentinelRef.current = true;
      return;
    }

    function onFirstUserGesture() {
      ensureGestureActivatedSentinel(true);
      if (hasActivatedSentinelRef.current) {
        window.removeEventListener('pointerdown', onFirstUserGesture, true);
        window.removeEventListener('pointerup', onFirstUserGesture, true);
        window.removeEventListener('click', onFirstUserGesture, true);
        window.removeEventListener('keydown', onFirstUserGesture, true);
      }
    }

    window.addEventListener('pointerdown', onFirstUserGesture, { capture: true, passive: true });
    window.addEventListener('pointerup', onFirstUserGesture, { capture: true, passive: true });
    window.addEventListener('click', onFirstUserGesture, { capture: true, passive: true });
    window.addEventListener('keydown', onFirstUserGesture, { capture: true, passive: true });

    return () => {
      window.removeEventListener('pointerdown', onFirstUserGesture, true);
      window.removeEventListener('pointerup', onFirstUserGesture, true);
      window.removeEventListener('click', onFirstUserGesture, true);
      window.removeEventListener('keydown', onFirstUserGesture, true);
    };
  }, []);

  // Ensure initial browser history entry is synced once on mount and listen for mobile hardware/gesture Back (popstate)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const initial = routeRef.current;
    const hadValidState = isValidHistoryRoute(window.history.state);
    const needsSeed =
      !hadValidState || Boolean(initial.isExitSentinel) || initial.seq <= 1;

    if (stackRef.current.entries.length > 1) {
      hasActivatedSentinelRef.current = true;
      try {
        window.history.replaceState(initial, '', buildUrlWithRouteHash(window.location.href, initial));
      } catch {
        // Ignore restricted history environments
      }
    } else if (needsSeed) {
      const seeded = createSeededInitialStack({
        ...initial,
        isExitSentinel: false,
      });
      stackRef.current = seeded;
      const activeSeeded = seeded.entries[seeded.cursor];
      routeRef.current = activeSeeded;
      setHistoryStack(seeded);
      try {
        window.history.replaceState(
          seeded.entries[0],
          '',
          buildUrlWithRouteHash(window.location.href, seeded.entries[0])
        );
        for (let i = 1; i < seeded.entries.length; i++) {
          window.history.pushState(
            seeded.entries[i],
            '',
            buildUrlWithRouteHash(window.location.href, seeded.entries[i])
          );
        }
      } catch {
        // Ignore restricted history environments
      }
    } else {
      const synced = createHistoryStackState(initial);
      stackRef.current = synced;
      setHistoryStack(synced);
      try {
        window.history.replaceState(initial, '', buildUrlWithRouteHash(window.location.href, initial));
      } catch {
        // Ignore restricted history environments
      }
    }

    function handlePopState(event: PopStateEvent) {
      const prevRoute = routeRef.current;
      const prevScreen = prevRoute.screen;
      const prevCursor = stackRef.current.cursor;
      const fallback = createRoute(
        {
          screen: hasUserRef.current ? 'index' : 'onboarding',
          onboardingStep: hasUserRef.current ? 'ready' : 'hero',
          expandedUnitId: prevRoute.expandedUnitId,
        },
        stackRef.current.nextSeq
      );
      const { stack, activeRoute } = applyPopStateToStack(stackRef.current, event.state, fallback);

      const poppedToSentinel = Boolean(activeRoute.isExitSentinel);
      const poppedForwardInKnownStack =
        !poppedToSentinel && isValidHistoryRoute(event.state) && stack.cursor > prevCursor;
      const poppedBackwardFromPage1 =
        prevScreen === 'onboarding' &&
        !poppedForwardInKnownStack &&
        (poppedToSentinel ||
          !isValidHistoryRoute(event.state) ||
          stack.cursor < prevCursor ||
          activeRoute.screen !== 'onboarding');

      if (poppedBackwardFromPage1) {
        const sentinel = poppedToSentinel
          ? activeRoute
          : stackRef.current.entries.find((e) => e.isExitSentinel) ??
            createRoute(
              {
                screen: 'onboarding',
                onboardingStep: 'hero',
                isExitSentinel: true,
                expandedUnitId: prevRoute.expandedUnitId,
              },
              1
            );
        const nextSeq = Math.max(stackRef.current.nextSeq, sentinel.seq + 1, prevRoute.seq + 1);
        const restoreRoute = createRoute(
          {
            ...prevRoute,
            isExitSentinel: false,
            onboardingStep: clampOnboardingStep(prevRoute.onboardingStep, draftRef.current),
          },
          nextSeq
        );
        const nextStack: HistoryStackState = {
          entries: [sentinel, restoreRoute],
          cursor: 1,
          nextSeq: nextSeq + 1,
        };
        stackRef.current = nextStack;
        routeRef.current = restoreRoute;
        setHistoryStack(nextStack);
        try {
          window.history.pushState(
            restoreRoute,
            '',
            buildUrlWithRouteHash(window.location.href, restoreRoute)
          );
        } catch {
          // Ignore restricted history environments
        }
        setShowExitConfirmModal(true);
        return;
      }

      if (poppedToSentinel) {
        const nextSeq = Math.max(stackRef.current.nextSeq, activeRoute.seq + 1);
        const page1Route = createRoute(
          {
            screen: 'onboarding',
            onboardingStep: hasUserRef.current
              ? 'ready'
              : clampOnboardingStep(prevRoute.onboardingStep, draftRef.current),
            isExitSentinel: false,
            expandedUnitId: prevRoute.expandedUnitId,
          },
          nextSeq
        );
        const nextStack: HistoryStackState = {
          entries: [activeRoute, page1Route],
          cursor: 1,
          nextSeq: nextSeq + 1,
        };
        stackRef.current = nextStack;
        routeRef.current = page1Route;
        setHistoryStack(nextStack);
        try {
          window.history.pushState(
            page1Route,
            '',
            buildUrlWithRouteHash(window.location.href, page1Route)
          );
        } catch {
          // Ignore restricted history environments
        }
        setShowExitConfirmModal(false);
        setPopScrollToken((t) => t + 1);
        return;
      }

      const savedQt = loadQuickTestSession();
      const hasLiveQuickTest = Boolean(savedQt && savedQt.endTimestamp > Date.now());
      const poppedIntoBlockedQuickTest =
        activeRoute.screen === 'quick-test' &&
        (isAssessmentLockedRef.current || (hasCompletedQuickTestRef.current && !hasLiveQuickTest));
      const poppedIntoLockedGapHunter =
        isAssessmentLockedRef.current && activeRoute.indexSubView === 'gap-hunter';
      const poppedBackwardFromResults =
        prevScreen === 'test-results' &&
        !poppedForwardInKnownStack &&
        (stack.cursor < prevCursor || activeRoute.screen === 'quick-test');
      const poppedBackwardFromLockedIndex =
        isAssessmentLockedRef.current &&
        prevScreen === 'index' &&
        prevRoute.indexSubView === 'none' &&
        !poppedForwardInKnownStack &&
        stack.cursor < prevCursor &&
        (activeRoute.screen === 'test-results' ||
          activeRoute.screen === 'quick-test' ||
          activeRoute.screen === 'subject' ||
          activeRoute.screen === 'onboarding' ||
          activeRoute.indexSubView === 'gap-hunter');

      if (
        poppedIntoBlockedQuickTest ||
        poppedIntoLockedGapHunter ||
        poppedBackwardFromResults ||
        poppedBackwardFromLockedIndex
      ) {
        const stayScreen: AppScreen =
          prevRoute.screen === 'quick-test'
            ? hasTestResultsRef.current
              ? 'test-results'
              : 'index'
            : prevRoute.screen;
        const stayRoutePartial = {
          ...prevRoute,
          screen: stayScreen,
          indexSubView:
            isAssessmentLockedRef.current && prevRoute.indexSubView === 'gap-hunter'
              ? ('none' as const)
              : prevRoute.indexSubView,
          openUnitRetestOnIndex: false,
          isExitSentinel: false,
        };
        const { stack: stayStack, route: stayRoute } = pushRouteToStack(
          stackRef.current,
          stayRoutePartial
        );
        stackRef.current = stayStack;
        routeRef.current = stayRoute;
        setHistoryStack(stayStack);
        try {
          window.history.pushState(
            stayRoute,
            '',
            buildUrlWithRouteHash(window.location.href, stayRoute)
          );
        } catch {
          // Ignore restricted history environments
        }
        setShowExitConfirmModal(false);
        return;
      }

      let enforcedRoute = activeRoute;
      if (!hasUserRef.current && enforcedRoute.screen !== 'onboarding') {
        enforcedRoute = {
          ...enforcedRoute,
          screen: 'onboarding',
          onboardingStep: clampOnboardingStep(enforcedRoute.onboardingStep, draftRef.current),
        };
      } else if (
        enforcedRoute.screen === 'quick-test' &&
        (isAssessmentLockedRef.current || (hasCompletedQuickTestRef.current && !hasLiveQuickTest))
      ) {
        enforcedRoute = {
          ...enforcedRoute,
          screen: hasTestResultsRef.current ? 'test-results' : 'index',
          indexSubView: 'none',
          openUnitRetestOnIndex: false,
        };
      } else if (enforcedRoute.screen === 'test-results' && !hasTestResultsRef.current) {
        enforcedRoute = {
          ...enforcedRoute,
          screen: hasUserRef.current ? 'subject' : 'onboarding',
          subjectStep: 'path',
        };
      } else if (
        LESSON_LOCKED_SCREENS.has(enforcedRoute.screen) &&
        !canAccessLessonsRef.current
      ) {
        enforcedRoute = {
          ...enforcedRoute,
          screen: hasUserRef.current ? 'subject' : 'onboarding',
        };
      }

      if (isAssessmentLockedRef.current && enforcedRoute.indexSubView === 'gap-hunter') {
        enforcedRoute = {
          ...enforcedRoute,
          indexSubView: 'none',
          openUnitRetestOnIndex: false,
        };
      }

      if (enforcedRoute.screen === 'onboarding') {
        enforcedRoute = {
          ...enforcedRoute,
          onboardingStep: clampOnboardingStep(enforcedRoute.onboardingStep, draftRef.current),
        };
      }

      let finalStack = stack;
      if (enforcedRoute !== activeRoute) {
        const clamped = replaceRouteInStack(stack, enforcedRoute);
        finalStack = clamped.stack;
        enforcedRoute = clamped.route;
        try {
          window.history.replaceState(
            enforcedRoute,
            '',
            buildUrlWithRouteHash(window.location.href, enforcedRoute)
          );
        } catch {
          // Ignore restricted history environments
        }
      }

      setShowExitConfirmModal(false);
      stackRef.current = finalStack;
      routeRef.current = enforcedRoute;
      setHistoryStack(finalStack);

      if (enforcedRoute.screen === 'onboarding') {
        setPopScrollToken((t) => t + 1);
      } else if (enforcedRoute.screen !== prevScreen) {
        window.scrollTo({ top: 0 });
      }
    }

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  function pushRoute(
    nextPartial: Partial<Omit<AppHistoryRoute, 'appMarker' | 'seq'>> & { screen: AppScreen }
  ) {
    ensureGestureActivatedSentinel(true);
    const { stack, route: nextRoute, changed } = pushRouteToStack(stackRef.current, nextPartial);
    if (!changed) return;
    const screenChanged = nextRoute.screen !== routeRef.current.screen;
    stackRef.current = stack;
    routeRef.current = nextRoute;
    setHistoryStack(stack);

    if (typeof window !== 'undefined') {
      try {
        window.history.pushState(nextRoute, '', buildUrlWithRouteHash(window.location.href, nextRoute));
      } catch {
        // Ignore restricted history environments
      }
      if (screenChanged) {
        window.scrollTo({ top: 0 });
      }
    }
  }

  function replaceRoute(
    nextPartial: Partial<Omit<AppHistoryRoute, 'appMarker' | 'seq'>> & { screen: AppScreen }
  ) {
    ensureGestureActivatedSentinel(true);
    const { stack, route: nextRoute } = replaceRouteInStack(stackRef.current, nextPartial);
    const screenChanged = nextRoute.screen !== routeRef.current.screen;
    stackRef.current = stack;
    routeRef.current = nextRoute;
    setHistoryStack(stack);

    if (typeof window !== 'undefined') {
      try {
        window.history.replaceState(nextRoute, '', buildUrlWithRouteHash(window.location.href, nextRoute));
      } catch {
        // Ignore restricted history environments
      }
      if (screenChanged) {
        window.scrollTo({ top: 0 });
      }
    }
  }

  function moveCursorToIndex(targetIndex: number) {
    const currentStack = stackRef.current;
    if (targetIndex < 0 || targetIndex >= currentStack.entries.length) return;
    if (targetIndex === currentStack.cursor) return;

    const prevScreen = routeRef.current.screen;
    const targetRoute = currentStack.entries[targetIndex];
    if (!targetRoute || targetRoute.isExitSentinel) return;

    const nextStack: HistoryStackState = {
      ...currentStack,
      cursor: targetIndex,
    };
    stackRef.current = nextStack;
    routeRef.current = targetRoute;
    setHistoryStack(nextStack);

    if (typeof window !== 'undefined') {
      try {
        window.history.replaceState(
          targetRoute,
          '',
          buildUrlWithRouteHash(window.location.href, targetRoute)
        );
      } catch {
        // Ignore restricted history environments
      }
      if (targetRoute.screen === 'onboarding') {
        setPopScrollToken((t) => t + 1);
      } else if (targetRoute.screen !== prevScreen) {
        window.scrollTo({ top: 0 });
      }
    }
  }

  function navigateBackOrFallback(
    predicate: (entry: AppHistoryRoute) => boolean,
    fallbackPartial: Partial<Omit<AppHistoryRoute, 'appMarker' | 'seq'>> & { screen: AppScreen }
  ) {
    const delta = findBackDeltaToPredicate(stackRef.current, predicate);
    if (delta !== null) {
      moveCursorToIndex(stackRef.current.cursor + delta);
      return;
    }
    pushRoute(fallbackPartial);
  }

  function navigateBackToIndex() {
    if (routeRef.current.screen === 'index') {
      if (routeRef.current.indexSubView !== 'none') {
        navigateBackOrFallback(
          (r) => r.screen === 'index' && r.indexSubView === 'none',
          {
            screen: 'index',
            indexSubView: 'none',
            modalLessonId: null,
            openUnitRetestOnIndex: false,
          }
        );
      }
      return;
    }

    navigateBackOrFallback(
      (r) => r.screen === 'index' && r.indexSubView === 'none',
      {
        screen: 'index',
        indexSubView: 'none',
        modalLessonId: null,
        openUnitRetestOnIndex: false,
      }
    );
  }

  function handleCompleteOnboarding(data: { name: string; major: string; goal: string }) {
    if (routeRef.current.screen === 'onboarding' && routeRef.current.onboardingStep !== 'ready') {
      replaceRoute({
        screen: 'onboarding',
        onboardingStep: 'ready',
      });
    }
    setState((prev) => ({
      ...prev,
      user: {
        name: data.name,
        major: data.major,
        goal: data.goal,
        notation: prev.user?.notation ?? 'AR',
      },
    }));
    const nextForwardDelta = findForwardDeltaToPredicate(
      stackRef.current,
      (r) => !r.isExitSentinel && !r.isSyntheticBridge && r.screen !== 'quick-test'
    );
    if (
      nextForwardDelta !== null &&
      stackRef.current.entries[stackRef.current.cursor + nextForwardDelta]?.screen === 'subject'
    ) {
      moveCursorToIndex(stackRef.current.cursor + nextForwardDelta);
      return;
    }
    pushRoute({ screen: 'subject', subjectStep: 'path' });
  }

  function handleStayOnPage1() {
    setShowExitConfirmModal(false);
    ensureGestureActivatedSentinel(true);
  }

  function handleConfirmExit() {
    try {
      localStorage.removeItem(STORAGE_KEY);
      sessionStorage.removeItem(SESSION_HISTORY_KEY);
      sessionStorage.removeItem(SESSION_SUMMARY_KEY);
      sessionStorage.removeItem(SESSION_QT_QUESTIONS_KEY);
      sessionStorage.removeItem(SESSION_QT_IS_RETAKE_KEY);
    } catch {
      // Ignore storage errors
    }
    clearQuickTestSession();

    const emptyState: PersistedState = {
      user: null,
      hasSelectedNotation: false,
      hasCompletedQuickTest: false,
      assessmentLocked: false,
      completedLessonIds: [],
      masteredUnitIds: [],
      gapUnitIds: [],
      savedAnchorLessonIds: [],
    };
    const emptyDraft = createInitialDraftFromUser(null);

    hasUserRef.current = false;
    draftRef.current = emptyDraft;
    hasTestResultsRef.current = false;
    hasCompletedQuickTestRef.current = false;
    isAssessmentLockedRef.current = false;
    canAccessLessonsRef.current = false;
    hasActivatedSentinelRef.current = true;

    setState(emptyState);
    setOnboardingDraft(emptyDraft);
    setQuickTestSummary(null);
    setQuickTestQuestions(QUICK_TEST_14_QUESTIONS);
    setQuickTestAnswers({});
    setQuickTestEndTimestamp(undefined);
    setPendingQuickTestIsRetake(false);
    setLessonsUnlocked(false);
    setShowExitConfirmModal(false);
    setSessionEpoch((n) => n + 1);

    const freshSeeded = createSeededInitialStack(
      createRoute({
        screen: 'onboarding',
        onboardingStep: 'hero',
        expandedUnitId: ALL_UNITS[0]?.id ?? 1,
      }),
      stackRef.current.nextSeq
    );
    stackRef.current = freshSeeded;
    const activeFresh = freshSeeded.entries[freshSeeded.cursor];
    routeRef.current = activeFresh;
    setHistoryStack(freshSeeded);

    if (typeof window !== 'undefined') {
      try {
        window.history.replaceState(
          freshSeeded.entries[0],
          '',
          buildUrlWithRouteHash(window.location.href, freshSeeded.entries[0])
        );
        window.history.pushState(
          activeFresh,
          '',
          buildUrlWithRouteHash(window.location.href, activeFresh)
        );
      } catch {
        // Ignore restricted history environments
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function handleUpdateNotation(mode: NotationMode) {
    setState((prev) => {
      if (!prev.user) return prev;
      return {
        ...prev,
        hasSelectedNotation: true,
        user: { ...prev.user, notation: mode },
      };
    });
  }

  function handleFinishQuickTest(summary: QuickTestSummary) {
    clearQuickTestSession();
    const isRetake = pendingQuickTestIsRetake;
    const finalSummary: QuickTestSummary = isRetake ? { ...summary, isRetake: true } : summary;
    setPendingQuickTestIsRetake(false);
    try {
      sessionStorage.removeItem(SESSION_QT_IS_RETAKE_KEY);
    } catch {
      // Ignore storage errors
    }
    setQuickTestEndTimestamp(undefined);
    setQuickTestSummary(finalSummary);
    setLessonsUnlocked(true);
    setState((prev) => ({
      ...prev,
      hasCompletedQuickTest: true,
      assessmentLocked: Boolean(prev.assessmentLocked || finalSummary.isRetake),
      masteredUnitIds: finalSummary.masteredUnitIds,
      gapUnitIds: finalSummary.weakUnitIds,
    }));
    pushRoute({ screen: 'test-results' });
  }

  function handleRetakeQuickTest() {
    if (isAssessmentLocked || quickTestSummary?.isRetake) return;
    const previousQuestions =
      quickTestSummary?.questionResults?.map((r) => r.question) ?? quickTestQuestions;
    const nextQuestions = buildShuffledQuickTestQuestions(ALL_LESSONS, previousQuestions);
    clearQuickTestSession();
    const freshSession = createQuickTestSession();
    setPendingQuickTestIsRetake(true);
    try {
      sessionStorage.setItem(SESSION_QT_IS_RETAKE_KEY, '1');
    } catch {
      // Ignore storage errors
    }
    setQuickTestQuestions(nextQuestions);
    setQuickTestAnswers({});
    setQuickTestEndTimestamp(freshSession.endTimestamp);
    pushRoute({ screen: 'quick-test', testQuestionIdx: 0 });
  }

  function handleFinalizePlacement() {
    setState((prev) => (prev.assessmentLocked ? prev : { ...prev, assessmentLocked: true }));
  }

  function handleCompleteUnitRetest(unitId: number, passed: boolean) {
    const isLastUnit = unitId === ALL_UNITS[ALL_UNITS.length - 1]?.id;
    const shouldLockPlacement = !passed || isLastUnit;
    setState((prev) => {
      if (passed) {
        const unit = ALL_UNITS.find((u) => u.id === unitId);
        const unitLessonIds = unit?.lessonIds ?? [];
        return {
          ...prev,
          assessmentLocked: Boolean(prev.assessmentLocked || shouldLockPlacement),
          masteredUnitIds: Array.from(new Set([...prev.masteredUnitIds, unitId])),
          gapUnitIds: prev.gapUnitIds.filter((id) => id !== unitId),
          completedLessonIds: Array.from(new Set([...prev.completedLessonIds, ...unitLessonIds])),
          savedAnchorLessonIds: Array.from(new Set([...prev.savedAnchorLessonIds, ...unitLessonIds])),
        };
      }
      return {
        ...prev,
        assessmentLocked: true,
        masteredUnitIds: prev.masteredUnitIds.filter((id) => id !== unitId),
        gapUnitIds: Array.from(new Set([...prev.gapUnitIds, unitId])),
      };
    });
  }

  function handleEnterLessonDirect(lessonId: number, unitIdOverride?: number) {
    const lessonObj = ALL_LESSONS.find((l) => l.id === lessonId);
    const warmupId = getWarmupLessonId(lessonId, state.completedLessonIds, ALL_LESSONS);
    const nextExpanded = unitIdOverride ?? lessonObj?.unitId ?? routeRef.current.expandedUnitId;
    const nextFields = {
      screen: 'lesson' as const,
      activeLessonId: lessonId,
      lessonEntryMode: 'lesson' as const,
      lessonPhase: warmupId ? ('warmup' as const) : ('stations' as const),
      lessonStationIdx: 0,
      expandedUnitId: nextExpanded,
      indexSubView: 'none' as const,
      modalLessonId: null,
      openUnitRetestOnIndex: false,
    };

    if (routeRef.current.screen === 'index' && routeRef.current.indexSubView !== 'none') {
      replaceRoute(nextFields);
    } else {
      pushRoute(nextFields);
    }
  }

  function handleStartLessonSkipGate(lessonId: number) {
    const lessonObj = ALL_LESSONS.find((l) => l.id === lessonId);
    const nextExpanded = lessonObj?.unitId ?? routeRef.current.expandedUnitId;
    const nextFields = {
      screen: 'lesson' as const,
      activeLessonId: lessonId,
      lessonEntryMode: 'skip-gate' as const,
      lessonPhase: 'skip-gate' as const,
      lessonStationIdx: 0,
      expandedUnitId: nextExpanded,
      indexSubView: 'none' as const,
      modalLessonId: null,
      openUnitRetestOnIndex: false,
    };

    if (routeRef.current.screen === 'index' && routeRef.current.indexSubView !== 'none') {
      replaceRoute(nextFields);
    } else {
      pushRoute(nextFields);
    }
  }

  function handleCompleteLesson(lessonId: number) {
    const lesson = ALL_LESSONS.find((l) => l.id === lessonId);
    const nextCompleted = Array.from(new Set([...state.completedLessonIds, lessonId]));
    const nextAnchors = Array.from(new Set([...state.savedAnchorLessonIds, lessonId]));

    setState((prev) => ({
      ...prev,
      completedLessonIds: nextCompleted,
      savedAnchorLessonIds: nextAnchors,
    }));

    // Check if this was the last incomplete lesson in its unit -> offer Grand Workshop
    if (lesson) {
      const unit = ALL_UNITS.find((u) => u.id === lesson.unitId);
      if (unit && unit.lessonIds.every((id) => nextCompleted.includes(id))) {
        replaceRoute({
          screen: 'unit-workshop',
          activeUnitId: unit.id,
          workshopStep: 'workshop',
          expandedUnitId: unit.id,
        });
        return;
      }
    }

    // Otherwise advance cleanly to next lesson in index or back to index
    const nextLesson = ALL_LESSONS.find((l) => l.id === lessonId + 1);
    if (nextLesson) {
      const nextWarmupId = getWarmupLessonId(nextLesson.id, nextCompleted, ALL_LESSONS);
      replaceRoute({
        screen: 'lesson',
        activeLessonId: nextLesson.id,
        lessonEntryMode: 'lesson',
        lessonPhase: nextWarmupId ? 'warmup' : 'stations',
        lessonStationIdx: 0,
        expandedUnitId: nextLesson.unitId,
      });
    } else {
      navigateBackToIndex();
    }
  }

  function handleMasterUnit(unitId: number) {
    const unit = ALL_UNITS.find((u) => u.id === unitId);
    const unitLessonIds = unit?.lessonIds ?? [];
    const nextMastered = Array.from(new Set([...state.masteredUnitIds, unitId]));

    setState((prev) => ({
      ...prev,
      masteredUnitIds: nextMastered,
      gapUnitIds: prev.gapUnitIds.filter((id) => id !== unitId),
      completedLessonIds: Array.from(new Set([...prev.completedLessonIds, ...unitLessonIds])),
      savedAnchorLessonIds: Array.from(new Set([...prev.savedAnchorLessonIds, ...unitLessonIds])),
    }));

    if (nextMastered.length === ALL_UNITS.length) {
      pushRoute({ screen: 'graduation' });
    }
  }

  function handleWorkshopStepChange(nextStep: WorkshopStep) {
    if (nextStep === 'combo-test' && routeRef.current.workshopStep === 'workshop') {
      pushRoute({ screen: 'unit-workshop', workshopStep: 'combo-test' });
    } else {
      replaceRoute({ screen: 'unit-workshop', workshopStep: nextStep });
    }
  }

  const canAccessLessons = Boolean(
    state.user &&
      (lessonsUnlocked ||
        quickTestSummary !== null ||
        isAssessmentLocked ||
        LESSON_LOCKED_SCREENS.has(route.screen))
  );

  const hasLiveQuickTest = Boolean(quickTestEndTimestamp && quickTestEndTimestamp > Date.now());
  const screen: AppScreen = !state.user
    ? 'onboarding'
    : route.screen === 'quick-test' &&
        (isAssessmentLocked || (hasCompletedQuickTest && !hasLiveQuickTest))
      ? quickTestSummary
        ? 'test-results'
        : 'index'
      : route.screen === 'test-results' && !quickTestSummary
        ? 'subject'
        : LESSON_LOCKED_SCREENS.has(route.screen) && !canAccessLessons
          ? 'subject'
          : route.screen;

  const activeLesson = ALL_LESSONS.find((l) => l.id === route.activeLessonId) ?? ALL_LESSONS[0];
  const warmupLessonId = getWarmupLessonId(activeLesson.id, state.completedLessonIds, ALL_LESSONS);
  const warmupLesson = warmupLessonId ? ALL_LESSONS.find((l) => l.id === warmupLessonId) ?? null : null;
  const activeUnit = ALL_UNITS.find((u) => u.id === route.activeUnitId) ?? ALL_UNITS[0];

  useEffect(() => {
    if (screen === 'quick-test') return;
    const saved = loadQuickTestSession();
    if (saved && saved.endTimestamp <= Date.now()) {
      clearQuickTestSession();
      setQuickTestEndTimestamp(undefined);
      setQuickTestAnswers({});
    }
  }, [screen]);

  function isStepNavigable(entry: AppHistoryRoute): boolean {
    if (entry.isExitSentinel || entry.isSyntheticBridge) return false;
    if (entry.screen === 'quick-test') return false;
    if (isAssessmentLocked && entry.indexSubView === 'gap-hunter') return false;
    if (!state.user && entry.screen !== 'onboarding') return false;
    if (entry.screen === 'test-results' && !quickTestSummary) return false;
    if (LESSON_LOCKED_SCREENS.has(entry.screen) && !canAccessLessons) return false;
    return !areRoutesEquivalent(entry, route);
  }

  function isBackwardStepNavigable(entry: AppHistoryRoute): boolean {
    if (!isStepNavigable(entry)) return false;
    if (screen === 'test-results') return false;
    if (
      isAssessmentLocked &&
      screen === 'index' &&
      route.indexSubView === 'none' &&
      (entry.screen === 'test-results' ||
        entry.screen === 'subject' ||
        entry.screen === 'onboarding')
    ) {
      return false;
    }
    if (
      quickTestStartedOrLocked &&
      screen === 'subject' &&
      entry.screen === 'onboarding'
    ) {
      return false;
    }
    return true;
  }

  const backStepDelta =
    screen === 'quick-test' || screen === 'test-results'
      ? null
      : findBackDeltaToPredicate(historyStack, isBackwardStepNavigable);
  const forwardStepDelta =
    screen === 'quick-test'
      ? null
      : findForwardDeltaToPredicate(historyStack, isStepNavigable);

  const canGoBack = backStepDelta !== null;
  const canGoForward = forwardStepDelta !== null;
  const showForwardOnOnboarding = Boolean(
    state.user &&
      historyStack.entries.some(
        (entry, idx) =>
          idx > 0 &&
          !entry.isExitSentinel &&
          !entry.isSyntheticBridge &&
          entry.screen !== 'onboarding'
      )
  );

  function handleStepBack() {
    if (screen === 'quick-test' || screen === 'test-results') return;
    const delta = findBackDeltaToPredicate(stackRef.current, isBackwardStepNavigable);
    if (delta === null) return;
    moveCursorToIndex(stackRef.current.cursor + delta);
  }

  function handleStepForward() {
    if (screen === 'quick-test') return;
    const delta = findForwardDeltaToPredicate(stackRef.current, isStepNavigable);
    if (delta === null) return;
    moveCursorToIndex(stackRef.current.cursor + delta);
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <TopBar
        currentScreen={screen}
        user={state.user}
        completedCount={state.completedLessonIds.length}
        totalLessons={ALL_LESSONS.length}
        savedAnchorsCount={state.savedAnchorLessonIds.length}
        hasTestResults={Boolean(quickTestSummary)}
        canAccessLessons={canAccessLessons}
        canGoBack={canGoBack}
        canGoForward={canGoForward}
        showForwardOnOnboarding={showForwardOnOnboarding}
        onNavigate={(target) => {
          if (screen === 'quick-test') return;
          if (target === 'onboarding') {
            if (screen === 'onboarding') return;
            const backDelta = findBackDeltaToPredicate(
              stackRef.current,
              (r) => r.screen === 'onboarding' && !r.isExitSentinel
            );
            if (backDelta !== null) {
              const targetIdx = stackRef.current.cursor + backDelta;
              const existingEntry = stackRef.current.entries[targetIdx];
              if (existingEntry?.isSyntheticBridge) {
                const updatedEntries = [...stackRef.current.entries];
                updatedEntries[targetIdx] = {
                  ...existingEntry,
                  isSyntheticBridge: false,
                  onboardingStep: 'ready',
                };
                stackRef.current = {
                  ...stackRef.current,
                  entries: updatedEntries,
                };
              }
              moveCursorToIndex(targetIdx);
              return;
            }
            pushRoute({
              screen: 'onboarding',
              onboardingStep: state.user
                ? 'ready'
                : clampOnboardingStep(routeRef.current.onboardingStep, draftRef.current),
              indexSubView: 'none',
              modalLessonId: null,
              openUnitRetestOnIndex: false,
            });
            return;
          }
          const nextForwardDelta = findForwardDeltaToPredicate(
            stackRef.current,
            isStepNavigable
          );
          if (nextForwardDelta !== null) {
            const nextForwardRoute =
              stackRef.current.entries[stackRef.current.cursor + nextForwardDelta];
            if (
              nextForwardRoute &&
              nextForwardRoute.screen === target &&
              nextForwardRoute.indexSubView === 'none'
            ) {
              moveCursorToIndex(stackRef.current.cursor + nextForwardDelta);
              return;
            }
          }
          if (target === 'subject') {
            pushRoute({
              screen: 'subject',
              subjectStep: 'path',
              indexSubView: 'none',
              modalLessonId: null,
              openUnitRetestOnIndex: false,
            });
          } else {
            pushRoute({
              screen: target,
              indexSubView: 'none',
              modalLessonId: null,
              openUnitRetestOnIndex: false,
            });
          }
        }}
        onBack={handleStepBack}
        onForward={handleStepForward}
        onRequestExit={() => setShowExitConfirmModal(true)}
      />

      {screen === 'onboarding' && (
        <OnboardingScreen
          key={sessionEpoch}
          initialName={state.user?.name}
          initialMajor={state.user?.major}
          initialGoal={state.user?.goal}
          draft={onboardingDraft}
          onDraftChange={(nextDraft) => {
            draftRef.current = nextDraft;
            setOnboardingDraft(nextDraft);
          }}
          historyStep={clampOnboardingStep(route.onboardingStep, onboardingDraft)}
          onHistoryStepChange={(step) => {
            replaceRoute({
              screen: 'onboarding',
              onboardingStep: clampOnboardingStep(step, draftRef.current),
            });
          }}
          popScrollToken={popScrollToken}
          onComplete={handleCompleteOnboarding}
        />
      )}

      {screen === 'subject' && state.user && (
        <SubjectAndPathScreen
          user={state.user}
          selectedSubject="math"
          quickTestLocked={quickTestStartedOrLocked}
          onSelectSubject={() => {
            if (route.subjectStep !== 'path') {
              replaceRoute({ screen: 'subject', subjectStep: 'path' });
            }
          }}
          onUpdateNotation={handleUpdateNotation}
          onStartFromZero={() => {
            setLessonsUnlocked(true);
            pushRoute({
              screen: 'index',
              indexSubView: 'none',
              modalLessonId: null,
              openUnitRetestOnIndex: false,
            });
          }}
          onStartQuickTest={() => {
            if (quickTestStartedOrLocked) return;
            const existing = loadQuickTestSession();
            if (existing && existing.endTimestamp > Date.now()) {
              setQuickTestAnswers(existing.answers);
              setQuickTestEndTimestamp(existing.endTimestamp);
              pushRoute({ screen: 'quick-test', testQuestionIdx: existing.currentIdx });
            } else {
              const fresh = createQuickTestSession();
              setPendingQuickTestIsRetake(false);
              try {
                sessionStorage.removeItem(SESSION_QT_IS_RETAKE_KEY);
              } catch {
                // Ignore storage errors
              }
              setQuickTestQuestions(QUICK_TEST_14_QUESTIONS);
              setQuickTestAnswers({});
              setQuickTestEndTimestamp(fresh.endTimestamp);
              pushRoute({ screen: 'quick-test', testQuestionIdx: 0 });
            }
          }}
        />
      )}

      {screen === 'quick-test' && state.user && (
        <QuickTestScreen
          key={quickTestEndTimestamp ?? 'quick-test'}
          user={state.user}
          questions={quickTestQuestions}
          units={ALL_UNITS}
          currentIdx={route.testQuestionIdx}
          answers={quickTestAnswers}
          endTimestamp={quickTestEndTimestamp}
          onSelectAnswer={(questionId, optionIdx, nextIdx) => {
            const nextAnswers = { ...quickTestAnswers, [questionId]: optionIdx };
            setQuickTestAnswers(nextAnswers);
            const updated = updateQuickTestProgress(nextAnswers, nextIdx);
            setQuickTestEndTimestamp(updated.endTimestamp);
            if (nextIdx !== route.testQuestionIdx) {
              pushRoute({ screen: 'quick-test', testQuestionIdx: nextIdx });
            }
          }}
          onFinishTest={handleFinishQuickTest}
        />
      )}

      {screen === 'test-results' && state.user && quickTestSummary && (
        <QuickTestResultsScreen
          user={state.user}
          summary={quickTestSummary}
          units={ALL_UNITS}
          assessmentLocked={isAssessmentLocked}
          onGoToIndex={(focusUnitId) => {
            pushRoute({
              screen: 'index',
              indexSubView: 'none',
              modalLessonId: null,
              openUnitRetestOnIndex: false,
              expandedUnitId: focusUnitId ?? route.expandedUnitId,
            });
          }}
          onRetakeQuickTest={handleRetakeQuickTest}
          onCompleteUnitRetest={handleCompleteUnitRetest}
          onFinalizePlacement={handleFinalizePlacement}
        />
      )}

      {screen === 'index' && state.user && (
        <CurriculumIndexScreen
          user={state.user}
          units={ALL_UNITS}
          lessons={ALL_LESSONS}
          completedLessonIds={state.completedLessonIds}
          masteredUnitIds={state.masteredUnitIds}
          gapUnitIds={state.gapUnitIds}
          initialOpenUnitRetest={!isAssessmentLocked && route.openUnitRetestOnIndex}
          expandedUnitId={route.expandedUnitId}
          onExpandedUnitIdChange={(unitId) => {
            replaceRoute({
              screen: 'index',
              expandedUnitId: unitId,
            });
          }}
          modalLessonId={route.indexSubView === 'lesson-modal' ? route.modalLessonId : null}
          onOpenLessonModal={(lessonId) => {
            pushRoute({
              screen: 'index',
              indexSubView: 'lesson-modal',
              modalLessonId: lessonId,
            });
          }}
          onCloseLessonModal={() => {
            navigateBackOrFallback(
              (r) => r.screen === 'index' && r.indexSubView === 'none',
              {
                screen: 'index',
                indexSubView: 'none',
                modalLessonId: null,
              }
            );
          }}
          retestActive={route.indexSubView === 'gap-hunter'}
          assessmentLocked={isAssessmentLocked}
          onOpenGapHunter={() => {
            if (isAssessmentLocked) return;
            pushRoute({
              screen: 'index',
              indexSubView: 'gap-hunter',
              modalLessonId: null,
              openUnitRetestOnIndex: true,
            });
          }}
          onCloseGapHunter={() => {
            const delta = findBackDeltaToPredicate(
              stackRef.current,
              (r) => r.screen === 'index' && r.indexSubView === 'none'
            );
            if (delta !== null && !isAssessmentLockedRef.current) {
              moveCursorToIndex(stackRef.current.cursor + delta);
            } else {
              replaceRoute({
                screen: 'index',
                indexSubView: 'none',
                openUnitRetestOnIndex: false,
              });
            }
          }}
          onEnterLessonDirect={handleEnterLessonDirect}
          onStartLessonSkipGate={handleStartLessonSkipGate}
          onOpenUnitWorkshop={(unitId) => {
            pushRoute({
              screen: 'unit-workshop',
              activeUnitId: unitId,
              workshopStep: 'workshop',
              expandedUnitId: unitId,
            });
          }}
          onCompleteUnitRetest={handleCompleteUnitRetest}
          onFinalizePlacement={handleFinalizePlacement}
          onBackToResults={
            quickTestSummary
              ? () => {
                  const delta = findBackDeltaToPredicate(
                    stackRef.current,
                    (r) => r.screen === 'test-results'
                  );
                  if (delta !== null) {
                    moveCursorToIndex(stackRef.current.cursor + delta);
                  } else {
                    pushRoute({ screen: 'test-results' });
                  }
                }
              : undefined
          }
        />
      )}

      {screen === 'lesson' && state.user && (
        <LessonPlayerScreen
          key={`${activeLesson.id}-${route.lessonEntryMode}`}
          user={state.user}
          lesson={activeLesson}
          warmupLesson={warmupLesson}
          initialMode={route.lessonEntryMode}
          phase={route.lessonPhase}
          stationIdx={route.lessonStationIdx}
          onStepChange={(nextPhase, nextStationIdx) => {
            pushRoute({
              screen: 'lesson',
              lessonPhase: nextPhase,
              lessonStationIdx: nextStationIdx,
            });
          }}
          onCompleteLesson={handleCompleteLesson}
          onBackToIndex={navigateBackToIndex}
        />
      )}

      {screen === 'unit-workshop' && state.user && (
        <UnitSynthesisScreen
          key={activeUnit.id}
          user={state.user}
          unit={activeUnit}
          allLessons={ALL_LESSONS}
          step={route.workshopStep}
          onStepChange={handleWorkshopStepChange}
          onMasterUnit={handleMasterUnit}
          onBackToIndex={navigateBackToIndex}
        />
      )}

      {screen === 'anchor-vault' && state.user && (
        <AnchorVaultScreen
          user={state.user}
          lessons={ALL_LESSONS}
          savedAnchorLessonIds={state.savedAnchorLessonIds}
          onBackToIndex={navigateBackToIndex}
        />
      )}

      {screen === 'graduation' && state.user && (
        <GraduationScreen
          user={state.user}
          onOpenVault={() => pushRoute({ screen: 'anchor-vault' })}
          onBackToIndex={navigateBackToIndex}
        />
      )}

      {showExitConfirmModal && (
        <div
          dir="rtl"
          role="dialog"
          aria-modal="true"
          aria-labelledby="exit-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          onClick={handleStayOnPage1}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="space-y-1.5 text-right">
                <h2 id="exit-confirm-title" className="text-base font-bold text-slate-900 sm:text-lg">
                  هل تريد الخروج النهائي؟ سوف تُحذف بياناتك
                </h2>
                <p className="text-sm leading-relaxed text-slate-600">
                  في حال البقاء ستبقى جميع بياناتك وتقدّمك محفوظين كما هما.
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={handleConfirmExit}
                className="inline-flex items-center justify-center rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-bold text-red-700 transition hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-400"
              >
                تأكيد الخروج
              </button>
              <button
                type="button"
                onClick={handleStayOnPage1}
                className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                البقاء
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
