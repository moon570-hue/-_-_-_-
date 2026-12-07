import test from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS_PART_1 } from './lessonsPart1';
import {
  CORE_EXERCISES_PER_CATEGORY,
  CORE_STAGE_CONFIG,
  diagnoseStudentMistake,
  generateAdaptiveSimilarExercise,
  generateExtraExerciseBatch,
  generateParametricSimilarExercise,
  getCoreTenExercisesForLesson,
  getIllustrativeExampleForExercise,
  getInitialExercisesForLesson,
  INITIAL_EXERCISES_COUNT,
  isExerciseAnswerMatch,
  isExerciseSafeForLesson,
  isIllustrativeExampleSafe,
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

test('isExerciseAnswerMatch normalizes Arabic/Western digits, commas, and spacing strictly', () => {
  assert.equal(isExerciseAnswerMatch('٠', 1, ['0']), true);
  assert.equal(isExerciseAnswerMatch(' 0 ', 1, ['0']), true);
  assert.equal(isExerciseAnswerMatch('٤٥٠٩', 1, ['4509', '4,509']), true);
  assert.equal(isExerciseAnswerMatch('٤،٥٠٩', 1, ['4509', '4,509']), true);
  assert.equal(isExerciseAnswerMatch('4 509', 1, ['4509', '4,509']), true);
  assert.equal(isExerciseAnswerMatch('4.5', 1, ['45']), false);
  assert.equal(isExerciseAnswerMatch('٤٠٩٥', 1, ['4509', '4,509']), false);
});

test('diagnoseStudentMistake and generateAdaptiveSimilarExercise adapt to wrong, correct, and idle outcomes safely', () => {
  const lesson1 = LESSONS_PART_1[0];
  const core = getCoreTenExercisesForLesson(lesson1);
  const placeholderEx =
    core.find((ex) => ex.conceptKey.includes('zero') || ex.conceptKey.includes('placeholder')) ??
    core[0];

  const diag = diagnoseStudentMistake(placeholderEx, '459');
  assert.ok(diag.causeTag.trim().length > 0);
  assert.ok(diag.explanation.trim().length > 0);

  const avoid = new Set<string>([placeholderEx.prompt.trim()]);

  const wrongSim = generateAdaptiveSimilarExercise(lesson1, placeholderEx, avoid, {
    attemptOutcome: 'wrong',
    studentAnswer: '459',
  });
  assert.equal(wrongSim.isCore, false);
  assert.equal(wrongSim.isSimilarVariant, true);
  assert.equal(wrongSim.difficulty, 'easy');
  assert.ok(wrongSim.adaptiveNote?.startsWith('موجّه لمعالجة:'));
  assert.notEqual(wrongSim.prompt.trim(), placeholderEx.prompt.trim());
  assert.equal(isExerciseSafeForLesson(1, wrongSim), true);
  assert.equal(isMathAnswerCorrect(wrongSim.displayAnswer, wrongSim.acceptableAnswers), true);

  avoid.add(wrongSim.prompt.trim());
  const correctSim = generateAdaptiveSimilarExercise(lesson1, placeholderEx, avoid, {
    attemptOutcome: 'correct',
    studentAnswer: placeholderEx.displayAnswer,
  });
  assert.equal(correctSim.isCore, false);
  assert.equal(correctSim.isSimilarVariant, true);
  assert.equal(correctSim.difficulty, 'medium');
  assert.equal(correctSim.adaptiveNote, 'تحدٍّ أعلى في المهارة نفسها');
  assert.notEqual(correctSim.prompt.trim(), placeholderEx.prompt.trim());
  assert.equal(isExerciseSafeForLesson(1, correctSim), true);
  assert.equal(isMathAnswerCorrect(correctSim.displayAnswer, correctSim.acceptableAnswers), true);
});

test('generateExtraExerciseBatch produces 3 distinct, safe optional exercises for توليد المزيد', () => {
  const lesson1 = LESSONS_PART_1[0];
  const core = getCoreTenExercisesForLesson(lesson1);
  const existing = new Set<string>(core.map((c) => c.prompt.trim()));

  const batch = generateExtraExerciseBatch(lesson1, existing, 3);
  assert.equal(batch.length, 3);

  const batchPrompts = new Set<string>();
  for (const item of batch) {
    assert.equal(item.isCore, false);
    assert.equal(isExerciseSafeForLesson(1, item), true);
    assert.equal(existing.has(item.prompt.trim()), false);
    assert.equal(batchPrompts.has(item.prompt.trim()), false);
    batchPrompts.add(item.prompt.trim());
    assert.equal(isMathAnswerCorrect(item.displayAnswer, item.acceptableAnswers), true);
  }
});

test('getIllustrativeExampleForExercise provides safe syllabus-grounded examples without leaking current exercise answer', () => {
  const lesson1 = LESSONS_PART_1[0];
  const coreTen = getCoreTenExercisesForLesson(lesson1);

  for (const ex of coreTen) {
    const example = getIllustrativeExampleForExercise(lesson1, ex, []);
    assert.equal(
      isIllustrativeExampleSafe(1, example, ex),
      true,
      `Expected safe non-leaking illustrative example for ${ex.id}`
    );
    assert.ok(example.stepByStep.length >= 2);
  }

  const targetEx = coreTen.find((ex) => ex.displayAnswer === '4,509') ?? coreTen[4];
  assert.equal(
    isIllustrativeExampleSafe(
      1,
      {
        title: 'مثال غير آمن',
        exampleSituation: 'اجمع 100 + 200.',
        conceptExplanation: 'شرح الجمع',
        stepByStep: ['100 + 200 = 300'],
        takeaway: 'تدرّب على الجمع',
      },
      targetEx
    ),
    false
  );

  assert.equal(
    isIllustrativeExampleSafe(
      1,
      {
        title: 'مثال يكشف الإجابة',
        exampleSituation: `العدد الصحيح المطلوب هو ${targetEx.displayAnswer}.`,
        conceptExplanation: 'شرح القيمة المكانية',
        stepByStep: [`الجواب المباشر ${targetEx.displayAnswer}`],
        takeaway: 'انتهى الحل',
      },
      targetEx
    ),
    false
  );
});

test('getIllustrativeExampleForExercise simplifies similar questions with everyday examples and why-it-works without revealing answers', () => {
  const lesson1 = LESSONS_PART_1[0];
  const coreTen = getCoreTenExercisesForLesson(lesson1);

  for (const ex of coreTen) {
    for (const outcome of ['idle', 'wrong', 'correct'] as const) {
      const sim = generateAdaptiveSimilarExercise(lesson1, ex, new Set([ex.prompt]), {
        attemptOutcome: outcome,
        studentAnswer: outcome === 'wrong' ? '99' : undefined,
      });
      const simpleExample = getIllustrativeExampleForExercise(lesson1, sim, []);
      assert.equal(
        isIllustrativeExampleSafe(1, simpleExample, sim),
        true,
        `Expected safe simplified illustrative example for similar variant of ${ex.id} (${outcome})`
      );
      assert.ok(simpleExample.conceptExplanation.includes('لماذا تنجح الفكرة؟'));
      assert.ok(simpleExample.stepByStep.length >= 2);
    }
  }
});
