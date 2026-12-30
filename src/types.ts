import type React from 'react';

export type PolyModuleId = 'like-terms' | 'add-sub' | 'multiply' | 'division';

export type ViewId = 'home' | PolyModuleId | 'records';

export type FadingLevel = 'level-1' | 'level-2' | 'level-3';

export type ErrorCategory =
  | 'nenhum'
  | 'fusao_nao_semelhantes'
  | 'soma_expoentes_adicao'
  | 'erro_sinal_subtracao'
  | 'erro_expoente_multiplicacao'
  | 'distributiva_incompleta'
  | 'erro_expoente_divisao'
  | 'erro_sinal_chave_divisao'
  | 'erro_aritmetico_coeficiente'
  | 'sintaxe_invalida';

export type AffectiveRating = 'autonomo' | 'praticar' | 'dificuldade' | null;

export interface SessionRecord {
  id: string;
  timestamp: string;
  participantCode: string;
  module: PolyModuleId;
  moduleLabel: string;
  fadingLevel: FadingLevel;
  activityTitle: string;
  inputSummary: string;
  resultSummary: string;
  attempts: number;
  errorCategories: ErrorCategory[];
  hintsViewed: number;
  checkpointsPassed: number;
  conceptualRevisions: number;
  firstTrySteps?: number;
  durationSeconds: number;
  affectiveRating: AffectiveRating;
  studentNote?: string;
  reflectionQuestion?: string;
  studentExplanation?: string;
  outcome?: 'resolvido' | 'nao_concluido';
  wrongInputs?: string[];
  contingencyEvents?: string[];
}

export interface PolyTerm {
  coeff: number;
  variable: string;
  exp: number;
}

export type PolyOperator = '+' | '-';

export interface ScaffoldStep {
  title: string;
  question: string;
  options: string[];
  correctIndex: number;
  hint: string;
  explanation: string;
  renderMath: () => React.ReactNode;
}

export interface TermFamilyGroup {
  familyKey: string;
  label: string;
  terms: PolyTerm[];
  sumTerm: PolyTerm | null;
}

export interface LikeTermsSolution {
  originalText: string;
  rawTerms: PolyTerm[];
  families: TermFamilyGroup[];
  resultTerms: PolyTerm[];
  formattedResult: string;
}

export interface PolyAddSubSolution {
  polyAText: string;
  polyBText: string;
  operator: PolyOperator;
  signsTerms: PolyTerm[];
  families: TermFamilyGroup[];
  resultTerms: PolyTerm[];
  formattedResult: string;
}

export interface MultiplyPartialTerm {
  fromA: PolyTerm;
  fromB: PolyTerm;
  product: PolyTerm;
}

export interface PolyMultiplySolution {
  polyAText: string;
  polyBText: string;
  partials: MultiplyPartialTerm[];
  families: TermFamilyGroup[];
  resultTerms: PolyTerm[];
  formattedResult: string;
}

export interface LongDivisionIteration {
  subtractTerms: PolyTerm[];
  remainderTerms: PolyTerm[];
}

export interface LongDivisionTrace {
  dividendTerms: PolyTerm[];
  divisorTerms: PolyTerm[];
  quotientTerms: PolyTerm[];
  remainderTerms: PolyTerm[];
  iterations: LongDivisionIteration[];
}

export interface PolyDivisionSolution {
  dividendText: string;
  divisorText: string;
  variable: string;
  trace: LongDivisionTrace;
  quotientTerms: PolyTerm[];
  remainderTerms: PolyTerm[];
  isExact: boolean;
  formattedResult: string;
}

export interface ErrorDiagnosis {
  category: ErrorCategory;
  title: string;
  cognitiveMessage: string;
  affectiveMessage: string;
}

// Notebook Sheet & Guided Practice Types
export type NotebookToken =
  | { type: 'text'; value: string; bold?: boolean }
  | { type: 'frac'; num: string; den: string }
  | { type: 'sup'; base: string; exp: string };

export interface NotebookLine {
  tokens: NotebookToken[];
}

export interface HintCheckpoint {
  prompt: string;
  type: 'select' | 'number';
  options?: string[];
  answer: string | number;
  placeholder?: string;
}

export interface GuidedHintStep {
  question: string;
  notebookLines: NotebookLine[];
  note?: string;
  check?: HintCheckpoint;
}

export type ExerciseDiagram =
  | {
      type: 'polygon-perimeter';
      caption: string;
      /** Optional custom vertices [topLeft, topRight, bottomRight, bottomLeft] in 460x216 SVG coords */
      vertices?: [
        [number, number],
        [number, number],
        [number, number],
        [number, number],
      ];
      sides: {
        position: 'top' | 'right' | 'bottom' | 'left';
        label: string;
        familyIndex: number; // 0, 1, 2 for accessible highlight grouping
      }[];
    }
  | {
      type: 'two-plots-compare';
      caption: string;
      labelA: string;
      exprA: string;
      labelB: string;
      exprB: string;
      operation: '+' | '-';
    }
  | {
      type: 'area-model';
      caption: string;
      widthParts: [string, string];
      heightParts: [string, string];
      cellExpressions: [[string, string], [string, string]];
      cellProducts: [[string, string], [string, string]];
    }
  | {
      type: 'missing-side-area';
      caption: string;
      totalArea: string;
      knownSide: string;
      firstStepHint: string;
      /** Approximate horizontal fraction (0..1) for the Level 2 dashed partition line */
      splitRatio?: number;
    };

export interface PolyExercise {
  id: string;
  module: PolyModuleId;
  level: 'level-2' | 'level-3';
  title: string;
  skillFocus: string;
  promptTokens: NotebookToken[];
  diagram?: ExerciseDiagram;
  expectedPolynomial: string;
  displayAnswer: string;
  answerPlaceholder: string;
  /** Context metadata for automatic algebraic error diagnosis */
  diagnosisContext: {
    operation: 'like-terms' | 'add' | 'sub' | 'mul' | 'div';
    polyA?: string;
    polyB?: string;
  };
  hints: GuidedHintStep[];
  reviewLines: NotebookLine[];
}
