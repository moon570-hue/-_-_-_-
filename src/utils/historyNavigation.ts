import type { AppScreen } from '../types';

export const HISTORY_MARKER = 'math-bridge-v1' as const;

export type IndexSubView = 'none' | 'lesson-modal' | 'gap-hunter';
export type WorkshopStep = 'workshop' | 'combo-test' | 'passed';
export type OnboardingHistoryStep = 'hero' | 'name' | 'major' | 'goal' | 'ready';
export type SubjectHistoryStep = 'subject' | 'path';
export type LessonHistoryPhase = 'skip-gate' | 'warmup' | 'stations';

export interface AppHistoryRoute {
  appMarker: typeof HISTORY_MARKER;
  seq: number;
  screen: AppScreen;
  isExitSentinel?: boolean;
  isSyntheticBridge?: boolean;
  onboardingStep: OnboardingHistoryStep;
  subjectStep: SubjectHistoryStep;
  testQuestionIdx: number;
  lessonPhase: LessonHistoryPhase;
  lessonStationIdx: number;
  activeLessonId: number;
  lessonEntryMode: 'skip-gate' | 'lesson';
  activeUnitId: number;
  expandedUnitId: number;
  indexSubView: IndexSubView;
  modalLessonId: number | null;
  workshopStep: WorkshopStep;
  openUnitRetestOnIndex: boolean;
}

export interface HistoryStackState {
  entries: AppHistoryRoute[];
  cursor: number;
  nextSeq: number;
}

const VALID_SCREENS: ReadonlySet<AppScreen> = new Set<AppScreen>([
  'onboarding',
  'subject',
  'quick-test',
  'test-results',
  'index',
  'lesson',
  'unit-workshop',
  'unit-test',
  'anchor-vault',
  'graduation',
]);

export function createRoute(
  partial: Partial<Omit<AppHistoryRoute, 'appMarker'>> & { screen: AppScreen },
  seq = 1
): AppHistoryRoute {
  return {
    appMarker: HISTORY_MARKER,
    seq,
    screen: partial.screen,
    isExitSentinel: Boolean(partial.isExitSentinel),
    isSyntheticBridge: Boolean(partial.isSyntheticBridge),
    onboardingStep: partial.onboardingStep ?? 'hero',
    subjectStep: partial.subjectStep ?? 'subject',
    testQuestionIdx: partial.testQuestionIdx ?? 0,
    lessonPhase: partial.lessonPhase ?? 'stations',
    lessonStationIdx: partial.lessonStationIdx ?? 0,
    activeLessonId: partial.activeLessonId ?? 1,
    lessonEntryMode: partial.lessonEntryMode ?? 'lesson',
    activeUnitId: partial.activeUnitId ?? 1,
    expandedUnitId: partial.expandedUnitId ?? 1,
    indexSubView: partial.indexSubView ?? 'none',
    modalLessonId: partial.modalLessonId ?? null,
    workshopStep: partial.workshopStep ?? 'workshop',
    openUnitRetestOnIndex: partial.openUnitRetestOnIndex ?? false,
  };
}

export function isValidHistoryRoute(raw: unknown): raw is AppHistoryRoute {
  if (!raw || typeof raw !== 'object') return false;
  const candidate = raw as Partial<AppHistoryRoute>;
  if (candidate.appMarker !== HISTORY_MARKER) return false;
  if (!candidate.screen || !VALID_SCREENS.has(candidate.screen)) return false;
  if (typeof candidate.seq !== 'number' || !Number.isFinite(candidate.seq)) return false;
  return true;
}

export function areRoutesEquivalent(a: AppHistoryRoute, b: AppHistoryRoute): boolean {
  return (
    a.screen === b.screen &&
    Boolean(a.isExitSentinel) === Boolean(b.isExitSentinel) &&
    a.onboardingStep === b.onboardingStep &&
    a.subjectStep === b.subjectStep &&
    a.testQuestionIdx === b.testQuestionIdx &&
    a.lessonPhase === b.lessonPhase &&
    a.lessonStationIdx === b.lessonStationIdx &&
    a.activeLessonId === b.activeLessonId &&
    a.lessonEntryMode === b.lessonEntryMode &&
    a.activeUnitId === b.activeUnitId &&
    a.expandedUnitId === b.expandedUnitId &&
    a.indexSubView === b.indexSubView &&
    a.modalLessonId === b.modalLessonId &&
    a.workshopStep === b.workshopStep &&
    a.openUnitRetestOnIndex === b.openUnitRetestOnIndex
  );
}

export function createHistoryStackState(initialRoute: AppHistoryRoute): HistoryStackState {
  const normalized = createRoute(initialRoute, initialRoute.seq || 1);
  return {
    entries: [normalized],
    cursor: 0,
    nextSeq: normalized.seq + 1,
  };
}

export function createSeededInitialStack(
  initialRoute: AppHistoryRoute,
  startSeq = 1
): HistoryStackState {
  const sentinel = createRoute(
    {
      screen: 'onboarding',
      onboardingStep: 'hero',
      isExitSentinel: true,
      expandedUnitId: initialRoute.expandedUnitId,
    },
    startSeq
  );

  if (initialRoute.screen === 'index') {
    const onboardingEntry = createRoute(
      {
        screen: 'onboarding',
        onboardingStep: 'ready',
        isExitSentinel: false,
        isSyntheticBridge: true,
        expandedUnitId: initialRoute.expandedUnitId,
      },
      startSeq + 1
    );
    const indexEntry = createRoute(
      { ...initialRoute, isExitSentinel: false, isSyntheticBridge: false },
      startSeq + 2
    );
    return {
      entries: [sentinel, onboardingEntry, indexEntry],
      cursor: 2,
      nextSeq: startSeq + 3,
    };
  }

  const activeEntry = createRoute({ ...initialRoute, isExitSentinel: false }, startSeq + 1);
  return {
    entries: [sentinel, activeEntry],
    cursor: 1,
    nextSeq: startSeq + 2,
  };
}

