import type { NotebookToken, PolyModuleId } from '../types';

export interface LevelThreeGateChallenge {
  module: PolyModuleId;
  title: string;
  promptTokens: NotebookToken[];
  expectedPolynomial: string;
  displayAnswer: string;
  placeholder: string;
  justificationPrompt: string;
  retryHint: string;
}

/**
 * Questões-filtro inéditas (diferentes das listas N2 e N3) usadas na
 * Verificação Rápida ("Acho que já sei") para liberar o Nível 3 com evidência
 * de domínio + justificativa curta escrita.
 */
export const LEVEL_THREE_GATE_CHALLENGES: Record<PolyModuleId, LevelThreeGateChallenge> = {
  'like-terms': {
    module: 'like-terms',
    title: 'Verificação Rápida — Termos Semelhantes',
    promptTokens: [
      { type: 'text', value: 'Reduza os termos semelhantes sem dicas: ' },
      { type: 'text', value: '4x + 5 + 3x − 2', bold: true },
    ],
    expectedPolynomial: '7x + 3',
    displayAnswer: '7x + 3',
    placeholder: 'Digite a expressão reduzida',
    justificationPrompt: 'Explique em 1 frase por que o número 3 não se junta ao termo em x.',
    retryHint:
      'Revise a separação entre termos com x e constantes no Nível 2 antes de tentar o desafio autônomo.',
  },
  'add-sub': {
    module: 'add-sub',
    title: 'Verificação Rápida — Adição e Subtração',
    promptTokens: [
      { type: 'text', value: 'Calcule sem dicas: ' },
      { type: 'text', value: '(5', bold: true },
      { type: 'sup', base: 'x', exp: '2' },
      { type: 'text', value: ' + 2x − 1) − (2', bold: true },
      { type: 'sup', base: 'x', exp: '2' },
      { type: 'text', value: ' − 3x + 4)', bold: true },
    ],
    expectedPolynomial: '3x^2 + 5x - 5',
    displayAnswer: '3x² + 5x − 5',
    placeholder: 'Digite o polinômio resultante',
    justificationPrompt: 'Explique em 1 frase o que aconteceu com os sinais do segundo parêntese.',
    retryHint:
      'Dê uma passada no Nível 2 para praticar a inversão de todos os sinais na subtração antes de avançar.',
  },
  multiply: {
    module: 'multiply',
    title: 'Verificação Rápida — Multiplicação',
    promptTokens: [
      { type: 'text', value: 'Multiplique e reduza sem dicas: ' },
      { type: 'text', value: '(x + 4) · (x + 1)', bold: true },
    ],
    expectedPolynomial: 'x^2 + 5x + 4',
    displayAnswer: 'x² + 5x + 4',
    placeholder: 'Digite o polinômio reduzido',
    justificationPrompt: 'Explique em 1 frase por que aparecem x², x e um número sem letra na resposta.',
    retryHint:
      'Pratique a distributiva completa (e o modelo de área) no Nível 2 antes de voltar ao desafio.',
  },
  division: {
    module: 'division',
    title: 'Verificação Rápida — Divisão',
    promptTokens: [
      { type: 'text', value: 'Calcule o quociente sem dicas: ' },
      { type: 'text', value: '(8', bold: true },
      { type: 'sup', base: 'x', exp: '2' },
      { type: 'text', value: ' + 4x) ÷ (2x)', bold: true },
    ],
    expectedPolynomial: '4x + 2',
    displayAnswer: '4x + 2',
    placeholder: 'Digite o quociente',
    justificationPrompt: 'Explique em 1 frase o que você fez com os coeficientes e com os expoentes.',
    retryHint:
      'Use o Nível 2 para revisar a divisão termo a termo antes de enfrentar o Nível 3 autônomo.',
  },
};
