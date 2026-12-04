import type {
  ComboQuestion,
  LessonData,
  QuickTestSummary,
  QuizQuestion,
  UnitData,
  UnitStatus,
} from '../types';

export function scoreQuickTest(
  answers: Record<string, number>,
  questions: QuizQuestion[],
  units: UnitData[]
): QuickTestSummary {
  const totalCount = questions.length;
  let correctCount = 0;
  const wrongItems: { question: QuizQuestion; selectedIndex: number }[] = [];
  const unitWrongCounts: Record<number, number> = {};

  for (const q of questions) {
    const selected = answers[q.id];
    if (selected === q.correctIndex) {
      correctCount += 1;
    } else {
      wrongItems.push({
        question: q,
        selectedIndex: typeof selected === 'number' ? selected : -1,
      });
      unitWrongCounts[q.unitId] = (unitWrongCounts[q.unitId] ?? 0) + 1;
    }
  }

  const scoreOutOf100 = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
  const weakUnitIds: number[] = [];
  const masteredUnitIds: number[] = [];

  for (const unit of units) {
    if ((unitWrongCounts[unit.id] ?? 0) > 0) {
      weakUnitIds.push(unit.id);
    } else {
      masteredUnitIds.push(unit.id);
    }
  }

  return {
    scoreOutOf100,
    correctCount,
    totalCount,
    weakUnitIds,
    masteredUnitIds,
    wrongItems,
  };
}

/**
 * Safeguard for warm-up review:
 * - Never triggers on Lesson 1.
 * - If user entered directly or jumped ahead via Quick Test, prefers L-1 if completed,
 *   otherwise falls back to the most recently completed lesson prior to L,
 *   or skips cleanly if no prior lesson has been completed yet.
 */
export function getWarmupLessonId(
  currentLessonId: number,
  completedLessonIds: number[],
  allLessons: LessonData[]
): number | null {
  if (currentLessonId <= 1) return null;
  const currentIndex = allLessons.findIndex((l) => l.id === currentLessonId);
  if (currentIndex <= 0) return null;

  const prevLesson = allLessons[currentIndex - 1];
  if (completedLessonIds.includes(prevLesson.id)) {
    return prevLesson.id;
  }

  // Fallback to most recently completed earlier lesson if user jumped via placement test
  const priorCompleted = completedLessonIds.filter((id) => id < currentLessonId);
  if (priorCompleted.length > 0) {
    return priorCompleted[priorCompleted.length - 1];
  }

  return null;
}

export function isUnitLessonsComplete(unit: UnitData, completedLessonIds: number[]): boolean {
  return unit.lessonIds.every((id) => completedLessonIds.includes(id));
}

export function deriveUnitStatus(
  unit: UnitData,
  completedLessonIds: number[],
  masteredUnitIds: number[],
  gapUnitIds: number[]
): UnitStatus {
  if (masteredUnitIds.includes(unit.id)) return 'mastered';
  if (gapUnitIds.includes(unit.id)) return 'gap';
  if (isUnitLessonsComplete(unit, completedLessonIds)) return 'pending';
  return 'pending';
}

export function diagnoseComboMistake(
  question: ComboQuestion,
  selectedIndex: number
): { isCorrect: boolean; weakLessonId: number | null } {
  if (selectedIndex === question.correctIndex) {
    return { isCorrect: true, weakLessonId: null };
  }
  return {
    isCorrect: false,
    weakLessonId: question.weakLessonIdOnFail,
  };
}
