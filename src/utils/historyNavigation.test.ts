import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyPopStateToStack,
  buildUrlWithRouteHash,
  createHistoryStackState,
  createRoute,
  createSeededInitialStack,
  findBackDeltaToPredicate,
  findForwardDeltaToPredicate,
  isValidHistoryRoute,
  pushRouteToStack,
  replaceRouteInStack,
  routeToHash,
} from './historyNavigation';

test('pushes routes without creating duplicates and returns cleanly on popstate', () => {
  const initial = createRoute({ screen: 'index', expandedUnitId: 5, indexSubView: 'none' }, 1);
  let stack = createHistoryStackState(initial);

  // Pushing identical route does not duplicate history entry
  const noop = pushRouteToStack(stack, { screen: 'index', expandedUnitId: 5, indexSubView: 'none' });
  assert.equal(noop.changed, false);
  assert.equal(noop.stack.entries.length, 1);

  // Opening lesson modal pushes entry
  const modalPush = pushRouteToStack(stack, {
    screen: 'index',
    expandedUnitId: 5,
    indexSubView: 'lesson-modal',
    modalLessonId: 12,
  });
  stack = modalPush.stack;
  assert.equal(modalPush.changed, true);
  assert.equal(stack.entries.length, 2);
  assert.equal(routeToHash(modalPush.route), '#index-lesson-12');

  // Entering lesson directly from modal replaces the modal entry so Back goes straight to index
  const lessonReplace = replaceRouteInStack(stack, {
    screen: 'lesson',
    activeLessonId: 12,
    lessonEntryMode: 'lesson',
    indexSubView: 'none',
    modalLessonId: null,
  });
  stack = lessonReplace.stack;
  assert.equal(stack.entries.length, 2);
  assert.equal(stack.cursor, 1);
  assert.equal(routeToHash(lessonReplace.route), '#lesson-12');

  // Hardware back triggers popstate back to entry 0 (index with Unit 5 still expanded)
  const popped = applyPopStateToStack(stack, stack.entries[0], initial);
  assert.equal(popped.stack.cursor, 0);
  assert.equal(popped.activeRoute.screen, 'index');
  assert.equal(popped.activeRoute.expandedUnitId, 5);
  assert.equal(popped.activeRoute.indexSubView, 'none');
});

test('finds exact negative delta to return cleanly to index from multi-step workshop subviews', () => {
  const indexRoute = createRoute({ screen: 'index', expandedUnitId: 2, indexSubView: 'none' }, 1);
  let stack = createHistoryStackState(indexRoute);

  stack = pushRouteToStack(stack, {
    screen: 'unit-workshop',
    activeUnitId: 2,
    workshopStep: 'workshop',
  }).stack;

  stack = pushRouteToStack(stack, {
    screen: 'unit-workshop',
    activeUnitId: 2,
    workshopStep: 'combo-test',
  }).stack;

  assert.equal(stack.cursor, 2);
  assert.equal(routeToHash(stack.entries[2]), '#workshop-2-test');

  // Pressing back once returns to workshop overview (cursor 1)
  const backOne = applyPopStateToStack(stack, stack.entries[1], indexRoute);
  assert.equal(backOne.activeRoute.screen, 'unit-workshop');
  assert.equal(backOne.activeRoute.workshopStep, 'workshop');

  // Clicking "العودة للفهرس" from combo-test calculates delta -2 directly back to index
  const delta = findBackDeltaToPredicate(
    stack,
    (r) => r.screen === 'index' && r.indexSubView === 'none'
  );
  assert.equal(delta, -2);
});

test('preserves query parameters like autostart when building hash URLs and validates history state', () => {
  const lessonRoute = createRoute({ screen: 'lesson', activeLessonId: 7 }, 4);
  assert.equal(
    buildUrlWithRouteHash('http://localhost:3000/?autostart=1#index', lessonRoute),
    'http://localhost:3000/?autostart=1#lesson-7'
  );
  assert.equal(isValidHistoryRoute(lessonRoute), true);
  assert.equal(isValidHistoryRoute(null), false);
  assert.equal(isValidHistoryRoute({ appMarker: 'other', screen: 'index', seq: 1 }), false);
});

test('seeds onboarding entry behind initial index screen so back button from index opens onboarding', () => {
  const indexRoute = createRoute({ screen: 'index', expandedUnitId: 1 }, 1);
  const seeded = createSeededInitialStack(indexRoute);
  assert.equal(seeded.entries.length, 2);
  assert.equal(seeded.cursor, 1);
  assert.equal(seeded.entries[0].screen, 'onboarding');
  assert.equal(seeded.entries[1].screen, 'index');

  const afterBack = applyPopStateToStack(seeded, seeded.entries[0], indexRoute);
  assert.equal(afterBack.activeRoute.screen, 'onboarding');
  assert.equal(afterBack.stack.cursor, 0);
});

test('finds exact one-step backward and forward deltas across visited sequence', () => {
  const step1 = createRoute({ screen: 'onboarding', onboardingStep: 'ready' }, 2);
  let stack = createHistoryStackState(step1);
  stack = pushRouteToStack(stack, { screen: 'subject', subjectStep: 'path' }).stack;
  stack = pushRouteToStack(stack, { screen: 'index', indexSubView: 'none' }).stack;

  // At end of sequence: can go back 1, cannot go forward
  assert.equal(findBackDeltaToPredicate(stack, (r) => !r.isExitSentinel), -1);
  assert.equal(findForwardDeltaToPredicate(stack, (r) => !r.isExitSentinel), null);

  // Step back one to subject: can go back 1 and forward 1
  stack = applyPopStateToStack(stack, stack.entries[1], step1).stack;
  assert.equal(stack.cursor, 1);
  assert.equal(findBackDeltaToPredicate(stack, (r) => !r.isExitSentinel), -1);
  assert.equal(findForwardDeltaToPredicate(stack, (r) => !r.isExitSentinel), 1);

  // Step back one to start (onboarding): cannot go back, can go forward 1
  stack = applyPopStateToStack(stack, stack.entries[0], step1).stack;
  assert.equal(stack.cursor, 0);
  assert.equal(findBackDeltaToPredicate(stack, (r) => !r.isExitSentinel), null);
  assert.equal(findForwardDeltaToPredicate(stack, (r) => !r.isExitSentinel), 1);
});

test('skips synthetic bridge entries when stepping back from directly opened index screen', () => {
  const indexRoute = createRoute({ screen: 'index', expandedUnitId: 1 }, 1);
  let stack = createSeededInitialStack(indexRoute);

  // At seeded index without prior visited steps, back arrow has no visited step
  assert.equal(
    findBackDeltaToPredicate(stack, (r) => !r.isExitSentinel && !r.isSyntheticBridge),
    null
  );

  // After visiting subject then returning to index, back arrow steps 1 position to subject (not onboarding)
  stack = pushRouteToStack(stack, { screen: 'subject', subjectStep: 'path' }).stack;
  stack = pushRouteToStack(stack, { screen: 'index', indexSubView: 'none' }).stack;
  const delta = findBackDeltaToPredicate(stack, (r) => !r.isExitSentinel && !r.isSyntheticBridge);
  assert.equal(delta, -1);
  assert.equal(stack.entries[stack.cursor + delta!].screen, 'subject');
});