export function pushRouteToStack(
  stack: HistoryStackState,
  nextPartial: Partial<Omit<AppHistoryRoute, 'appMarker' | 'seq'>> & { screen: AppScreen }
): { stack: HistoryStackState; route: AppHistoryRoute; changed: boolean } {
  const current = stack.entries[stack.cursor];
  const candidate = createRoute(
    {
      ...current,
      ...nextPartial,
      isExitSentinel: Boolean(nextPartial.isExitSentinel),
      isSyntheticBridge: Boolean(nextPartial.isSyntheticBridge),
    },
    stack.nextSeq
  );

  if (current && areRoutesEquivalent(current, candidate)) {
    return { stack, route: current, changed: false };
  }

  const sliced = stack.entries.slice(0, stack.cursor + 1);
  const nextEntries = [...sliced, candidate];
  return {
    stack: {
      entries: nextEntries,
      cursor: nextEntries.length - 1,
      nextSeq: stack.nextSeq + 1,
    },
    route: candidate,
    changed: true,
  };
}

export function replaceRouteInStack(
  stack: HistoryStackState,
  nextPartial: Partial<Omit<AppHistoryRoute, 'appMarker' | 'seq'>> & { screen: AppScreen }
): { stack: HistoryStackState; route: AppHistoryRoute } {
  const current = stack.entries[stack.cursor];
  const seq = current ? current.seq : stack.nextSeq;
  const replaced = createRoute(
    {
      ...current,
      ...nextPartial,
      isExitSentinel: Boolean(nextPartial.isExitSentinel),
      isSyntheticBridge: Boolean(nextPartial.isSyntheticBridge),
    },
    seq
  );

  const nextEntries = [...stack.entries];
  nextEntries[stack.cursor] = replaced;
  return {
    stack: {
      entries: nextEntries,
      cursor: stack.cursor,
      nextSeq: Math.max(stack.nextSeq, seq + 1),
    },
    route: replaced,
  };
}

export function applyPopStateToStack(
  stack: HistoryStackState,
  incomingState: unknown,
  fallbackRoute: AppHistoryRoute
): { stack: HistoryStackState; activeRoute: AppHistoryRoute } {
  if (isValidHistoryRoute(incomingState)) {
    const idx = stack.entries.findIndex((entry) => entry.seq === incomingState.seq);
    if (idx !== -1) {
      const updatedEntries = [...stack.entries];
      updatedEntries[idx] = incomingState;
      return {
        stack: {
          entries: updatedEntries,
          cursor: idx,
          nextSeq: Math.max(stack.nextSeq, incomingState.seq + 1),
        },
        activeRoute: incomingState,
      };
    }

    return {
      stack: {
        entries: [incomingState],
        cursor: 0,
        nextSeq: Math.max(stack.nextSeq, incomingState.seq + 1),
      },
      activeRoute: incomingState,
    };
  }

  const safeFallback = createRoute(fallbackRoute, stack.nextSeq);
  return {
    stack: createHistoryStackState(safeFallback),
    activeRoute: safeFallback,
  };
}

export function findBackDeltaToPredicate(
  stack: HistoryStackState,
  predicate: (route: AppHistoryRoute) => boolean
): number | null {
  for (let i = stack.cursor - 1; i >= 0; i--) {
    if (predicate(stack.entries[i])) {
      return i - stack.cursor;
    }
  }
  return null;
}

export function findForwardDeltaToPredicate(
  stack: HistoryStackState,
  predicate: (route: AppHistoryRoute) => boolean
): number | null {
  for (let i = stack.cursor + 1; i < stack.entries.length; i++) {
    if (predicate(stack.entries[i])) {
      return i - stack.cursor;
    }
  }
  return null;
}

export function routeToHash(route: AppHistoryRoute): string {
  switch (route.screen) {
    case 'onboarding':
      return route.onboardingStep === 'hero' ? '#onboarding' : `#onboarding-${route.onboardingStep}`;
    case 'subject':
      return route.subjectStep === 'path' ? '#subject-path' : '#subject';
    case 'quick-test':
      return `#quick-test-${route.testQuestionIdx + 1}`;
    case 'test-results':
      return '#test-results';
    case 'index':
      if (route.indexSubView === 'lesson-modal' && route.modalLessonId !== null) {
        return `#index-lesson-${route.modalLessonId}`;
      }
      if (route.indexSubView === 'gap-hunter') {
        return '#index-retest';
      }
      return '#index';
    case 'lesson':
      if (route.lessonPhase === 'stations') {
        return `#lesson-${route.activeLessonId}-s${route.lessonStationIdx + 1}`;
      }
      return `#lesson-${route.activeLessonId}-${route.lessonPhase}`;
    case 'unit-workshop':
      return route.workshopStep === 'combo-test'
        ? `#workshop-${route.activeUnitId}-test`
        : `#workshop-${route.activeUnitId}`;
    case 'anchor-vault':
      return '#vault';
    case 'graduation':
      return '#graduation';
    default:
      return '#index';
  }
}

export function buildUrlWithRouteHash(href: string, route: AppHistoryRoute): string {
  const hashIndex = href.indexOf('#');
  const base = hashIndex >= 0 ? href.slice(0, hashIndex) : href;
  return `${base}${routeToHash(route)}`;
}
