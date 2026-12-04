import { useEffect, useRef, useState } from 'react';
import type { AppScreen, NotationMode, QuickTestSummary, UserProfile } from './types';
import { ALL_LESSONS, ALL_UNITS, QUICK_TEST_14_QUESTIONS } from './data/unitsData';
import { getWarmupLessonId } from './utils/curriculum';
import {
  applyPopStateToStack,
  buildUrlWithRouteHash,
  createHistoryStackState,
  createRoute,
  createSeededInitialStack,
  findBackDeltaToPredicate,
  isValidHistoryRoute,
  pushRouteToStack,
  replaceRouteInStack,
  type AppHistoryRoute,
  type HistoryStackState,
  type WorkshopStep,
} from './utils/historyNavigation';
import { TopBar } from './components/TopBar';
import { OnboardingScreen } from './components/OnboardingScreen';
import { SubjectAndPathScreen } from './components/SubjectAndPathScreen';
import { QuickTestResultsScreen, QuickTestScreen } from './components/QuickTestScreen';
import { CurriculumIndexScreen } from './components/CurriculumIndexScreen';
import { LessonPlayerScreen } from './components/LessonPlayerScreen';
import { UnitSynthesisScreen } from './components/UnitSynthesisScreen';
import { AnchorVaultScreen, GraduationScreen } from './components/AnchorVaultAndGraduation';

const STORAGE_KEY = 'math_bridge_state_v1';

interface PersistedState {
  user: UserProfile | null;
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
    completedLessonIds: [],
    masteredUnitIds: [],
    gapUnitIds: [],
    savedAnchorLessonIds: [],
  };
}

