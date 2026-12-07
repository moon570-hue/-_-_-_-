export type NotationMode = 'EN' | 'AR';

export type AppScreen =
  | 'onboarding'
  | 'subject'
  | 'quick-test'
  | 'test-results'
  | 'index'
  | 'lesson'
  | 'unit-workshop'
  | 'unit-test'
  | 'anchor-vault'
  | 'graduation';

export type UnitStatus = 'locked' | 'pending' | 'gap' | 'mastered';

export type SimulationId =
  | 'place-value'
  | 'order-ops'
  | 'fraction-decimal'
  | 'ratio-percent'
  | 'power-sci'
  | 'geometry-pythagoras'
  | 'robot-flip'
  | 'fraction-flip'
  | 'root-squares'
  | 'balance-scale'
  | 'pattern-table'
  | 'variable-box'
  | 'simplify-terms'
  | 'coord-inequality'
  | 'binomial-area'
  | 'quadratic-solver'
  | 'rational-domain'
  | 'radical-exponent'
  | 'distance-inequality'
  | 'function-machine'
  | 'function-transform'
  | 'function-families'
  | 'compose-inverse'
  | 'avg-rate-change'
  | 'slope-explorer'
  | 'linear-system'
  | 'compound-inequality'
  | 'polynomial-ops'
  | 'quadratic-parabola'
  | 'euler-growth'
  | 'log-binary'
  | 'radian-unroll'
  | 'trig-wave'
  | 'limit-zoom'
  | 'derivative-car'
  | 'derivative-rules'
  | 'optimization-extrema'
  | 'riemann-integral'
  | 'ftc-bridge';

export type VisualAnchorType =
  | 'place-value-blocks'
  | 'ops-pyramid'
  | 'fraction-decimal-bridge'
  | 'ratio-scale'
  | 'power-sci-anchor'
  | 'geometry-shapes'
  | 'hand-trig'
  | 'robot-180'
  | 'fraction-kcf'
  | 'root-in-out'
  | 'balance-mirror'
  | 'pattern-rule'
  | 'variable-translation'
  | 'like-terms-combine'
  | 'coord-ray'
  | 'area-2ab'
  | 'discriminant-sign'
  | 'rational-restriction'
  | 'distance-ruler'
  | 'machine-io'
  | 'transform-shift'
  | 'family-shapes'
  | 'compose-chain'
  | 'avg-rate-formula'
  | 'rise-run'
  | 'system-intersection'
  | 'compound-interval'
  | 'poly-degree'
  | 'parabola-vertex'
  | 'e-compound'
  | 'log-question'
  | 'radian-arc'
  | 'limit-gap'
  | 'tangent-speed'
  | 'derivative-rules-card'
  | 'extrema-sign'
  | 'riemann-area'
  | 'ftc-loop';

export interface SymbolEntry {
  symbol: string;
  humanMeaning: string;
}

