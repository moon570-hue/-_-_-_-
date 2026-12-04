import test from 'node:test';
import assert from 'node:assert/strict';
import {
  diagnoseComboMistake,
  getWarmupLessonId,
  isUnitLessonsComplete,
  scoreQuickTest,
} from './curriculum';
import type { ComboQuestion, LessonData, QuizQuestion, UnitData } from '../types';

const mockUnits: UnitData[] = [
  {
    id: 1,
    title: 'U1',
    subtitle: 'S1',
    lessonIds: [1, 2],
    retestQuestions: [],
    workshop: {
      title: '',
      storyIntro: '',
      combinedProblem: '',
      combinedResult: '',
      colorSteps: [],
      realWorldAssemblyTitle: '',
      realWorldAssemblyDesc: '',
    },
    comboQuestions: [],
  },
  {
    id: 2,
    title: 'U2',
    subtitle: 'S2',
    lessonIds: [3, 4],
    retestQuestions: [],
    workshop: {
      title: '',
      storyIntro: '',
      combinedProblem: '',
      combinedResult: '',
      colorSteps: [],
      realWorldAssemblyTitle: '',
      realWorldAssemblyDesc: '',
    },
    comboQuestions: [],
  },
];

const mockQuestions: QuizQuestion[] = [
  { id: 'q1', unitId: 1, lessonId: 1, prompt: 'p1', options: ['a', 'b'], correctIndex: 0, explanation: '' },
  { id: 'q2', unitId: 1, lessonId: 2, prompt: 'p2', options: ['a', 'b'], correctIndex: 1, explanation: '' },
  { id: 'q3', unitId: 2, lessonId: 3, prompt: 'p3', options: ['a', 'b'], correctIndex: 0, explanation: '' },
  { id: 'q4', unitId: 2, lessonId: 4, prompt: 'p4', options: ['a', 'b'], correctIndex: 1, explanation: '' },
];

test('scores quick test out of 100 and identifies weak vs mastered units', () => {
  const summary = scoreQuickTest({ q1: 0, q2: 1, q3: 1, q4: 1 }, mockQuestions, mockUnits);
  assert.equal(summary.scoreOutOf100, 75);
  assert.equal(summary.correctCount, 3);
  assert.deepEqual(summary.masteredUnitIds, [1]);
  assert.deepEqual(summary.weakUnitIds, [2]);
  assert.equal(summary.wrongItems.length, 1);
  assert.equal(summary.wrongItems[0].question.id, 'q3');
});

test('selects warm-up lesson safely without asking uncompleted lessons', () => {
  const lessons = [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }] as LessonData[];
  assert.equal(getWarmupLessonId(1, [], lessons), null);
  assert.equal(getWarmupLessonId(3, [], lessons), null);
  assert.equal(getWarmupLessonId(3, [1], lessons), 1);
  assert.equal(getWarmupLessonId(3, [1, 2], lessons), 2);
});

test('checks unit completion and diagnoses combo mistakes to the weak lesson', () => {
  assert.equal(isUnitLessonsComplete(mockUnits[0], [1]), false);
  assert.equal(isUnitLessonsComplete(mockUnits[0], [1, 2]), true);

  const combo: ComboQuestion = {
    id: 'c1',
    prompt: 'combo',
    options: ['a', 'b'],
    correctIndex: 1,
    involvedLessons: [{ lessonId: 1, role: 'sign' }, { lessonId: 2, role: 'fraction' }],
    weakLessonIdOnFail: 2,
    explanation: 'e',
  };
  assert.deepEqual(diagnoseComboMistake(combo, 0), { isCorrect: false, weakLessonId: 2 });
  assert.deepEqual(diagnoseComboMistake(combo, 1), { isCorrect: true, weakLessonId: null });
});
