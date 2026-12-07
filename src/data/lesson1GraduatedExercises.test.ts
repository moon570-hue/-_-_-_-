import test from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS_PART_1 } from './lessonsPart1';
import {
  CORE_EXERCISES_PER_CATEGORY,
  CORE_STAGE_CONFIG,
  generateParametricSimilarExercise,
  getCoreTenExercisesForLesson,
  getInitialExercisesForLesson,
  INITIAL_EXERCISES_COUNT,
  isExerciseSafeForLesson,
  LESSON_1_CUMULATIVE_BANK,
  LESSON_1_GRADUATED_BANK,
  LESSON_1_INTEGRATIVE_BANK,
  MAX_EXERCISES_PER_CATEGORY,
  MAX_EXTRA_EXERCISES_PER_CATEGORY,
  REQUIRED_EXERCISES_TO_UNLOCK,
  TOTAL_CORE_EXERCISES,
} from './lesson1GraduatedExercises';
import { isMathAnswerCorrect } from '../utils/notation';

test('Lesson 1 core exercises follow 3+3+2+2 (10 total) with safe options and guidance', () => {
  const lesson1 = LESSONS_PART_1[0];
  assert.equal(lesson1.id, 1);

  assert.equal(CORE_EXERCISES_PER_CATEGORY, 3);
  assert.equal(INITIAL_EXERCISES_COUNT, 3);
  assert.equal(TOTAL_CORE_EXERCISES, 10);
  assert.equal(REQUIRED_EXERCISES_TO_UNLOCK, 10);
  assert.equal(MAX_EXTRA_EXERCISES_PER_CATEGORY, 10);
  assert.deepEqual(
    CORE_STAGE_CONFIG.map((s) => s.count),
    [3, 3, 2, 2]
  );

  const coreTen = getCoreTenExercisesForLesson(lesson1);
  assert.equal(coreTen.length, 10);
  assert.ok(coreTen.every((ex) => ex.isCore === true));
  assert.deepEqual(
    coreTen.map((ex) => ex.stage),
    [
      'foundational',
      'foundational',
      'foundational',
      'intermediate',
      'intermediate',
      'intermediate',
      'cumulative',
      'cumulative',
      'integrative',
      'integrative',
    ]
  );
  for (const ex of coreTen) {
    assert.equal(isExerciseSafeForLesson(1, ex), true, `Expected safe core exercise: ${ex.id}`);
    assert.ok(Array.isArray(ex.options) && ex.options.length === 4, `Expected 4 options on ${ex.id}`);
    assert.ok(ex.options.includes(ex.displayAnswer), `Expected displayAnswer in options for ${ex.id}`);
    assert.ok((ex.howApplied ?? '').trim().length > 0);
    assert.ok((ex.whyNeeded ?? '').trim().length > 0);
  }

  for (const cat of ['graduated', 'cumulative', 'integrative'] as const) {
    const coreList = getInitialExercisesForLesson(lesson1, cat);
    assert.equal(coreList.length, 3);
    assert.ok(coreList.every((ex) => ex.isCore === true));
    assert.equal(coreList[0].difficulty, 'easy');
    assert.equal(coreList[2].difficulty, 'medium');
  }

  assert.equal(LESSON_1_GRADUATED_BANK.length, MAX_EXERCISES_PER_CATEGORY);
  assert.equal(LESSON_1_CUMULATIVE_BANK.length, MAX_EXERCISES_PER_CATEGORY);
  assert.equal(LESSON_1_INTEGRATIVE_BANK.length, MAX_EXERCISES_PER_CATEGORY);

  const all = [
    ...LESSON_1_GRADUATED_BANK,
    ...LESSON_1_CUMULATIVE_BANK,
    ...LESSON_1_INTEGRATIVE_BANK,
  ];

  for (const ex of all) {
    assert.equal(isExerciseSafeForLesson(1, ex), true, `Expected safe Lesson 1 exercise: ${ex.id}`);
    assert.equal(
      isMathAnswerCorrect(ex.displayAnswer, ex.acceptableAnswers),
      true,
      `Expected displayAnswer to match acceptableAnswers for ${ex.id}`
    );
    assert.ok(ex.initialHint.trim().length > 0);
    assert.ok(ex.firstStepHint.trim().length > 0);
    assert.ok(ex.ruleUsed.trim().length > 0);
    assert.ok(ex.whyCorrect.trim().length > 0);
    assert.ok(ex.mistakeClue.trim().length > 0);
    assert.ok(ex.steps.length >= 2);
  }
});

test('isExerciseSafeForLesson rejects unlearned arithmetic in Lesson 1', () => {
  const unsafe = {
    ...LESSON_1_GRADUATED_BANK[0],
    prompt: 'احسب ناتج 5 + 3',
    displayAnswer: '8',
    acceptableAnswers: ['8'],
  };
  assert.equal(isExerciseSafeForLesson(1, unsafe), false);

  const unsafeWord = {
    ...LESSON_1_GRADUATED_BANK[0],
    prompt: 'اضرب العدد 4 في 10',
    displayAnswer: '40',
    acceptableAnswers: ['40'],
  };
  assert.equal(isExerciseSafeForLesson(1, unsafeWord), false);
});

test('generateParametricSimilarExercise produces safe, distinct optional variants excluded from core count across all 3 banks', () => {
  const lesson1 = LESSONS_PART_1[0];
  const allBanks = [
    ...LESSON_1_GRADUATED_BANK,
    ...LESSON_1_CUMULATIVE_BANK,
    ...LESSON_1_INTEGRATIVE_BANK,
  ];
  for (const src of allBanks) {
    const avoid = new Set<string>([src.prompt.trim()]);
    const sim = generateParametricSimilarExercise(lesson1, src, avoid);
    assert.equal(sim.category, src.category);
    assert.equal(sim.difficulty, src.difficulty);
    assert.equal(sim.isSimilarVariant, true);
    assert.equal(sim.isCore, false);
    assert.notEqual(sim.prompt.trim(), src.prompt.trim());
    assert.equal(isExerciseSafeForLesson(1, sim), true, `Expected safe similar variant for ${src.id}`);
    assert.equal(isMathAnswerCorrect(sim.displayAnswer, sim.acceptableAnswers), true);
  }
});