export interface QuizQuestion {
  id: string;
  unitId: number;
  lessonId: number;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface MasteryQuestion extends QuizQuestion {
  difficulty: 'medium' | 'hard';
}

export interface ExerciseItem {
  id: string;
  prompt: string;
  differenceNote: string;
  acceptableAnswers: string[];
  displayAnswer: string;
  steps: string[];
  keypadHints?: string[];
}

export type ExerciseCategory = 'graduated' | 'cumulative' | 'integrative';

export type ExerciseStageId = 'foundational' | 'intermediate' | 'cumulative' | 'integrative';

export type ExerciseDifficulty = 'easy' | 'medium';

export interface SmartExerciseItem {
  id: string;
  category: ExerciseCategory;
  stage?: ExerciseStageId;
  difficulty: ExerciseDifficulty;
  topicTitle: string;
  conceptKey: string;
  prompt: string;
  options?: string[];
  acceptableAnswers: string[];
  displayAnswer: string;
  inputHint?: string;
  initialHint: string;
  firstStepHint: string;
  ruleUsed: string;
  howApplied?: string;
  whyNeeded?: string;
  steps: string[];
  whyCorrect: string;
  mistakeClue: string;
  specificMistakes?: { wrongValues: string[]; clue: string }[];
  isCore?: boolean;
  isSimilarVariant?: boolean;
  adaptiveNote?: string;
  parentExerciseId?: string;
}

export interface IllustrativeConceptExample {
  title: string;
  exampleSituation: string;
  conceptExplanation: string;
  stepByStep: string[];
  takeaway: string;
}

export interface ApplicationItem {
  title: string;
  context: string;
  explanation: string;
}

/**
 * 5-stage discovery narrative shown in Station 1 ("1. العنوان والملخص").
 * Must follow the permanent platform rule (قاعدة الاكتفاء الذاتي داخل الدرس):
 * - Never leave any historical term, number system, notation, method, or concept as a bare name.
 * - Immediately include in place a concise explanation + concrete numeric/visual example.
 * - Include a brief "قبل وبعد" (Before vs. After) concrete comparison showing how the new concept
 *   solves the limitation of the previous approach, with strict historical/scientific accuracy.
 */
export interface DiscoveryJourney {
  lifeBeforeProblem: string;
  problemEmergence: string;
  earlyAttempts: string;
  discoveryMoment: string;
  conceptConnection: string;
}

export interface RealWorldScene {
  title: string;
  imageSrc: string;
  imageAlt: string;
  caption: string;
  challengeQuestion: string;
}

/**
 * Full lesson payload across all 8 stations.
 * Content follows the permanent Self-Contained Explanation Rule (قاعدة الاكتفاء الذاتي داخل الدرس).
 */
export interface LessonData {
  id: number;
  unitId: number;
  title: string;
  scientificTitle: string;
  storyTitle: string;
  hookSummary: string;
  realWorldScene?: RealWorldScene;
  discoveryJourney: DiscoveryJourney;
  dryLaw: string;
  drySubtitle: string;
  dryRecallPrompt: string;
  dryRecallOptions: string[];
  dryRecallCorrectIndex: number;
  dryRecallSteps?: string[];
  dryRecallWhyCorrect?: string;
  symbolGlossary: SymbolEntry[];
  scientistProblem: string;
  twoLineSolution: string;
  simpleDefinition: string;
  mechanismPoints: string[];
  workedExample: {
    problem: string;
    steps: string[];
    finalAnswer: string;
  };
  proofExplanation: string;
  proofSymbols: SymbolEntry[];
  simulationId: SimulationId;
  simulationPrompt: string;
  applications: ApplicationItem[];
  exercises: ExerciseItem[];
  visualAnchor: {
    title: string;
    mnemonicPhrase: string;
    ruleSummary: string;
    visualType: VisualAnchorType;
  };
  skipQuestions: QuizQuestion[];
  warmupQuestion: {
    prompt: string;
    options: string[];
    correctIndex: number;
    quickFixNote: string;
  };
}

export interface ComboQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  involvedLessons: { lessonId: number; role: string }[];
  weakLessonIdOnFail: number;
  explanation: string;
}

export interface UnitWorkshopData {
  title: string;
  storyIntro: string;
  combinedProblem: string;
  combinedResult: string;
  colorSteps: {
    lessonId: number;
    toolName: string;
    colorClass: string;
    stepText: string;
  }[];
  realWorldAssemblyTitle: string;
  realWorldAssemblyDesc: string;
}

export interface UnitData {
  id: number;
  title: string;
  subtitle: string;
  lessonIds: number[];
  retestQuestions: QuizQuestion[];
  workshop: UnitWorkshopData;
  comboQuestions: ComboQuestion[];
}

export interface UserProfile {
  name: string;
  major: string;
  goal: string;
  notation: NotationMode;
}

export interface QuickTestQuestionResult {
  question: QuizQuestion;
  selectedIndex: number;
  isCorrect: boolean;
}

export interface QuickTestSummary {
  scoreOutOf100: number;
  correctCount: number;
  totalCount: number;
  weakUnitIds: number[];
  masteredUnitIds: number[];
  wrongItems: {
    question: QuizQuestion;
    selectedIndex: number;
  }[];
  questionResults?: QuickTestQuestionResult[];
  timedOut?: boolean;
  isRetake?: boolean;
}