function buildInitialRoute(isAutostart: boolean, hasUser: boolean): AppHistoryRoute {
  if (typeof window !== 'undefined' && isValidHistoryRoute(window.history.state)) {
    const existing = window.history.state;
    if (isAutostart && existing.screen === 'onboarding') {
      return createRoute({ ...existing, screen: 'index' }, existing.seq);
    }
    if (!hasUser && !isAutostart && existing.screen !== 'onboarding') {
      return createRoute({ screen: 'onboarding' }, existing.seq);
    }
    return existing;
  }

  return createRoute(
    {
      screen: isAutostart || hasUser ? 'index' : 'onboarding',
      expandedUnitId: ALL_UNITS[0]?.id ?? 1,
    },
    1
  );
}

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
          major: 'الهندسة الكهربائية والإلكترونية',
          goal: 'فهم محاضرات الجامعة بدون حفظ أعمى',
          notation: 'AR',
        },
      };
    }
    return loaded;
  });

  const [route, setRoute] = useState<AppHistoryRoute>(() => {
    const loaded = loadInitialState();
    return buildInitialRoute(isAutostart, Boolean(loaded.user));
  });

  const stackRef = useRef<HistoryStackState>(createHistoryStackState(route));
  const routeRef = useRef<AppHistoryRoute>(route);
  routeRef.current = route;
  const hasUserRef = useRef(Boolean(state.user));
  hasUserRef.current = Boolean(state.user);

  const [quickTestSummary, setQuickTestSummary] = useState<QuickTestSummary | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<'math' | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  // Ensure initial browser history entry is synced once on mount and listen for mobile hardware/gesture Back (popstate)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const initial = routeRef.current;
    const hadValidState = isValidHistoryRoute(window.history.state);
    if (!hadValidState && initial.screen === 'index') {
      const seeded = createSeededInitialStack(initial);
      stackRef.current = seeded;
      try {
        window.history.replaceState(
          seeded.entries[0],
          '',
          buildUrlWithRouteHash(window.location.href, seeded.entries[0])
        );
        window.history.pushState(
          seeded.entries[1],
          '',
          buildUrlWithRouteHash(window.location.href, seeded.entries[1])
        );
        setRoute(seeded.entries[1]);
      } catch {
        // Ignore restricted history environments
      }
    } else {
      stackRef.current = createHistoryStackState(initial);
      try {
        window.history.replaceState(initial, '', buildUrlWithRouteHash(window.location.href, initial));
      } catch {
        // Ignore restricted history environments
      }
    }

    function handlePopState(event: PopStateEvent) {
      const prevScreen = routeRef.current.screen;
      const fallback = createRoute(
        {
          screen: hasUserRef.current ? 'index' : 'onboarding',
          expandedUnitId: routeRef.current.expandedUnitId,
        },
        stackRef.current.nextSeq
      );
      const { stack, activeRoute } = applyPopStateToStack(stackRef.current, event.state, fallback);
      stackRef.current = stack;
      setRoute(activeRoute);

      if (activeRoute.screen !== prevScreen) {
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
    const { stack, route: nextRoute, changed } = pushRouteToStack(stackRef.current, nextPartial);
    if (!changed) return;
    const screenChanged = nextRoute.screen !== routeRef.current.screen;
    stackRef.current = stack;
    setRoute(nextRoute);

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
    const { stack, route: nextRoute } = replaceRouteInStack(stackRef.current, nextPartial);
    const screenChanged = nextRoute.screen !== routeRef.current.screen;
    stackRef.current = stack;
    setRoute(nextRoute);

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

  function navigateBackOrFallback(
    predicate: (entry: AppHistoryRoute) => boolean,
    fallbackPartial: Partial<Omit<AppHistoryRoute, 'appMarker' | 'seq'>> & { screen: AppScreen }
  ) {
    const delta = findBackDeltaToPredicate(stackRef.current, predicate);
    if (delta !== null && typeof window !== 'undefined') {
      window.history.go(delta);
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
    setState((prev) => ({
      ...prev,
      user: {
        name: data.name,
        major: data.major,
        goal: data.goal,
        notation: prev.user?.notation ?? 'AR',
      },
    }));
    pushRoute({ screen: 'subject' });
  }

  function handleUpdateNotation(mode: NotationMode) {
    setState((prev) => {
      if (!prev.user) return prev;
      return {
        ...prev,
        user: { ...prev.user, notation: mode },
      };
    });
  }

  function handleToggleNotation() {
    if (!state.user) return;
    handleUpdateNotation(state.user.notation === 'EN' ? 'AR' : 'EN');
  }

  function handleFinishQuickTest(summary: QuickTestSummary) {
    setQuickTestSummary(summary);
    setState((prev) => ({
      ...prev,
      masteredUnitIds: summary.masteredUnitIds,
      gapUnitIds: summary.weakUnitIds,
    }));
    // Replace quick-test entry so hardware Back from results returns cleanly to subject path selection
    replaceRoute({ screen: 'test-results' });
  }

  function handleCompleteUnitRetest(unitId: number, passed: boolean) {
    setState((prev) => {
      if (passed) {
        const unit = ALL_UNITS.find((u) => u.id === unitId);
        const unitLessonIds = unit?.lessonIds ?? [];
        return {
          ...prev,
          masteredUnitIds: Array.from(new Set([...prev.masteredUnitIds, unitId])),
          gapUnitIds: prev.gapUnitIds.filter((id) => id !== unitId),
          completedLessonIds: Array.from(new Set([...prev.completedLessonIds, ...unitLessonIds])),
          savedAnchorLessonIds: Array.from(new Set([...prev.savedAnchorLessonIds, ...unitLessonIds])),
        };
      }
      return {
        ...prev,
        masteredUnitIds: prev.masteredUnitIds.filter((id) => id !== unitId),
        gapUnitIds: Array.from(new Set([...prev.gapUnitIds, unitId])),
      };
    });
  }

  function handleEnterLessonDirect(lessonId: number, unitIdOverride?: number) {
    const lessonObj = ALL_LESSONS.find((l) => l.id === lessonId);
    const nextExpanded = unitIdOverride ?? lessonObj?.unitId ?? routeRef.current.expandedUnitId;
    const nextFields = {
      screen: 'lesson' as const,
      activeLessonId: lessonId,
      lessonEntryMode: 'lesson' as const,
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
      replaceRoute({
        screen: 'lesson',
        activeLessonId: nextLesson.id,
        lessonEntryMode: 'lesson',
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

  const screen: AppScreen =
    route.screen === 'test-results' && !quickTestSummary ? 'index' : route.screen;

  const activeLesson = ALL_LESSONS.find((l) => l.id === route.activeLessonId) ?? ALL_LESSONS[0];
  const warmupLessonId = getWarmupLessonId(activeLesson.id, state.completedLessonIds, ALL_LESSONS);
  const warmupLesson = warmupLessonId ? ALL_LESSONS.find((l) => l.id === warmupLessonId) ?? null : null;
  const activeUnit = ALL_UNITS.find((u) => u.id === route.activeUnitId) ?? ALL_UNITS[0];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <TopBar
        currentScreen={screen}
        user={state.user}
        completedCount={state.completedLessonIds.length}
        totalLessons={ALL_LESSONS.length}
        savedAnchorsCount={state.savedAnchorLessonIds.length}
        onNavigate={(target) => {
          if (target === 'index') {
            navigateBackToIndex();
          } else {
            pushRoute({
              screen: target,
              indexSubView: 'none',
              modalLessonId: null,
              openUnitRetestOnIndex: false,
            });
          }
        }}
        onToggleNotation={handleToggleNotation}
      />

      {screen === 'onboarding' && (
        <OnboardingScreen
          initialName={state.user?.name}
          initialMajor={state.user?.major}
          initialGoal={state.user?.goal}
          onComplete={handleCompleteOnboarding}
        />
      )}

      {screen === 'subject' && state.user && (
        <SubjectAndPathScreen
          user={state.user}
          selectedSubject={selectedSubject}
          onSelectSubject={(subject) => setSelectedSubject(subject)}
          onUpdateNotation={handleUpdateNotation}
          onStartFromZero={() => {
            pushRoute({
              screen: 'index',
              indexSubView: 'none',
              modalLessonId: null,
              openUnitRetestOnIndex: false,
            });
          }}
          onStartQuickTest={() => pushRoute({ screen: 'quick-test' })}
        />
      )}

      {screen === 'quick-test' && state.user && (
        <QuickTestScreen
          user={state.user}
          questions={QUICK_TEST_14_QUESTIONS}
          units={ALL_UNITS}
          onFinishTest={handleFinishQuickTest}
          onCancel={() => {
            navigateBackOrFallback((r) => r.screen === 'subject', { screen: 'subject' });
          }}
        />
      )}

      {screen === 'test-results' && state.user && quickTestSummary && (
        <QuickTestResultsScreen
          user={state.user}
          summary={quickTestSummary}
          units={ALL_UNITS}
          onGoToIndex={() => {
            pushRoute({
              screen: 'index',
              indexSubView: 'none',
              modalLessonId: null,
              openUnitRetestOnIndex: false,
            });
          }}
          onStartUnitByUnitRetest={() => {
            pushRoute({
              screen: 'index',
              indexSubView: 'gap-hunter',
              modalLessonId: null,
              openUnitRetestOnIndex: true,
            });
          }}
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
          initialOpenUnitRetest={route.openUnitRetestOnIndex}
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
          onOpenGapHunter={() => {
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
            if (delta !== null && typeof window !== 'undefined') {
              window.history.go(delta);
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
        />
      )}

      {screen === 'lesson' && state.user && (
        <LessonPlayerScreen
          key={`${activeLesson.id}-${route.lessonEntryMode}`}
          user={state.user}
          lesson={activeLesson}
          warmupLesson={warmupLesson}
          initialMode={route.lessonEntryMode}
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
    </div>
  );
}
