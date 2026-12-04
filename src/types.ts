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
  | 'robot-flip'
  | 'fraction-flip'
  | 'root-squares'
  | 'balance-scale'
  | 'binomial-area'
  | 'distance-inequality'
  | 'function-machine'
  | 'slope-explorer'
  | 'euler-growth'
  | 'log-binary'
  | 'radian-unroll'
  | 'trig-wave'
  | 'limit-zoom'
  | 'derivative-car';

export type VisualAnchorType =
  | 'hand-trig'
  | 'robot-180'
  | 'fraction-kcf'
  | 'root-in-out'
  | 'balance-mirror'
  | 'area-2ab'
  | 'distance-ruler'
  | 'machine-io'
  | 'rise-run'
  | 'e-compound'
  | 'log-question'
  | 'radian-arc'
  | 'limit-gap'
  | 'tangent-speed';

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

export interface ApplicationItem {
  title: string;
  context: string;
  explanation: string;
}

export interface LessonData {
  id: number;
  unitId: number;
  title: string;
  hookSummary: string;
  dryLaw: string;
  drySubtitle: string;
  dryRecallPrompt: string;
  dryRecallOptions: string[];
  dryRecallCorrectIndex: number;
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
}
