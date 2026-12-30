import type { PolyExercise, PolyModuleId } from '../types';

export const POLYNOMIAL_EXERCISES: PolyExercise[] = [
  // ============================================================
  // MÓDULO 1: TERMOS SEMELHANTES E EXPRESSÕES ABERTAS
  // ============================================================
  {
    id: 'lt-l2-1',
    module: 'like-terms',
    level: 'level-2',
    title: 'Questão 1 — Agrupar famílias simples',
    skillFocus: 'Separar termos em x das constantes sem fundir famílias diferentes',
    promptTokens: [
      { type: 'text', value: 'Reduza os termos semelhantes: ' },
      { type: 'text', value: '5x + 3 + 2x − 1', bold: true },
    ],
    expectedPolynomial: '7x + 2',
    displayAnswer: '7x + 2',
    answerPlaceholder: 'Digite a expressão reduzida',
    diagnosisContext: {
      operation: 'like-terms',
      polyA: '5x + 3 + 2x - 1',
    },
    hints: [
      {
        question: 'Etapa 1: Identifique quais termos pertencem à mesma família literal.',
        notebookLines: [
          {
            tokens: [
              { type: 'text', value: 'Família em x: ' },
              { type: 'text', value: '5x  e  + 2x', bold: true },
            ],
          },
          {
            tokens: [
              { type: 'text', value: 'Família das constantes (sem letra): ' },
              { type: 'text', value: '+ 3  e  − 1', bold: true },
            ],
          },
        ],
        note: 'Só podemos somar ou subtrair termos que têm exatamente a mesma parte literal.',
        check: {
          prompt: 'Antes de continuar: quanto resulta a família em x (5x + 2x)?',
          type: 'select',
          options: ['7x', '7x²', '10x'],
          answer: '7x',
        },
      },
      {
        question: 'Etapa 2: Reduza as constantes e mantenha a expressão aberta.',
        notebookLines: [
          {
            tokens: [
              { type: 'text', value: 'Constantes: 3 − 1 = ' },
              { type: 'text', value: '2', bold: true },
            ],
          },
          {
            tokens: [
              { type: 'text', value: 'Agora escreva os dois grupos juntos, sem fundir x com número!' },
            ],
          },
        ],
        note: 'Na álgebra, uma soma de famílias diferentes permanece aberta como resposta final.',
      },
    ],
    reviewLines: [
      { tokens: [{ type: 'text', value: '5x + 3 + 2x − 1' }] },
      { tokens: [{ type: 'text', value: '= (5x + 2x) + (3 − 1)' }] },
      { tokens: [{ type: 'text', value: '= 7x + 2', bold: true }] },
    ],
  },
  {
    id: 'lt-l2-2',
    module: 'like-terms',
    level: 'level-2',
    title: 'Questão 2 — Diferença entre a² e a',
    skillFocus: 'Reconhecer que expoentes diferentes formam famílias distintas',
    promptTokens: [
      { type: 'text', value: 'Simplifique a expressão: ' },
      { type: 'text', value: '4', bold: true },
      { type: 'sup', base: 'a', exp: '2' },
      { type: 'text', value: ' + 3a − ', bold: true },
      { type: 'sup', base: 'a', exp: '2' },
      { type: 'text', value: ' + 2a', bold: true },
    ],
    expectedPolynomial: '3a^2 + 5a',
    displayAnswer: '3a² + 5a',
    answerPlaceholder: 'Digite a expressão reduzida',
    diagnosisContext: {
      operation: 'like-terms',
      polyA: '4a^2 + 3a - a^2 + 2a',
    },
    hints: [
      {
        question: 'Etapa 1: Separe termos com a² dos termos com a.',
        notebookLines: [
          {
            tokens: [
              { type: 'text', value: 'Família ' },
              { type: 'sup', base: 'a', exp: '2' },
              { type: 'text', value: ': 4' },
              { type: 'sup', base: 'a', exp: '2' },
              { type: 'text', value: ' − 1' },
              { type: 'sup', base: 'a', exp: '2' },
            ],
          },
          {
            tokens: [
              { type: 'text', value: 'Família a: ' },
              { type: 'text', value: '+ 3a + 2a', bold: true },
            ],
          },
        ],
        note: 'Lembre-se: −a² tem coeficiente oculto −1, e o expoente nunca muda na soma/subtração.',
        check: {
          prompt: 'Qual é o resultado da família em a² (4a² − a²)?',
          type: 'select',
          options: ['3a²', '3a', '4a²'],
          answer: '3a²',
        },
      },
      {
        question: 'Etapa 2: Reduza a família em a e mantenha os dois termos separados.',
        notebookLines: [
          {
            tokens: [
              { type: 'text', value: 'Família a: 3a + 2a = ' },
              { type: 'text', value: '5a', bold: true },
            ],
          },
          {
            tokens: [
              { type: 'text', value: 'Junte as duas famílias na resposta final sem misturar ' },
              { type: 'sup', base: 'a', exp: '2' },
              { type: 'text', value: ' com a.' },
            ],
          },
        ],
      },
    ],
    reviewLines: [
      {
        tokens: [
          { type: 'text', value: '4' },
          { type: 'sup', base: 'a', exp: '2' },
          { type: 'text', value: ' + 3a − ' },
          { type: 'sup', base: 'a', exp: '2' },
          { type: 'text', value: ' + 2a' },
        ],
      },
      {
        tokens: [
          { type: 'text', value: '= (4' },
          { type: 'sup', base: 'a', exp: '2' },
          { type: 'text', value: ' − 1' },
          { type: 'sup', base: 'a', exp: '2' },
          { type: 'text', value: ') + (3a + 2a)' },
        ],
      },
      {
        tokens: [
          { type: 'text', value: '= 3', bold: true },
          { type: 'sup', base: 'a', exp: '2' },
          { type: 'text', value: ' + 5a', bold: true },
        ],
      },
    ],
  },
  {
    id: 'lt-l2-3',
    module: 'like-terms',
    level: 'level-2',
    title: 'Questão 3 — Três famílias com sinais negativos',
    skillFocus: 'Organizar três famílias distintas operando coeficientes inteiros',
    promptTokens: [
      { type: 'text', value: 'Reduza os termos semelhantes: ' },
      { type: 'text', value: '6', bold: true },
      { type: 'sup', base: 'x', exp: '2' },
      { type: 'text', value: ' − 4x + 5 − 2', bold: true },
      { type: 'sup', base: 'x', exp: '2' },
      { type: 'text', value: ' + x − 8', bold: true },
    ],
    expectedPolynomial: '4x^2 - 3x - 3',
    displayAnswer: '4x² − 3x − 3',
    answerPlaceholder: 'Digite a expressão reduzida',
    diagnosisContext: {
      operation: 'like-terms',
      polyA: '6x^2 - 4x + 5 - 2x^2 + x - 8',
    },
    hints: [
      {
        question: 'Etapa 1: Agrupe os seis termos em três famílias (x², x e constantes).',
        notebookLines: [
          {
            tokens: [
              { type: 'text', value: 'Em ' },
              { type: 'sup', base: 'x', exp: '2' },
              { type: 'text', value: ': 6' },
              { type: 'sup', base: 'x', exp: '2' },
              { type: 'text', value: ' − 2' },
              { type: 'sup', base: 'x', exp: '2' },
            ],
          },
          { tokens: [{ type: 'text', value: 'Em x: −4x + 1x' }] },
          { tokens: [{ type: 'text', value: 'Constantes: +5 − 8' }] },
        ],
        check: {
          prompt: 'Qual é o coeficiente resultante da família em x (−4 + 1)?',
          type: 'number',
          answer: -3,
          placeholder: 'Digite um número inteiro',
        },
      },
      {
        question: 'Etapa 2: Finalize as contas em x² e nas constantes no seu caderno.',
        notebookLines: [
          {
            tokens: [
              { type: 'text', value: 'Em ' },
              { type: 'sup', base: 'x', exp: '2' },
              { type: 'text', value: ': 6 − 2 = 4 (mantém ' },
              { type: 'sup', base: 'x', exp: '2' },
              { type: 'text', value: ')' },
            ],
          },
          { tokens: [{ type: 'text', value: 'Constantes: 5 − 8 = −3' }] },
        ],
        note: 'Escreva os três resultados na forma de um polinômio organizado.',
      },
    ],
    reviewLines: [
      {
        tokens: [
          { type: 'text', value: '(6' },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' − 2' },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ') + (−4x + x) + (5 − 8)' },
        ],
      },
      {
        tokens: [
          { type: 'text', value: '= 4', bold: true },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' − 3x − 3', bold: true },
        ],
      },
    ],
  },
  {
    id: 'lt-l2-4',
    module: 'like-terms',
    level: 'level-2',
    title: 'Questão 4 (Visual) — Perímetro da horta escolar',
    skillFocus: 'Modelar perímetro de figura com lados algébricos mantendo expressão aberta',
    promptTokens: [
      {
        type: 'text',
        value:
          'Observe as medidas dos quatro lados da horta abaixo. Escreva o polinômio reduzido que representa o ',
      },
      { type: 'text', value: 'perímetro total', bold: true },
      { type: 'text', value: ' da horta:' },
    ],
    diagram: {
      type: 'polygon-perimeter',
      caption: 'Horta em formato de trapézio',
      // Proporção fiel para x = 4: topo=11 (220px), direita=5 (100px), base=14 (280px), esquerda=4 (80px)
      vertices: [
        [90, 68],
        [310, 68],
        [370, 148],
        [90, 148],
      ],
      sides: [
        { position: 'top', label: '2x + 3', familyIndex: 0 },
        { position: 'right', label: 'x + 1', familyIndex: 1 },
        { position: 'bottom', label: '3x + 2', familyIndex: 0 },
        { position: 'left', label: 'x', familyIndex: 1 },
      ],
    },
    expectedPolynomial: '7x + 6',
    displayAnswer: '7x + 6',
    answerPlaceholder: 'Digite o perímetro reduzido',
    diagnosisContext: {
      operation: 'like-terms',
      polyA: '2x + 3 + x + 1 + 3x + 2 + x',
    },
    hints: [
      {
        question: 'Etapa 1: O perímetro é a soma dos quatro lados. Separe os termos em x das constantes.',
        notebookLines: [
          { tokens: [{ type: 'text', value: 'Perímetro = (2x + 3) + (x + 1) + (3x + 2) + x' }] },
          { tokens: [{ type: 'text', value: 'Família em x: 2x + 1x + 3x + 1x' }] },
        ],
        note: 'Lembre-se: cada lado "x" sozinho tem coeficiente 1.',
        check: {
          prompt: 'Somando apenas a família em x (2x + x + 3x + x), quanto obtemos?',
          type: 'select',
          options: ['7x', '6x', '7x⁴'],
          answer: '7x',
        },
      },
      {
        question: 'Etapa 2: Agora some as constantes (3 + 1 + 2) e mantenha a expressão aberta.',
        notebookLines: [
          { tokens: [{ type: 'text', value: 'Constantes: 3 + 1 + 2 = 6' }] },
        ],
        note: 'Como x representa uma medida variável, não podemos fundir 7x com 6.',
      },
    ],
    reviewLines: [
      { tokens: [{ type: 'text', value: 'P = (2x + x + 3x + x) + (3 + 1 + 2)' }] },
      { tokens: [{ type: 'text', value: 'P = 7x + 6', bold: true }] },
    ],
  },
  {
    id: 'lt-l3-1',
    module: 'like-terms',
    level: 'level-3',
    title: 'Desafio 1 — Expressão aberta em y',
    skillFocus: 'Redução autônoma preservando famílias distintas',
    promptTokens: [
      { type: 'text', value: 'Reduza os termos semelhantes: ' },
      { type: 'text', value: '7y + 4 − 3y + 2', bold: true },
    ],
    expectedPolynomial: '4y + 6',
    displayAnswer: '4y + 6',
    answerPlaceholder: 'Digite o polinômio reduzido',
    diagnosisContext: {
      operation: 'like-terms',
      polyA: '7y + 4 - 3y + 2',
    },
    hints: [],
    reviewLines: [
      { tokens: [{ type: 'text', value: '(7y − 3y) + (4 + 2)' }] },
      { tokens: [{ type: 'text', value: '= 4y + 6', bold: true }] },
    ],
  },
  {
    id: 'lt-l3-2',
    module: 'like-terms',
    level: 'level-3',
    title: 'Desafio 2 — Polinômio de 2º grau',
    skillFocus: 'Redução autônoma com três famílias literais',
    promptTokens: [
      { type: 'text', value: 'Simplifique: ' },
      { type: 'text', value: '5', bold: true },
      { type: 'sup', base: 'x', exp: '2' },
      { type: 'text', value: ' + 2x − 3', bold: true },
      { type: 'sup', base: 'x', exp: '2' },
      { type: 'text', value: ' − 6x + 1', bold: true },
    ],
    expectedPolynomial: '2x^2 - 4x + 1',
    displayAnswer: '2x² − 4x + 1',
    answerPlaceholder: 'Digite o polinômio reduzido',
    diagnosisContext: {
      operation: 'like-terms',
      polyA: '5x^2 + 2x - 3x^2 - 6x + 1',
    },
    hints: [],
    reviewLines: [
      {
        tokens: [
          { type: 'text', value: '(5' },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' − 3' },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ') + (2x − 6x) + 1' },
        ],
      },
      {
        tokens: [
          { type: 'text', value: '= 2', bold: true },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' − 4x + 1', bold: true },
        ],
      },
    ],
  },
  {
    id: 'lt-l3-3',
    module: 'like-terms',
    level: 'level-3',
    title: 'Desafio 3 — Termos opostos que se anulam',
    skillFocus: 'Reconhecer anulação de coeficientes opostos (−3a² + 3a² = 0)',
    promptTokens: [
      { type: 'text', value: 'Simplifique: ' },
      { type: 'text', value: '−3', bold: true },
      { type: 'sup', base: 'a', exp: '2' },
      { type: 'text', value: ' + 5a + 4 + 3', bold: true },
      { type: 'sup', base: 'a', exp: '2' },
      { type: 'text', value: ' − 2a − 9', bold: true },
    ],
    expectedPolynomial: '3a - 5',
    displayAnswer: '3a − 5',
    answerPlaceholder: 'Digite o polinômio reduzido',
    diagnosisContext: {
      operation: 'like-terms',
      polyA: '-3a^2 + 5a + 4 + 3a^2 - 2a - 9',
    },
    hints: [],
    reviewLines: [
      {
        tokens: [
          { type: 'text', value: '(−3' },
          { type: 'sup', base: 'a', exp: '2' },
          { type: 'text', value: ' + 3' },
          { type: 'sup', base: 'a', exp: '2' },
          { type: 'text', value: ') + (5a − 2a) + (4 − 9)' },
        ],
      },
      { tokens: [{ type: 'text', value: '= 0 + 3a − 5 = 3a − 5', bold: true }] },
    ],
  },
  {
    id: 'lt-l3-4',
    module: 'like-terms',
    level: 'level-3',
    title: 'Desafio 4 (Visual) — Cerca do terreno',
    skillFocus: 'Determinar perímetro autônomo com três famílias distintas (x², x e constantes)',
    promptTokens: [
      {
        type: 'text',
        value: 'Determine a expressão reduzida que representa o ',
      },
      { type: 'text', value: 'perímetro do terreno', bold: true },
      { type: 'text', value: ' ilustrado abaixo:' },
    ],
    diagram: {
      type: 'polygon-perimeter',
      caption: 'Terreno com medidas algébricas em metros',
      // Proporção fiel para x = 2: topo=9 (180px), direita=6 (120px), base=8 (160px), esquerda=4 (80px)
      vertices: [
        [131, 96],
        [306, 54],
        [308, 174],
        [148, 174],
      ],
      sides: [
        { position: 'top', label: '2x² + 1', familyIndex: 0 },
        { position: 'right', label: '3x', familyIndex: 1 },
        { position: 'bottom', label: 'x² + 4', familyIndex: 0 },
        { position: 'left', label: '2x', familyIndex: 1 },
      ],
    },
    expectedPolynomial: '3x^2 + 5x + 5',
    displayAnswer: '3x² + 5x + 5',
    answerPlaceholder: 'Digite o perímetro reduzido',
    diagnosisContext: {
      operation: 'like-terms',
      polyA: '2x^2 + 1 + 3x + x^2 + 4 + 2x',
    },
    hints: [],
    reviewLines: [
      {
        tokens: [
          { type: 'text', value: 'P = (2' },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' + ' },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ') + (3x + 2x) + (1 + 4)' },
        ],
      },
      {
        tokens: [
          { type: 'text', value: 'P = 3', bold: true },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' + 5x + 5', bold: true },
        ],
      },
    ],
  },

  // ============================================================
  // MÓDULO 2: ADIÇÃO E SUBTRAÇÃO DE POLINÔMIOS
  // ============================================================
  {
    id: 'as-l2-1',
    module: 'add-sub',
    level: 'level-2',
    title: 'Questão 1 — Adição entre parênteses',
    skillFocus: 'Eliminar parênteses precedidos de (+) e reduzir por família',
    promptTokens: [
      { type: 'text', value: 'Calcule: ' },
      { type: 'text', value: '(3', bold: true },
      { type: 'sup', base: 'x', exp: '2' },
      { type: 'text', value: ' + 2x − 5) + (2', bold: true },
      { type: 'sup', base: 'x', exp: '2' },
      { type: 'text', value: ' − 4x + 1)', bold: true },
    ],
    expectedPolynomial: '5x^2 - 2x - 4',
    displayAnswer: '5x² − 2x − 4',
    answerPlaceholder: 'Digite o polinômio resultante',
    diagnosisContext: {
      operation: 'add',
      polyA: '3x^2 + 2x - 5',
      polyB: '2x^2 - 4x + 1',
    },
    hints: [
      {
        question: 'Etapa 1: Retire os parênteses observando o sinal de adição (+).',
        notebookLines: [
          {
            tokens: [
              { type: 'text', value: '3' },
              { type: 'sup', base: 'x', exp: '2' },
              { type: 'text', value: ' + 2x − 5 + 2' },
              { type: 'sup', base: 'x', exp: '2' },
              { type: 'text', value: ' − 4x + 1' },
            ],
          },
        ],
        note: 'Quando há sinal de (+) antes dos parênteses, todos os termos de dentro mantêm seus sinais originais.',
        check: {
          prompt: 'Agrupando os termos em x, quanto dá (+2x − 4x)?',
          type: 'select',
          options: ['−2x', '+6x', '−2x²'],
          answer: '−2x',
        },
      },
      {
        question: 'Etapa 2: Agrupe x² com x² e constante com constante no caderno.',
        notebookLines: [
          {
            tokens: [
              { type: 'text', value: 'Família ' },
              { type: 'sup', base: 'x', exp: '2' },
              { type: 'text', value: ': 3' },
              { type: 'sup', base: 'x', exp: '2' },
              { type: 'text', value: ' + 2' },
              { type: 'sup', base: 'x', exp: '2' },
            ],
          },
          { tokens: [{ type: 'text', value: 'Constantes: −5 + 1' }] },
        ],
        note: 'Lembre-se de conservar o expoente 2 na primeira família.',
      },
    ],
    reviewLines: [
      {
        tokens: [
          { type: 'text', value: '3' },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' + 2x − 5 + 2' },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' − 4x + 1' },
        ],
      },
      {
        tokens: [
          { type: 'text', value: '= (3 + 2)' },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' + (2 − 4)x + (−5 + 1)' },
        ],
      },
      {
        tokens: [
          { type: 'text', value: '= 5', bold: true },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' − 2x − 4', bold: true },
        ],
      },
    ],
  },
  {
    id: 'as-l2-2',
    module: 'add-sub',
    level: 'level-2',
    title: 'Questão 2 — Subtração e troca de sinais',
    skillFocus: 'Aplicar o sinal negativo (−) a todos os termos do segundo polinômio',
    promptTokens: [
      { type: 'text', value: 'Calcule: ' },
      { type: 'text', value: '(5', bold: true },
      { type: 'sup', base: 'x', exp: '2' },
      { type: 'text', value: ' + 4x − 2) − (2', bold: true },
      { type: 'sup', base: 'x', exp: '2' },
      { type: 'text', value: ' − 3x + 4)', bold: true },
    ],
    expectedPolynomial: '3x^2 + 7x - 6',
    displayAnswer: '3x² + 7x − 6',
    answerPlaceholder: 'Digite o polinômio resultante',
    diagnosisContext: {
      operation: 'sub',
      polyA: '5x^2 + 4x - 2',
      polyB: '2x^2 - 3x + 4',
    },
    hints: [
      {
        question: 'Etapa 1: O sinal (−) antes do 2º parêntese inverte TODOS os sinais internos.',
        notebookLines: [
          {
            tokens: [
              { type: 'text', value: '5' },
              { type: 'sup', base: 'x', exp: '2' },
              { type: 'text', value: ' + 4x − 2  ' },
              { type: 'text', value: '− 2', bold: true },
              { type: 'sup', base: 'x', exp: '2' },
              { type: 'text', value: ' + 3x − 4', bold: true },
            ],
          },
        ],
        note: 'Observe cada termo do 2º parêntese: +2x² virou −2x², −3x virou +3x e +4 virou −4.',
        check: {
          prompt: 'Ao eliminar os parênteses, como fica o termo −(−3x)?',
          type: 'select',
          options: ['+3x', '−3x', '−6x'],
          answer: '+3x',
        },
      },
      {
        question: 'Etapa 2: Agora agrupe as três famílias no caderno.',
        notebookLines: [
          {
            tokens: [
              { type: 'text', value: '(5' },
              { type: 'sup', base: 'x', exp: '2' },
              { type: 'text', value: ' − 2' },
              { type: 'sup', base: 'x', exp: '2' },
              { type: 'text', value: ') + (4x + 3x) + (−2 − 4)' },
            ],
          },
        ],
        note: 'Calcule os três coeficientes e escreva a expressão final.',
      },
    ],
    reviewLines: [
      {
        tokens: [
          { type: 'text', value: '5' },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' + 4x − 2 − 2' },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' + 3x − 4' },
        ],
      },
      {
        tokens: [
          { type: 'text', value: '= 3', bold: true },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' + 7x − 6', bold: true },
        ],
      },
    ],
  },
  {
    id: 'as-l2-3',
    module: 'add-sub',
    level: 'level-2',
    title: 'Questão 3 — Subtração com primeiro termo negativo',
    skillFocus: 'Dominar o jogo de sinais com coeficientes −1 e negativos',
    promptTokens: [
      { type: 'text', value: 'Calcule: ' },
      { type: 'text', value: '(4', bold: true },
      { type: 'sup', base: 'a', exp: '2' },
      { type: 'text', value: ' − a + 6) − (−', bold: true },
      { type: 'sup', base: 'a', exp: '2' },
      { type: 'text', value: ' + 5a − 2)', bold: true },
    ],
    expectedPolynomial: '5a^2 - 6a + 8',
    displayAnswer: '5a² − 6a + 8',
    answerPlaceholder: 'Digite o polinômio resultante',
    diagnosisContext: {
      operation: 'sub',
      polyA: '4a^2 - a + 6',
      polyB: '-a^2 + 5a - 2',
    },
    hints: [
      {
        question: 'Etapa 1: Inverta os três sinais do segundo parêntese.',
        notebookLines: [
          {
            tokens: [
              { type: 'text', value: '4' },
              { type: 'sup', base: 'a', exp: '2' },
              { type: 'text', value: ' − a + 6 ' },
              { type: 'text', value: '+ ', bold: true },
              { type: 'sup', base: 'a', exp: '2' },
              { type: 'text', value: ' − 5a + 2', bold: true },
            ],
          },
        ],
        check: {
          prompt: 'Qual será o novo coeficiente de a² ao juntar 4a² + 1a²?',
          type: 'number',
          answer: 5,
          placeholder: 'Digite o número',
        },
      },
      {
        question: 'Etapa 2: Finalize os termos em a e as constantes.',
        notebookLines: [
          { tokens: [{ type: 'text', value: 'Em a: −1a − 5a' }] },
          { tokens: [{ type: 'text', value: 'Constantes: +6 + 2' }] },
        ],
        note: 'Atenção: sinais iguais (−1 e −5) somam-se mantendo o sinal negativo.',
      },
    ],
    reviewLines: [
      {
        tokens: [
          { type: 'text', value: '4' },
          { type: 'sup', base: 'a', exp: '2' },
          { type: 'text', value: ' − a + 6 + ' },
          { type: 'sup', base: 'a', exp: '2' },
          { type: 'text', value: ' − 5a + 2' },
        ],
      },
      {
        tokens: [
          { type: 'text', value: '= 5', bold: true },
          { type: 'sup', base: 'a', exp: '2' },
          { type: 'text', value: ' − 6a + 8', bold: true },
        ],
      },
    ],
  },
  {
    id: 'as-l2-4',
    module: 'add-sub',
    level: 'level-2',
    title: 'Questão 4 (Visual) — Diferença entre dois cercados',
    skillFocus: 'Subtrair dois polinômios em contexto geométrico invertendo todos os sinais do segundo bloco',
    promptTokens: [
      {
        type: 'text',
        value: 'Os cercados A e B possuem os perímetros indicados abaixo. Qual expressão representa a diferença ',
      },
      { type: 'text', value: 'P(A) − P(B)', bold: true },
      { type: 'text', value: '?' },
    ],
    diagram: {
      type: 'two-plots-compare',
      caption: 'Comparação entre o Cercado A e o Cercado B',
      labelA: 'Perímetro A',
      exprA: '5x² + 4x + 6',
      labelB: 'Perímetro B',
      exprB: '2x² + 6x + 1',
      operation: '-',
    },
    expectedPolynomial: '3x^2 - 2x + 5',
    displayAnswer: '3x² − 2x + 5',
    answerPlaceholder: 'Digite o polinômio resultante',
    diagnosisContext: {
      operation: 'sub',
      polyA: '5x^2 + 4x + 6',
      polyB: '2x^2 + 6x + 1',
    },
    hints: [
      {
        question: 'Etapa 1: Escreva os dois blocos entre parênteses e aplique o sinal (−) a todo o Perímetro B.',
        notebookLines: [
          {
            tokens: [
              { type: 'text', value: '(5' },
              { type: 'sup', base: 'x', exp: '2' },
              { type: 'text', value: ' + 4x + 6) − (2' },
              { type: 'sup', base: 'x', exp: '2' },
              { type: 'text', value: ' + 6x + 1)' },
            ],
          },
          {
            tokens: [
              { type: 'text', value: '= 5' },
              { type: 'sup', base: 'x', exp: '2' },
              { type: 'text', value: ' + 4x + 6 ' },
              { type: 'text', value: '− 2', bold: true },
              { type: 'sup', base: 'x', exp: '2' },
              { type: 'text', value: ' − 6x − 1', bold: true },
            ],
          },
        ],
        check: {
          prompt: 'Na família em x, quanto resulta (+4x − 6x)?',
          type: 'select',
          options: ['−2x', '+10x', '+2x'],
          answer: '−2x',
        },
      },
      {
        question: 'Etapa 2: Reduza a família em x² e as constantes no caderno.',
        notebookLines: [
          {
            tokens: [
              { type: 'text', value: 'Em ' },
              { type: 'sup', base: 'x', exp: '2' },
              { type: 'text', value: ': 5 − 2 = 3   |   Constantes: 6 − 1 = 5' },
            ],
          },
        ],
      },
    ],
    reviewLines: [
      {
        tokens: [
          { type: 'text', value: '(5' },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' − 2' },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ') + (4x − 6x) + (6 − 1)' },
        ],
      },
      {
        tokens: [
          { type: 'text', value: '= 3', bold: true },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' − 2x + 5', bold: true },
        ],
      },
    ],
  },
  {
    id: 'as-l3-1',
    module: 'add-sub',
    level: 'level-3',
    title: 'Desafio 1 — Adição com coeficiente líder negativo',
    skillFocus: 'Resolver adição de polinômios com autonomia total',
    promptTokens: [
      { type: 'text', value: 'Calcule: ' },
      { type: 'text', value: '(6', bold: true },
      { type: 'sup', base: 'x', exp: '2' },
      { type: 'text', value: ' − 3x + 4) + (−2', bold: true },
      { type: 'sup', base: 'x', exp: '2' },
      { type: 'text', value: ' + 5x − 7)', bold: true },
    ],
    expectedPolynomial: '4x^2 + 2x - 3',
    displayAnswer: '4x² + 2x − 3',
    answerPlaceholder: 'Digite o resultado',
    diagnosisContext: {
      operation: 'add',
      polyA: '6x^2 - 3x + 4',
      polyB: '-2x^2 + 5x - 7',
    },
    hints: [],
    reviewLines: [
      {
        tokens: [
          { type: 'text', value: '(6 − 2)' },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' + (−3 + 5)x + (4 − 7)' },
        ],
      },
      {
        tokens: [
          { type: 'text', value: '= 4', bold: true },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' + 2x − 3', bold: true },
        ],
      },
    ],
  },
  {
    id: 'as-l3-2',
    module: 'add-sub',
    level: 'level-3',
    title: 'Desafio 2 — Subtração em y',
    skillFocus: 'Executar jogo de sinais e redução de forma independente',
    promptTokens: [
      { type: 'text', value: 'Calcule: ' },
      { type: 'text', value: '(7', bold: true },
      { type: 'sup', base: 'y', exp: '2' },
      { type: 'text', value: ' + 2y − 3) − (3', bold: true },
      { type: 'sup', base: 'y', exp: '2' },
      { type: 'text', value: ' + 6y − 5)', bold: true },
    ],
    expectedPolynomial: '4y^2 - 4y + 2',
    displayAnswer: '4y² − 4y + 2',
    answerPlaceholder: 'Digite o resultado',
    diagnosisContext: {
      operation: 'sub',
      polyA: '7y^2 + 2y - 3',
      polyB: '3y^2 + 6y - 5',
    },
    hints: [],
    reviewLines: [
      {
        tokens: [
          { type: 'text', value: '7' },
          { type: 'sup', base: 'y', exp: '2' },
          { type: 'text', value: ' + 2y − 3 − 3' },
          { type: 'sup', base: 'y', exp: '2' },
          { type: 'text', value: ' − 6y + 5' },
        ],
      },
      {
        tokens: [
          { type: 'text', value: '= 4', bold: true },
          { type: 'sup', base: 'y', exp: '2' },
          { type: 'text', value: ' − 4y + 2', bold: true },
        ],
      },
    ],
  },
  {
    id: 'as-l3-3',
    module: 'add-sub',
    level: 'level-3',
    title: 'Desafio 3 — Resultado todo negativo',
    skillFocus: 'Controlar sinais negativos em todas as famílias',
    promptTokens: [
      { type: 'text', value: 'Calcule: ' },
      { type: 'text', value: '(2', bold: true },
      { type: 'sup', base: 'x', exp: '2' },
      { type: 'text', value: ' − 5x + 1) − (5', bold: true },
      { type: 'sup', base: 'x', exp: '2' },
      { type: 'text', value: ' − 2x + 4)', bold: true },
    ],
    expectedPolynomial: '-3x^2 - 3x - 3',
    displayAnswer: '−3x² − 3x − 3',
    answerPlaceholder: 'Digite o resultado',
    diagnosisContext: {
      operation: 'sub',
      polyA: '2x^2 - 5x + 1',
      polyB: '5x^2 - 2x + 4',
    },
    hints: [],
    reviewLines: [
      {
        tokens: [
          { type: 'text', value: '2' },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' − 5x + 1 − 5' },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' + 2x − 4' },
        ],
      },
      {
        tokens: [
          { type: 'text', value: '= −3', bold: true },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' − 3x − 3', bold: true },
        ],
      },
    ],
  },
  {
    id: 'as-l3-4',
    module: 'add-sub',
    level: 'level-3',
    title: 'Desafio 4 (Visual) — Comparação de jardins',
    skillFocus: 'Subtração autônoma de polinômios modelando diferença de áreas/perímetros',
    promptTokens: [
      {
        type: 'text',
        value: 'Calcule a expressão reduzida para a diferença ',
      },
      { type: 'text', value: 'Jardim A − Jardim B', bold: true },
      { type: 'text', value: ':' },
    ],
    diagram: {
      type: 'two-plots-compare',
      caption: 'Medidas dos jardins A e B',
      labelA: 'Jardim A',
      exprA: '3x² + 5x + 2',
      labelB: 'Jardim B',
      exprB: 'x² + 3x + 7',
      operation: '-',
    },
    expectedPolynomial: '2x^2 + 2x - 5',
    displayAnswer: '2x² + 2x − 5',
    answerPlaceholder: 'Digite o polinômio resultante',
    diagnosisContext: {
      operation: 'sub',
      polyA: '3x^2 + 5x + 2',
      polyB: 'x^2 + 3x + 7',
    },
    hints: [],
    reviewLines: [
      {
        tokens: [
          { type: 'text', value: '3' },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' + 5x + 2 − ' },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' − 3x − 7' },
        ],
      },
      {
        tokens: [
          { type: 'text', value: '= 2', bold: true },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' + 2x − 5', bold: true },
        ],
      },
    ],
  },

  // ============================================================
  // MÓDULO 3: MULTIPLICAÇÃO DE POLINÔMIOS
  // ============================================================
  {
    id: 'mul-l2-1',
    module: 'multiply',
    level: 'level-2',
    title: 'Questão 1 — Monômio por binômio',
    skillFocus: 'Aplicar a distributiva multiplicando coeficientes e somando expoentes',
    promptTokens: [
      { type: 'text', value: 'Multiplique: ' },
      { type: 'text', value: '3x · (2x + 5)', bold: true },
    ],
    expectedPolynomial: '6x^2 + 15x',
    displayAnswer: '6x² + 15x',
    answerPlaceholder: 'Digite o produto',
    diagnosisContext: {
      operation: 'mul',
      polyA: '3x',
      polyB: '2x + 5',
    },
    hints: [
      {
        question: 'Etapa 1: Distribua o 3x para cada termo dentro dos parênteses.',
        notebookLines: [
          { tokens: [{ type: 'text', value: '(3x · 2x)  +  (3x · 5)' }] },
        ],
        note: 'Na multiplicação de potências de mesma base, somamos os expoentes: x¹ · x¹ = x².',
        check: {
          prompt: 'Quanto resulta o primeiro produto (3x · 2x)?',
          type: 'select',
          options: ['6x²', '6x', '5x²'],
          answer: '6x²',
        },
      },
      {
        question: 'Etapa 2: Calcule o segundo produto (3x · 5) e mantenha os dois termos.',
        notebookLines: [
          { tokens: [{ type: 'text', value: '3x · 5 = 15x' }] },
          {
            tokens: [
              { type: 'text', value: 'Agora escreva a soma das duas famílias (sem fundir ' },
              { type: 'sup', base: 'x', exp: '2' },
              { type: 'text', value: ' com x).' },
            ],
          },
        ],
      },
    ],
    reviewLines: [
      { tokens: [{ type: 'text', value: '3x · (2x + 5) = (3x · 2x) + (3x · 5)' }] },
      {
        tokens: [
          { type: 'text', value: '= 6', bold: true },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' + 15x', bold: true },
        ],
      },
    ],
  },
  {
    id: 'mul-l2-2',
    module: 'multiply',
    level: 'level-2',
    title: 'Questão 2 — Monômio negativo por trinômio',
    skillFocus: 'Combinar regra de sinais e soma de expoentes na distributiva',
    promptTokens: [
      { type: 'text', value: 'Multiplique: ' },
      { type: 'text', value: '−2a · (', bold: true },
      { type: 'sup', base: 'a', exp: '2' },
      { type: 'text', value: ' − 3a + 4)', bold: true },
    ],
    expectedPolynomial: '-2a^3 + 6a^2 - 8a',
    displayAnswer: '−2a³ + 6a² − 8a',
    answerPlaceholder: 'Digite o produto',
    diagnosisContext: {
      operation: 'mul',
      polyA: '-2a',
      polyB: 'a^2 - 3a + 4',
    },
    hints: [
      {
        question: 'Etapa 1: Multiplique −2a por cada um dos três termos.',
        notebookLines: [
          {
            tokens: [
              { type: 'text', value: '1º termo: (−2a) · (' },
              { type: 'sup', base: 'a', exp: '2' },
              { type: 'text', value: ') = −2' },
              { type: 'sup', base: 'a', exp: '3' },
            ],
          },
          { tokens: [{ type: 'text', value: '2º termo: (−2a) · (−3a)' }] },
          { tokens: [{ type: 'text', value: '3º termo: (−2a) · (+4)' }] },
        ],
        check: {
          prompt: 'Qual é o resultado do 2º produto: (−2a) · (−3a)?',
          type: 'select',
          options: ['+6a²', '−6a²', '+6a'],
          answer: '+6a²',
        },
      },
      {
        question: 'Etapa 2: Finalize o 3º produto e reúna os três termos no caderno.',
        notebookLines: [
          { tokens: [{ type: 'text', value: '(−2a) · (+4) = −8a' }] },
        ],
        note: 'Os expoentes ficaram 3, 2 e 1 — todos de famílias diferentes, então já está reduzido!',
      },
    ],
    reviewLines: [
      {
        tokens: [
          { type: 'text', value: '(−2a · ' },
          { type: 'sup', base: 'a', exp: '2' },
          { type: 'text', value: ') + (−2a · −3a) + (−2a · 4)' },
        ],
      },
      {
        tokens: [
          { type: 'text', value: '= −2', bold: true },
          { type: 'sup', base: 'a', exp: '3' },
          { type: 'text', value: ' + 6', bold: true },
          { type: 'sup', base: 'a', exp: '2' },
          { type: 'text', value: ' − 8a', bold: true },
        ],
      },
    ],
  },
  {
    id: 'mul-l2-3',
    module: 'multiply',
    level: 'level-2',
    title: 'Questão 3 — Produto de dois binômios',
    skillFocus: 'Distributiva completa seguida de redução dos termos semelhantes',
    promptTokens: [
      { type: 'text', value: 'Multiplique e reduza: ' },
      { type: 'text', value: '(x + 3) · (x + 2)', bold: true },
    ],
    expectedPolynomial: 'x^2 + 5x + 6',
    displayAnswer: 'x² + 5x + 6',
    answerPlaceholder: 'Digite o polinômio reduzido',
    diagnosisContext: {
      operation: 'mul',
      polyA: 'x + 3',
      polyB: 'x + 2',
    },
    hints: [
      {
        question: 'Etapa 1: Cada termo do 1º parêntese multiplica os dois termos do 2º.',
        notebookLines: [
          { tokens: [{ type: 'text', value: 'Com x:  x · x   e   x · 2' }] },
          { tokens: [{ type: 'text', value: 'Com 3:  3 · x   e   3 · 2' }] },
        ],
        check: {
          prompt: 'Antes de reduzir, quantos produtos parciais surgem nessa distributiva?',
          type: 'select',
          options: ['4 termos', '2 termos', '3 termos'],
          answer: '4 termos',
        },
      },
      {
        question: 'Etapa 2: Reduza apenas os termos semelhantes em x.',
        notebookLines: [
          {
            tokens: [
              { type: 'sup', base: 'x', exp: '2' },
              { type: 'text', value: ' + 2x + 3x + 6' },
            ],
          },
        ],
        note: 'Some 2x + 3x e conserve x² e +6.',
      },
    ],
    reviewLines: [
      {
        tokens: [
          { type: 'text', value: '(x + 3)(x + 2) = ' },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' + 2x + 3x + 6' },
        ],
      },
      {
        tokens: [
          { type: 'text', value: '= ', bold: true },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' + 5x + 6', bold: true },
        ],
      },
    ],
  },
  {
    id: 'mul-l2-4',
    module: 'multiply',
    level: 'level-2',
    title: 'Questão 4 (Visual) — Área do pátio retangular',
    skillFocus: 'Relacionar a propriedade distributiva ao modelo geométrico de área',
    promptTokens: [
      {
        type: 'text',
        value: 'O pátio retangular abaixo tem base ',
      },
      { type: 'text', value: '(x + 4)', bold: true },
      { type: 'text', value: ' e altura ' },
      { type: 'text', value: '(x + 3)', bold: true },
      { type: 'text', value: '. Escreva o polinômio reduzido da ' },
      { type: 'text', value: 'área total', bold: true },
      { type: 'text', value: ':' },
    ],
    diagram: {
      type: 'area-model',
      caption: 'Modelo de área do pátio retangular',
      widthParts: ['x', '4'],
      heightParts: ['x', '3'],
      cellExpressions: [
        ['x · x', 'x · 4'],
        ['3 · x', '3 · 4'],
      ],
      cellProducts: [
        ['x²', '4x'],
        ['3x', '12'],
      ],
    },
    expectedPolynomial: 'x^2 + 7x + 12',
    displayAnswer: 'x² + 7x + 12',
    answerPlaceholder: 'Digite o polinômio da área',
    diagnosisContext: {
      operation: 'mul',
      polyA: 'x + 4',
      polyB: 'x + 3',
    },
    hints: [
      {
        question: 'Etapa 1: Observe na figura acima como o pátio se divide em 4 retângulos menores.',
        notebookLines: [
          { tokens: [{ type: 'text', value: 'Área = (x · x) + (x · 4) + (3 · x) + (3 · 4)' }] },
        ],
        note: 'Cada região da figura corresponde a um dos quatro produtos da distributiva!',
        check: {
          prompt: 'Qual é a área da região do canto inferior direito (3 · 4)?',
          type: 'number',
          answer: 12,
          placeholder: 'Digite o número',
        },
      },
      {
        question: 'Etapa 2: Agora observe as duas regiões marcadas com ▲ na figura e reduza os semelhantes.',
        notebookLines: [
          {
            tokens: [
              { type: 'sup', base: 'x', exp: '2' },
              { type: 'text', value: ' + (4x + 3x) + 12' },
            ],
          },
        ],
        note: 'Some 4x + 3x e escreva o trinômio final da área.',
      },
    ],
    reviewLines: [
      {
        tokens: [
          { type: 'text', value: 'Área = (x + 4)(x + 3) = ' },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' + 4x + 3x + 12' },
        ],
      },
      {
        tokens: [
          { type: 'text', value: '= ', bold: true },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' + 7x + 12', bold: true },
        ],
      },
    ],
  },
  {
    id: 'mul-l3-1',
    module: 'multiply',
    level: 'level-3',
    title: 'Desafio 1 — Monômio por trinômio',
    skillFocus: 'Distributiva autônoma até o 3º grau',
    promptTokens: [
      { type: 'text', value: 'Multiplique: ' },
      { type: 'text', value: '4x · (', bold: true },
      { type: 'sup', base: 'x', exp: '2' },
      { type: 'text', value: ' − 2x + 3)', bold: true },
    ],
    expectedPolynomial: '4x^3 - 8x^2 + 12x',
    displayAnswer: '4x³ − 8x² + 12x',
    answerPlaceholder: 'Digite o produto',
    diagnosisContext: {
      operation: 'mul',
      polyA: '4x',
      polyB: 'x^2 - 2x + 3',
    },
    hints: [],
    reviewLines: [
      {
        tokens: [
          { type: 'text', value: '4x · ' },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' + 4x · (−2x) + 4x · 3' },
        ],
      },
      {
        tokens: [
          { type: 'text', value: '= 4', bold: true },
          { type: 'sup', base: 'x', exp: '3' },
          { type: 'text', value: ' − 8', bold: true },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' + 12x', bold: true },
        ],
      },
    ],
  },
  {
    id: 'mul-l3-2',
    module: 'multiply',
    level: 'level-3',
    title: 'Desafio 2 — Binômios com sinais alternados',
    skillFocus: 'Distributiva completa e redução autônoma com sinal negativo',
    promptTokens: [
      { type: 'text', value: 'Multiplique e reduza: ' },
      { type: 'text', value: '(x + 4) · (x − 2)', bold: true },
    ],
    expectedPolynomial: 'x^2 + 2x - 8',
    displayAnswer: 'x² + 2x − 8',
    answerPlaceholder: 'Digite o polinômio reduzido',
    diagnosisContext: {
      operation: 'mul',
      polyA: 'x + 4',
      polyB: 'x - 2',
    },
    hints: [],
    reviewLines: [
      {
        tokens: [
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' − 2x + 4x − 8' },
        ],
      },
      {
        tokens: [
          { type: 'text', value: '= ', bold: true },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' + 2x − 8', bold: true },
        ],
      },
    ],
  },
  {
    id: 'mul-l3-3',
    module: 'multiply',
    level: 'level-3',
    title: 'Desafio 3 — Coeficiente diferente de 1',
    skillFocus: 'Multiplicação autônoma de binômios na variável a',
    promptTokens: [
      { type: 'text', value: 'Multiplique e reduza: ' },
      { type: 'text', value: '(2a − 1) · (a + 5)', bold: true },
    ],
    expectedPolynomial: '2a^2 + 9a - 5',
    displayAnswer: '2a² + 9a − 5',
    answerPlaceholder: 'Digite o polinômio reduzido',
    diagnosisContext: {
      operation: 'mul',
      polyA: '2a - 1',
      polyB: 'a + 5',
    },
    hints: [],
    reviewLines: [
      {
        tokens: [
          { type: 'text', value: '2' },
          { type: 'sup', base: 'a', exp: '2' },
          { type: 'text', value: ' + 10a − a − 5' },
        ],
      },
      {
        tokens: [
          { type: 'text', value: '= 2', bold: true },
          { type: 'sup', base: 'a', exp: '2' },
          { type: 'text', value: ' + 9a − 5', bold: true },
        ],
      },
    ],
  },
  {
    id: 'mul-l3-4',
    module: 'multiply',
    level: 'level-3',
    title: 'Desafio 4 (Visual) — Área da sala ampliada',
    skillFocus: 'Calcular área total de retângulo composto com autonomia total',
    promptTokens: [
      {
        type: 'text',
        value: 'Uma sala retangular ampliada mede ',
      },
      { type: 'text', value: '(2x + 3)', bold: true },
      { type: 'text', value: ' por ' },
      { type: 'text', value: '(x + 5)', bold: true },
      { type: 'text', value: '. Encontre o polinômio reduzido da ' },
      { type: 'text', value: 'área total', bold: true },
      { type: 'text', value: ':' },
    ],
    diagram: {
      type: 'area-model',
      caption: 'Planta da sala retangular ampliada',
      widthParts: ['2x', '3'],
      heightParts: ['x', '5'],
      cellExpressions: [
        ['x · 2x', 'x · 3'],
        ['5 · 2x', '5 · 3'],
      ],
      cellProducts: [
        ['2x²', '3x'],
        ['10x', '15'],
      ],
    },
    expectedPolynomial: '2x^2 + 13x + 15',
    displayAnswer: '2x² + 13x + 15',
    answerPlaceholder: 'Digite o polinômio da área',
    diagnosisContext: {
      operation: 'mul',
      polyA: '2x + 3',
      polyB: 'x + 5',
    },
    hints: [],
    reviewLines: [
      {
        tokens: [
          { type: 'text', value: '(2x + 3)(x + 5) = 2' },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' + 10x + 3x + 15' },
        ],
      },
      {
        tokens: [
          { type: 'text', value: '= 2', bold: true },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' + 13x + 15', bold: true },
        ],
      },
    ],
  },

  // ============================================================
  // MÓDULO 4: DIVISÃO DE POLINÔMIOS
  // Progressão: Polinômio ÷ Monômio → Método da Chave (Polinômio ÷ Polinômio)
  // ============================================================
  {
    id: 'div-l2-1',
    module: 'division',
    level: 'level-2',
    title: 'Questão 1 (Fase 1) — Polinômio dividido por monômio',
    skillFocus: 'Dividir coeficientes e subtrair expoentes termo a termo por um monômio',
    promptTokens: [
      { type: 'text', value: 'Calcule o quociente: ' },
      { type: 'text', value: '(6', bold: true },
      { type: 'sup', base: 'x', exp: '2' },
      { type: 'text', value: ' + 9x) ÷ (3x)', bold: true },
    ],
    expectedPolynomial: '2x + 3',
    displayAnswer: '2x + 3',
    answerPlaceholder: 'Digite o quociente',
    diagnosisContext: {
      operation: 'div',
      polyA: '6x^2 + 9x',
      polyB: '3x',
    },
    hints: [
      {
        question: 'Etapa 1: Divida cada termo do dividendo pelo monômio 3x.',
        notebookLines: [
          {
            tokens: [
              { type: 'frac', num: '6x²', den: '3x' },
              { type: 'text', value: '  +  ' },
              { type: 'frac', num: '9x', den: '3x' },
            ],
          },
        ],
        note: 'Na divisão de potências de mesma base, subtraímos os expoentes: x² ÷ x¹ = x¹.',
        check: {
          prompt: 'Quanto resulta a primeira fração (6x² ÷ 3x)?',
          type: 'select',
          options: ['2x', '2x²', '3x'],
          answer: '2x',
        },
      },
      {
        question: 'Etapa 2: Divida o segundo termo (9x ÷ 3x) no caderno.',
        notebookLines: [
          {
            tokens: [
              { type: 'text', value: '9 ÷ 3 = 3   e   x ÷ x = 1' },
            ],
          },
        ],
        note: 'Junte os dois resultados na forma de um binômio.',
      },
    ],
    reviewLines: [
      {
        tokens: [
          { type: 'frac', num: '6x²', den: '3x' },
          { type: 'text', value: ' + ' },
          { type: 'frac', num: '9x', den: '3x' },
          { type: 'text', value: ' = 2x + 3', bold: true },
        ],
      },
    ],
  },
  {
    id: 'div-l2-2',
    module: 'division',
    level: 'level-2',
    title: 'Questão 2 (Visual · Fase 1) — Comprimento do corredor',
    skillFocus: 'Usar divisão de polinômio por monômio para achar lado desconhecido de retângulo',
    promptTokens: [
      {
        type: 'text',
        value: 'O corredor retangular abaixo tem área total ',
      },
      { type: 'text', value: '8', bold: true },
      { type: 'sup', base: 'x', exp: '2' },
      { type: 'text', value: ' + 12x', bold: true },
      { type: 'text', value: ' e largura igual a ' },
      { type: 'text', value: '4x', bold: true },
      { type: 'text', value: '. Qual polinômio representa o ' },
      { type: 'text', value: 'comprimento desconhecido', bold: true },
      { type: 'text', value: '?' },
    ],
    diagram: {
      type: 'missing-side-area',
      caption: 'Corredor retangular com largura dada por um monômio',
      totalArea: '8x² + 12x',
      knownSide: '4x',
      firstStepHint: '2x + ?',
      splitRatio: 0.67,
    },
    expectedPolynomial: '2x + 3',
    displayAnswer: '2x + 3',
    answerPlaceholder: 'Digite o comprimento',
    diagnosisContext: {
      operation: 'div',
      polyA: '8x^2 + 12x',
      polyB: '4x',
    },
    hints: [
      {
        question: 'Etapa 1: Como Área = Largura · Comprimento, divida cada termo de (8x² + 12x) pelo monômio 4x.',
        notebookLines: [
          {
            tokens: [
              { type: 'frac', num: '8x²', den: '4x' },
              { type: 'text', value: '  +  ' },
              { type: 'frac', num: '12x', den: '4x' },
            ],
          },
        ],
        check: {
          prompt: 'Quanto resulta a primeira divisão (8x² ÷ 4x)?',
          type: 'select',
          options: ['2x', '4x', '2x²'],
          answer: '2x',
        },
      },
      {
        question: 'Etapa 2: Calcule (12x ÷ 4x) e escreva o comprimento completo.',
        notebookLines: [
          { tokens: [{ type: 'text', value: '12 ÷ 4 = 3   e   x ÷ x = 1' }] },
        ],
      },
    ],
    reviewLines: [
      {
        tokens: [
          { type: 'text', value: 'Comprimento = ' },
          { type: 'frac', num: '8x²', den: '4x' },
          { type: 'text', value: ' + ' },
          { type: 'frac', num: '12x', den: '4x' },
          { type: 'text', value: ' = 2x + 3', bold: true },
        ],
      },
    ],
  },
  {
    id: 'div-l2-3',
    module: 'division',
    level: 'level-2',
    title: 'Questão 3 (Fase 2 · Chave) — Polinômio por binômio',
    skillFocus: 'Avançar para o método da chave executando as duas iterações do algoritmo',
    promptTokens: [
      { type: 'text', value: 'Agora no método da chave, encontre Q(x): ' },
      { type: 'text', value: '(', bold: true },
      { type: 'sup', base: 'x', exp: '2' },
      { type: 'text', value: ' + 5x + 6) ÷ (x + 2)', bold: true },
    ],
    expectedPolynomial: 'x + 3',
    displayAnswer: 'x + 3',
    answerPlaceholder: 'Digite o quociente Q(x)',
    diagnosisContext: {
      operation: 'div',
      polyA: 'x^2 + 5x + 6',
      polyB: 'x + 2',
    },
    hints: [
      {
        question: 'Etapa 1: Divida o termo de maior grau (x² ÷ x = x) e subtraia x·(x + 2).',
        notebookLines: [
          {
            tokens: [
              { type: 'text', value: '1º termo do quociente: ' },
              { type: 'sup', base: 'x', exp: '2' },
              { type: 'text', value: ' ÷ x = ' },
              { type: 'text', value: 'x', bold: true },
            ],
          },
          {
            tokens: [
              { type: 'text', value: 'Multiplica e inverte o sinal: −(' },
              { type: 'sup', base: 'x', exp: '2' },
              { type: 'text', value: ' + 2x)' },
            ],
          },
        ],
        check: {
          prompt: 'Qual resto parcial sobra após fazer (x² + 5x + 6) − (x² + 2x)?',
          type: 'select',
          options: ['3x + 6', '7x + 6', '3x + 4'],
          answer: '3x + 6',
        },
      },
      {
        question: 'Etapa 2: Divida o termo líder do resto (3x) por x para completar Q(x).',
        notebookLines: [
          { tokens: [{ type: 'text', value: '3x ÷ x = +3' }] },
          { tokens: [{ type: 'text', value: 'Verificação: 3 · (x + 2) = 3x + 6 (resto 0!)' }] },
        ],
        note: 'Reúna os dois termos encontrados no quociente Q(x).',
      },
    ],
    reviewLines: [
      {
        tokens: [
          { type: 'text', value: '1º passo: ' },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' ÷ x = x  →  resto parcial: 3x + 6' },
        ],
      },
      { tokens: [{ type: 'text', value: '2º passo: 3x ÷ x = +3  →  resto final: 0' }] },
      { tokens: [{ type: 'text', value: 'Q(x) = x + 3', bold: true }] },
    ],
  },
  {
    id: 'div-l2-4',
    module: 'division',
    level: 'level-2',
    title: 'Questão 4 (Visual · Fase 2 · Chave) — Comprimento do canteiro',
    skillFocus: 'Aplicar o método da chave para descobrir a medida desconhecida de um retângulo',
    promptTokens: [
      {
        type: 'text',
        value: 'O canteiro retangular abaixo tem área total ',
      },
      { type: 'sup', base: 'x', exp: '2' },
      { type: 'text', value: ' + 7x + 10', bold: true },
      { type: 'text', value: ' e largura ' },
      { type: 'text', value: '(x + 2)', bold: true },
      { type: 'text', value: '. Qual polinômio representa o ' },
      { type: 'text', value: 'comprimento desconhecido', bold: true },
      { type: 'text', value: '?' },
    ],
    diagram: {
      type: 'missing-side-area',
      caption: 'Canteiro retangular com área e largura binômia conhecidas',
      totalArea: 'x² + 7x + 10',
      knownSide: 'x + 2',
      firstStepHint: 'x + ?',
      splitRatio: 0.44,
    },
    expectedPolynomial: 'x + 5',
    displayAnswer: 'x + 5',
    answerPlaceholder: 'Digite o comprimento',
    diagnosisContext: {
      operation: 'div',
      polyA: 'x^2 + 7x + 10',
      polyB: 'x + 2',
    },
    hints: [
      {
        question: 'Etapa 1: Como Área = Largura · Comprimento, dividimos (x² + 7x + 10) por (x + 2).',
        notebookLines: [
          {
            tokens: [
              { type: 'text', value: '1º termo do quociente: ' },
              { type: 'sup', base: 'x', exp: '2' },
              { type: 'text', value: ' ÷ x = ' },
              { type: 'text', value: 'x', bold: true },
            ],
          },
          {
            tokens: [
              { type: 'text', value: 'Subtraindo x · (x + 2) = ' },
              { type: 'sup', base: 'x', exp: '2' },
              { type: 'text', value: ' + 2x do dividendo:' },
            ],
          },
        ],
        check: {
          prompt: 'Qual resto parcial sobra após fazer (x² + 7x + 10) − (x² + 2x)?',
          type: 'select',
          options: ['5x + 10', '9x + 10', '5x + 8'],
          answer: '5x + 10',
        },
      },
      {
        question: 'Etapa 2: Divida o termo líder do resto (5x) por x para achar a segunda parte do comprimento.',
        notebookLines: [
          { tokens: [{ type: 'text', value: '5x ÷ x = +5  →  5 · (x + 2) = 5x + 10 (resto 0!)' }] },
        ],
      },
    ],
    reviewLines: [
      {
        tokens: [
          { type: 'text', value: 'Comprimento = (' },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' + 7x + 10) ÷ (x + 2)' },
        ],
      },
      { tokens: [{ type: 'text', value: '= x + 5', bold: true }] },
    ],
  },
  {
    id: 'div-l3-1',
    module: 'division',
    level: 'level-3',
    title: 'Desafio 1 (Fase 1) — Trinômio dividido por monômio',
    skillFocus: 'Divisão autônoma de polinômio por monômio em a',
    promptTokens: [
      { type: 'text', value: 'Calcule o quociente: ' },
      { type: 'text', value: '(8', bold: true },
      { type: 'sup', base: 'a', exp: '3' },
      { type: 'text', value: ' − 4', bold: true },
      { type: 'sup', base: 'a', exp: '2' },
      { type: 'text', value: ' + 12a) ÷ (4a)', bold: true },
    ],
    expectedPolynomial: '2a^2 - a + 3',
    displayAnswer: '2a² − a + 3',
    answerPlaceholder: 'Digite o quociente',
    diagnosisContext: {
      operation: 'div',
      polyA: '8a^3 - 4a^2 + 12a',
      polyB: '4a',
    },
    hints: [],
    reviewLines: [
      {
        tokens: [
          { type: 'frac', num: '8a³', den: '4a' },
          { type: 'text', value: ' − ' },
          { type: 'frac', num: '4a²', den: '4a' },
          { type: 'text', value: ' + ' },
          { type: 'frac', num: '12a', den: '4a' },
        ],
      },
      {
        tokens: [
          { type: 'text', value: '= 2', bold: true },
          { type: 'sup', base: 'a', exp: '2' },
          { type: 'text', value: ' − a + 3', bold: true },
        ],
      },
    ],
  },
  {
    id: 'div-l3-2',
    module: 'division',
    level: 'level-3',
    title: 'Desafio 2 (Visual · Fase 1) — Comprimento do piso',
    skillFocus: 'Modelar divisão de polinômio por monômio em situação de área com autonomia',
    promptTokens: [
      {
        type: 'text',
        value: 'Um piso retangular possui área ',
      },
      { type: 'text', value: '9', bold: true },
      { type: 'sup', base: 'x', exp: '2' },
      { type: 'text', value: ' + 15x', bold: true },
      { type: 'text', value: ' e largura ' },
      { type: 'text', value: '3x', bold: true },
      { type: 'text', value: '. Determine o polinômio do ' },
      { type: 'text', value: 'comprimento', bold: true },
      { type: 'text', value: ':' },
    ],
    diagram: {
      type: 'missing-side-area',
      caption: 'Piso retangular com área e largura monômia conhecidas',
      totalArea: '9x² + 15x',
      knownSide: '3x',
      firstStepHint: '3x + ?',
    },
    expectedPolynomial: '3x + 5',
    displayAnswer: '3x + 5',
    answerPlaceholder: 'Digite o comprimento',
    diagnosisContext: {
      operation: 'div',
      polyA: '9x^2 + 15x',
      polyB: '3x',
    },
    hints: [],
    reviewLines: [
      {
        tokens: [
          { type: 'frac', num: '9x²', den: '3x' },
          { type: 'text', value: ' + ' },
          { type: 'frac', num: '15x', den: '3x' },
          { type: 'text', value: ' = 3x + 5', bold: true },
        ],
      },
    ],
  },
  {
    id: 'div-l3-3',
    module: 'division',
    level: 'level-3',
    title: 'Desafio 3 (Fase 2 · Chave) — Divisor com sinal negativo',
    skillFocus: 'Aplicar o método da chave com sinal negativo no divisor sem apoios',
    promptTokens: [
      { type: 'text', value: 'Encontre o quociente Q(x): ' },
      { type: 'text', value: '(', bold: true },
      { type: 'sup', base: 'x', exp: '2' },
      { type: 'text', value: ' + 2x − 8) ÷ (x − 2)', bold: true },
    ],
    expectedPolynomial: 'x + 4',
    displayAnswer: 'x + 4',
    answerPlaceholder: 'Digite o quociente Q(x)',
    diagnosisContext: {
      operation: 'div',
      polyA: 'x^2 + 2x - 8',
      polyB: 'x - 2',
    },
    hints: [],
    reviewLines: [
      {
        tokens: [
          { type: 'text', value: '1º passo: x · (x − 2) = ' },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' − 2x  →  resto parcial: 4x − 8' },
        ],
      },
      { tokens: [{ type: 'text', value: '2º passo: 4x ÷ x = +4  →  resto: 0' }] },
      { tokens: [{ type: 'text', value: 'Q(x) = x + 4', bold: true }] },
    ],
  },
  {
    id: 'div-l3-4',
    module: 'division',
    level: 'level-3',
    title: 'Desafio 4 (Visual · Fase 2 · Chave) — Largura da quadra',
    skillFocus: 'Resolver problema geométrico de área pelo método da chave sem apoios',
    promptTokens: [
      {
        type: 'text',
        value: 'A quadra retangular abaixo tem área ',
      },
      { type: 'text', value: '2', bold: true },
      { type: 'sup', base: 'x', exp: '2' },
      { type: 'text', value: ' + 9x + 4', bold: true },
      { type: 'text', value: ' e um dos lados mede ' },
      { type: 'text', value: '(x + 4)', bold: true },
      { type: 'text', value: '. Encontre o polinômio da ' },
      { type: 'text', value: 'outra dimensão', bold: true },
      { type: 'text', value: ':' },
    ],
    diagram: {
      type: 'missing-side-area',
      caption: 'Quadra retangular com área e um lado conhecidos',
      totalArea: '2x² + 9x + 4',
      knownSide: 'x + 4',
      firstStepHint: '2x + ?',
    },
    expectedPolynomial: '2x + 1',
    displayAnswer: '2x + 1',
    answerPlaceholder: 'Digite o polinômio da dimensão',
    diagnosisContext: {
      operation: 'div',
      polyA: '2x^2 + 9x + 4',
      polyB: 'x + 4',
    },
    hints: [],
    reviewLines: [
      {
        tokens: [
          { type: 'text', value: '1º passo: 2' },
          { type: 'sup', base: 'x', exp: '2' },
          { type: 'text', value: ' ÷ x = 2x  →  resto parcial: x + 4' },
        ],
      },
      { tokens: [{ type: 'text', value: '2º passo: x ÷ x = +1  →  resto: 0' }] },
      { tokens: [{ type: 'text', value: 'Dimensão = 2x + 1', bold: true }] },
    ],
  },
];

export function getExercisesForModuleAndLevel(
  module: PolyModuleId,
  level: 'level-2' | 'level-3'
): PolyExercise[] {
  return POLYNOMIAL_EXERCISES.filter((ex) => ex.module === module && ex.level === level);
}
