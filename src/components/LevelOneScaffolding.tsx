import { useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import type {
  AffectiveRating,
  LikeTermsSolution,
  PolyAddSubSolution,
  PolyDivisionSolution,
  PolyModuleId,
  PolyMultiplySolution,
  PolyOperator,
  ScaffoldStep,
  SessionRecord,
} from '../types';
import {
  formatNum,
  formatPolyTermsPlain,
  generateLikeTermsExample,
  generatePolynomialAddSubExample,
  generatePolynomialDivisionExample,
  generatePolynomialMultiplyExample,
  solveLikeTerms,
  solvePolynomialAddSub,
  solvePolynomialDivision,
  solvePolynomialMultiply,
} from '../utils/polyEngine';
import {
  FamilyGroupGrid,
  LongDivisionBracket,
  PolyExpression,
} from './MathDisplay';
import { MathKeypad } from './MathKeypad';
import { FeedbackBar } from './FeedbackBar';
import { ReflectionPromptBox } from './ReflectionPromptBox';
import { LEVEL_ONE_REFLECTION_PROMPTS } from '../data/reflectionPrompts';

interface LevelOneScaffoldingProps {
  module: PolyModuleId;
  moduleLabel: string;
  participantCode: string;
  collectionMode?: boolean;
  onRecordCompleted: (
    payload: Omit<SessionRecord, 'id' | 'timestamp' | 'affectiveRating' | 'studentNote'>
  ) => string;
  onUpdateAffective: (
    id: string,
    rating: Exclude<AffectiveRating, null>,
    note?: string
  ) => void;
  onUpdateReflection?: (id: string, question: string, explanation: string) => void;
  onLevelOneCompleted?: () => void;
  onAdvanceToLevel2: () => void;
}

interface ActiveRun {
  promptLabel: string;
  inputSummary: string;
  resultSummary: string;
  steps: ScaffoldStep[];
  finalNode: () => React.ReactNode;
  openExpressionNote?: string;
}

function buildLikeTermsRun(sol: LikeTermsSolution): ActiveRun {
  const familyCount = sol.families.length;
  const distinctExps = Array.from(new Set(sol.rawTerms.map((t) => t.exp)));
  const hasMultipleFamilies = familyCount > 1;
  const firstFamily = sol.families[0];

  const steps: ScaffoldStep[] = [
    {
      title: '1. Reconhecer famílias de termos semelhantes',
      question:
        'Antes de fazer qualquer conta, qual critério define se dois termos podem ser agrupados na mesma família?',
      options: [
        'Terem o mesmo sinal (+ ou −), não importa a letra',
        'Terem exatamente a mesma parte literal (mesma letra e mesmo expoente)',
        'Qualquer termo da expressão pode ser somado para virar um número só',
      ],
      correctIndex: 1,
      hint: 'Pense em x² e x: embora tenham a mesma letra, o expoente é diferente — eles representam grandezas distintas e não podem ser fundidos.',
      explanation: `Perfeito! Identificamos ${familyCount} ${
        familyCount === 1 ? 'família distinta' : 'famílias distintas'
      } na expressão, separadas abaixo por símbolo e cor.`,
      renderMath: () => <FamilyGroupGrid families={sol.families} showSum={false} />,
    },
    {
      title: '2. Operar apenas os coeficientes de cada família',
      question:
        'Ao somar ou subtrair termos da mesma família (como termos em x² ou em x), o que acontece com o expoente da letra?',
      options: [
        'O expoente é mantido igual; operamos apenas os números da frente (coeficientes)',
        'Somamos os expoentes das letras',
        'A letra desaparece depois da soma',
      ],
      correctIndex: 0,
      hint: 'Na adição e subtração, somar 2x² com 3x² dá 5x² (e não 5x⁴). Somar expoentes só acontece na multiplicação!',
      explanation: `Correto! Operando apenas os coeficientes dentro de cada grupo (por exemplo, em "${firstFamily.label}"), preservamos intacta a parte literal.`,
      renderMath: () => <FamilyGroupGrid families={sol.families} showSum={true} />,
    },
  ];

  if (hasMultipleFamilies) {
    steps.push({
      title: '3. Aceitar a expressão algébrica aberta',
      question:
        distinctExps.length > 1
          ? 'Depois de reduzir cada família, sobraram famílias com expoentes/letras diferentes. O que devemos fazer agora?'
          : 'Depois de reduzir cada família, ainda há termos de famílias diferentes. Como encerramos a expressão?',
      options: [
        'Somar todos os coeficientes restantes para obter um único número final',
        'Manter a expressão aberta com os termos de famílias diferentes separados',
        'Apagar a letra e deixar só os números',
      ],
      correctIndex: 1,
      hint: 'Na álgebra, diferente de uma conta aritmética simples, uma soma de famílias diferentes já é um resultado matemático completo — não force o fechamento!',
      explanation:
        'Excelente pensamento algébrico! Deixar a expressão aberta com famílias distintas separadas é justamente a forma reduzida correta.',
      renderMath: () => (
        <div className="font-mono text-lg sm:text-xl font-semibold text-[#1B4F72]">
          <PolyExpression terms={sol.resultTerms} />
        </div>
      ),
    });
  }

  return {
    promptLabel: sol.originalText,
    inputSummary: sol.originalText,
    resultSummary: sol.formattedResult,
    steps,
    finalNode: () => (
      <div className="font-mono text-xl sm:text-2xl font-bold text-[#1B4F72]">
        <PolyExpression terms={sol.resultTerms} />
      </div>
    ),
    openExpressionNote:
      sol.resultTerms.length > 1
        ? 'Observe que o resultado permanece uma expressão algébrica aberta: termos de famílias diferentes não se fundem.'
        : undefined,
  };
}

function buildAddSubRun(sol: PolyAddSubSolution): ActiveRun {
  const isSub = sol.operator === '-';
  const steps: ScaffoldStep[] = [
    {
      title: '1. Montagem com parênteses',
      question:
        'Por que escrevemos o segundo polinômio entre parênteses antes de resolver a operação?',
      options: [
        'Apenas por estética do caderno',
        'Para indicar que o sinal da operação vale para TODOS os termos do segundo polinômio',
        'Para multiplicar todos os números por 2',
      ],
      correctIndex: 1,
      hint: 'Sem os parênteses, o sinal da operação ficaria preso apenas ao primeiro termo do segundo polinômio.',
      explanation:
        'Exato! Os parênteses protegem o bloco inteiro do polinômio B até aplicarmos o sinal da operação.',
      renderMath: () => (
        <p className="font-mono text-base sm:text-lg text-slate-900">
          ({sol.polyAText}) <span className="font-bold text-[#1B4F72]">{sol.operator === '-' ? '−' : '+'}</span> ({sol.polyBText})
        </p>
      ),
    },
    {
      title: '2. Eliminação dos parênteses (jogo de sinais)',
      question: isSub
        ? 'Como há um sinal de menos (−) antes do segundo parêntese, o que acontece ao retirá-lo?'
        : 'Como há um sinal de mais (+) antes do segundo parêntese, o que acontece ao retirá-lo?',
      options: isSub
        ? [
            'Invertemos o sinal apenas do primeiro termo do segundo parêntese',
            'Todos os termos do segundo parêntese mantêm o mesmo sinal',
            'Invertemos o sinal de TODOS os termos de dentro do segundo parêntese',
          ]
        : [
            'Todos os termos do segundo parêntese mantêm seus sinais originais',
            'Invertemos os sinais de todos os termos do segundo parêntese',
            'Trocamos os sinais dos expoentes',
          ],
      correctIndex: isSub ? 2 : 0,
      hint: isSub
        ? 'O sinal negativo fora dos parênteses funciona como multiplicar todo o segundo polinômio por −1: quem era + vira −, e quem era − vira +.'
        : 'Na adição (+), os sinais de dentro do segundo parêntese permanecem exatamente como estão.',
      explanation: isSub
        ? 'Muito bem! Todos os termos do segundo polinômio tiveram seus sinais invertidos ao sair dos parênteses.'
        : 'Correto! Na adição, eliminamos os parênteses conservando os sinais originais.',
      renderMath: () => (
        <div className="font-mono text-base sm:text-lg text-slate-900">
          <PolyExpression terms={sol.signsTerms} />
        </div>
      ),
    },
    {
      title: '3. Agrupamento por famílias semelhantes',
      question:
        'Agora que eliminamos os parênteses, qual é o próximo passo organizado no caderno?',
      options: [
        'Reunir os termos que têm exatamente a mesma letra e o mesmo expoente',
        'Somar os expoentes dos termos parecidos',
        'Juntar todos os coeficientes em um só número',
      ],
      correctIndex: 0,
      hint: 'Separar por famílias (mesma parte literal) evita erros de sinal e impede misturar graus diferentes.',
      explanation:
        'Ótima organização! Abaixo cada família está reunida com seu marcador visual próprio.',
      renderMath: () => <FamilyGroupGrid families={sol.families} showSum={false} />,
    },
    {
      title: '4. Redução final das famílias',
      question:
        'Para obter o polinômio final a partir das famílias agrupadas, o que calculamos?',
      options: [
        'Multiplicamos os coeficientes de cada família',
        'Somamos ou subtraímos os coeficientes de cada família e mantemos a parte literal',
        'Alteramos o expoente conforme a quantidade de termos',
      ],
      correctIndex: 1,
      hint: 'Operamos somente os coeficientes dentro de cada grupo, repetindo letra e expoente.',
      explanation:
        'Perfeito! Reduzindo cada família separadamente, chegamos à expressão final equivalente.',
      renderMath: () => <FamilyGroupGrid families={sol.families} showSum={true} />,
    },
  ];

  return {
    promptLabel: `(${sol.polyAText}) ${sol.operator === '-' ? '−' : '+'} (${sol.polyBText})`,
    inputSummary: `(${sol.polyAText}) ${sol.operator} (${sol.polyBText})`,
    resultSummary: sol.formattedResult,
    steps,
    finalNode: () => (
      <div className="font-mono text-xl sm:text-2xl font-bold text-[#1B4F72]">
        <PolyExpression terms={sol.resultTerms} />
      </div>
    ),
  };
}

function buildMultiplyRun(sol: PolyMultiplySolution): ActiveRun {
  const totalPartials = sol.partials.length;
  const hasReduction = sol.families.some((f) => f.terms.length > 1);

  const steps: ScaffoldStep[] = [
    {
      title: '1. Planejar a propriedade distributiva',
      question:
        'Na multiplicação de dois polinômios, quantos produtos parciais devemos realizar antes de reduzir?',
      options: [
        'Multiplicar apenas os termos que têm o mesmo expoente',
        `Cada termo do 1º fator multiplica TODOS os termos do 2º fator (${totalPartials} produtos parciais)`,
        'Somar os dois polinômios e depois multiplicar por 2',
      ],
      correctIndex: 1,
      hint: 'Na distributiva ("chuveirinho"), nenhum termo pode ficar de fora: se o 1º fator tem m termos e o 2º tem n, surgem m × n produtos.',
      explanation: `Correto! Aplicando a distributiva completa, obtemos ${totalPartials} produtos parciais.`,
      renderMath: () => (
        <div className="space-y-1.5 font-mono text-sm sm:text-base text-slate-800">
          {sol.partials.map((p, idx) => (
            <div key={idx} className="flex flex-wrap items-center gap-2">
              <span className="text-slate-500 text-xs tabular-nums">({idx + 1})</span>
              <span>
                (<PolyExpression terms={[p.fromA]} />) · (<PolyExpression terms={[p.fromB]} />)
              </span>
            </div>
          ))}
        </div>
      ),
    },
    {
      title: '2. Multiplicar coeficientes e somar expoentes',
      question:
        'Ao multiplicar dois termos com a mesma letra (por exemplo, x¹ · x¹ ou a¹ · a²), o que fazemos com os expoentes?',
      options: [
        'Mantemos o expoente igual sem alterar',
        'Multiplicamos os expoentes entre si',
        'Multiplicamos os coeficientes (com regra de sinais) e SOMAMOS os expoentes',
      ],
      correctIndex: 2,
      hint: 'Lembre-se da propriedade das potências: x · x = x¹⁺¹ = x². É na multiplicação que somamos expoentes!',
      explanation:
        'Excelente! Multiplicando os coeficientes com a regra de sinais e somando os expoentes de mesma base, calculamos todos os termos parciais.',
      renderMath: () => (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2 font-mono text-sm text-slate-700">
            {sol.partials.map((p, idx) => (
              <span
                key={idx}
                className="px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200"
              >
                <PolyExpression terms={[p.product]} />
              </span>
            ))}
          </div>
          <p className="font-mono text-base text-slate-900 pt-1">
            Expressão expandida: <PolyExpression terms={sol.partials.map((p) => p.product)} />
          </p>
        </div>
      ),
    },
    {
      title: '3. Reduzir termos semelhantes do produto',
      question: hasReduction
        ? 'Na expressão expandida surgiram termos da mesma família. Como encerramos a resolução?'
        : 'Observando os graus dos termos obtidos, todos pertencem a famílias distintas. O que fazemos agora?',
      options: hasReduction
        ? [
            'Agrupamos e reduzimos os termos semelhantes, mantendo os expoentes intactos',
            'Somamos os expoentes novamente',
            'Fundimos todos os termos em um único monômio',
          ]
        : [
            'Fundimos os termos somando os coeficientes',
            'Mantemos a expressão aberta em ordem decrescente de grau, pois não há termos semelhantes para reduzir',
            'Dividimos todos os coeficientes por 2',
          ],
      correctIndex: hasReduction ? 0 : 1,
      hint: 'Depois da distributiva, voltamos à regra da adição/subtração: só reduzimos termos que pertencem à mesma família literal.',
      explanation: hasReduction
        ? 'Muito bem! Agrupando as famílias semelhantes, simplificamos o produto final.'
        : 'Perfeito! Como cada termo tem um grau distinto, a expressão expandida já é a forma reduzida.',
      renderMath: () => <FamilyGroupGrid families={sol.families} showSum={true} />,
    },
  ];

  return {
    promptLabel: `(${sol.polyAText}) · (${sol.polyBText})`,
    inputSummary: `(${sol.polyAText}) · (${sol.polyBText})`,
    resultSummary: sol.formattedResult,
    steps,
    finalNode: () => (
      <div className="font-mono text-xl sm:text-2xl font-bold text-[#1B4F72]">
        <PolyExpression terms={sol.resultTerms} />
      </div>
    ),
  };
}

function buildDivisionRun(sol: PolyDivisionSolution): ActiveRun {
  const leadDividend = sol.trace.dividendTerms[0];
  const leadDivisor = sol.trace.divisorTerms[0];
  const firstQ = sol.quotientTerms[0];
  const isMonomialDivisor = sol.trace.divisorTerms.length === 1;
  const leadDivText = leadDividend ? formatPolyTermsPlain([leadDividend], true) : '0';
  const leadDivisorText = leadDivisor ? formatPolyTermsPlain([leadDivisor], true) : '1';
  const firstQText = firstQ ? formatPolyTermsPlain([firstQ], true) : '0';

  const steps: ScaffoldStep[] = [
    {
      title: isMonomialDivisor
        ? '1. Identificar a divisão por monômio'
        : '1. Estruturar o método da chave (polinômio ÷ polinômio)',
      question: isMonomialDivisor
        ? 'Como o divisor tem apenas um termo (monômio), qual estratégia usamos para organizar a divisão?'
        : 'Para iniciar a divisão pelo método da chave, como organizamos o dividendo e o divisor?',
      options: isMonomialDivisor
        ? [
            'Dividir cada termo do dividendo separadamente pelo monômio divisor',
            'Dividir apenas o primeiro termo e copiar o restante',
            'Somar o divisor com cada termo do dividendo',
          ]
        : [
            'Em ordem decrescente dos expoentes (do maior grau para o menor)',
            'Em qualquer ordem, começando pelo número sem letra',
            'Somando primeiro o dividendo com o divisor',
          ],
      correctIndex: 0,
      hint: isMonomialDivisor
        ? 'Quando dividimos um polinômio por um monômio, distribuímos a divisão para todos os termos do dividendo.'
        : 'Ordenar do maior grau para o menor permite identificar imediatamente qual termo líder devemos eliminar em cada etapa.',
      explanation: isMonomialDivisor
        ? 'Correto! Podemos visualizar tanto termo a termo quanto na estrutura da chave abaixo.'
        : 'Correto! Com dividendo e divisor ordenados do maior para o menor grau, montamos a chave.',
      renderMath: () => <LongDivisionBracket trace={sol.trace} revealQuotient={false} />,
    },
    {
      title: '2. Dividir coeficientes e subtrair expoentes',
      question: `No primeiro passo, dividimos o termo líder do dividendo (${leadDivText}) pelo termo líder do divisor (${leadDivisorText}). O que fazemos com os expoentes nessa divisão?`,
      options: [
        'Somamos os expoentes',
        'Dividimos os coeficientes e SUBTRAÍMOS os expoentes',
        'Mantemos sempre o mesmo expoente do dividendo',
      ],
      correctIndex: 1,
      hint: `Na divisão de potências de mesma base, subtraímos os expoentes (${leadDivText} ÷ ${leadDivisorText} = ${firstQText}).`,
      explanation: `Muito bem! Dividindo os termos de maior grau, encontramos o primeiro termo do quociente: ${firstQText}.`,
      renderMath: () => (
        <p className="font-mono text-base sm:text-lg text-slate-900">
          ({leadDivText}) ÷ ({leadDivisorText}) ={' '}
          <span className="font-bold text-[#1B4F72]">{firstQText}</span>
        </p>
      ),
    },
    {
      title: isMonomialDivisor
        ? '3. Concluir a divisão de todos os termos'
        : '3. Multiplicar de volta e subtrair na chave',
      question: isMonomialDivisor
        ? 'Depois de dividir o primeiro termo do dividendo pelo monômio divisor, como concluímos a divisão?'
        : 'Depois de achar cada termo do quociente e multiplicá-lo pelo divisor, por que invertemos o sinal ao colocar o resultado embaixo do dividendo?',
      options: isMonomialDivisor
        ? [
            'Dividimos também todos os demais termos do dividendo pelo mesmo monômio e reunimos o quociente',
            'Repetimos os demais termos sem dividir',
            'Somamos o divisor aos termos que sobraram',
          ]
        : [
            'Para subtrair esse produto e anular o termo de maior grau, avançando até o resto final',
            'Para somar e aumentar o grau do dividendo',
            'Porque todo resto precisa ser negativo',
          ],
      correctIndex: 0,
      hint: isMonomialDivisor
        ? 'Na divisão de polinômio por monômio, o divisor atua sobre cada termo do dividendo (um por um), aplicando divisão de coeficientes e subtração de expoentes.'
        : 'Assim como na divisão numérica na chave, multiplicamos pelo divisor e subtraímos do dividendo até o resto ficar com grau menor que o divisor.',
      explanation: isMonomialDivisor
        ? sol.isExact
          ? 'Excelente! Dividindo cada termo pelo monômio divisor, obtemos o quociente completo (divisão exata).'
          : `Perfeito! Dividimos cada termo pelo monômio divisor até que o grau do resto (${formatPolyTermsPlain(
              sol.remainderTerms,
              true
            )}) fique menor que o grau do divisor.`
        : sol.isExact
          ? 'Excelente! Repetindo o ciclo até zerar, confirmamos que a divisão é exata (resto zero).'
          : `Perfeito! Paramos quando o grau do resto (${formatPolyTermsPlain(
              sol.remainderTerms,
              true
            )}) fica menor que o grau do divisor.`,
      renderMath: () => <LongDivisionBracket trace={sol.trace} revealQuotient={true} />,
    },
  ];

  const v = sol.variable;
  return {
    promptLabel: `(${sol.dividendText}) ÷ (${sol.divisorText})`,
    inputSummary: `(${sol.dividendText}) ÷ (${sol.divisorText})`,
    resultSummary: sol.formattedResult,
    steps,
    finalNode: () => (
      <div className="space-y-1.5 font-mono text-base sm:text-lg">
        <p className="font-bold text-[#1B4F72]">
          Q({v}) = <PolyExpression terms={sol.quotientTerms} />
        </p>
        <p className="text-sm text-slate-700">
          R({v}) = <PolyExpression terms={sol.remainderTerms} />{' '}
          {sol.isExact ? '(divisão exata)' : ''}
        </p>
        <p className="text-xs text-slate-500 pt-1">
          Relação fundamental: P({v}) = D({v}) · Q({v}) + R({v}) · Coeficiente inicial:{' '}
          {leadDividend ? formatNum(leadDividend.coeff) : '0'}
        </p>
      </div>
    ),
  };
}

interface AnchorPreset {
  id: string;
  label: string;
  expr?: string;
  polyA?: string;
  polyB?: string;
  operator?: PolyOperator;
}

const MODULE_ANCHORS: Record<PolyModuleId, AnchorPreset[]> = {
  'like-terms': [
    { id: 'lt-1', label: 'Âncora 1 · Base', expr: '5x + 3 + 2x - 1' },
    { id: 'lt-2', label: 'Âncora 2 · x² e x', expr: '4x² + 3x - 2x² + 5 - x' },
    { id: 'lt-3', label: 'Âncora 3 · Anulação', expr: '-3a² + 5a + 4 + 3a² - 2a - 7' },
  ],
  'add-sub': [
    { id: 'as-1', label: 'Âncora 1 · Adição', polyA: '3x² + 2x - 5', polyB: '2x² - 4x + 1', operator: '+' },
    { id: 'as-2', label: 'Âncora 2 · Subtração', polyA: '5x² + 4x - 2', polyB: '2x² - 3x + 4', operator: '-' },
    { id: 'as-3', label: 'Âncora 3 · Sinais (−)', polyA: '4a² - a + 6', polyB: '-a² + 5a - 2', operator: '-' },
  ],
  multiply: [
    { id: 'mul-1', label: 'Âncora 1 · Monômio', polyA: '3x', polyB: '2x + 5' },
    { id: 'mul-2', label: 'Âncora 2 · Sinal (−)', polyA: '-2a', polyB: 'a² - 3a + 4' },
    { id: 'mul-3', label: 'Âncora 3 · Binômios', polyA: '2x + 3', polyB: 'x - 4' },
  ],
  division: [
    { id: 'div-1', label: 'Âncora 1 · ÷ Monômio', polyA: '6x² + 9x', polyB: '3x' },
    { id: 'div-2', label: 'Âncora 2 · Trinômio ÷ Mon.', polyA: '8a³ - 4a² + 12a', polyB: '4a' },
    { id: 'div-3', label: 'Âncora 3 · Chave (Binômio)', polyA: 'x² + 5x + 6', polyB: 'x + 2' },
  ],
};

export function LevelOneScaffolding({
  module,
  moduleLabel,
  participantCode,
  collectionMode = false,
  onRecordCompleted,
  onUpdateAffective,
  onUpdateReflection,
  onLevelOneCompleted,
  onAdvanceToLevel2,
}: LevelOneScaffoldingProps) {
  // Inputs per module (aligned to Anchor 1 by default)
  const [exprInput, setExprInput] = useState('5x + 3 + 2x - 1');
  const [polyA, setPolyA] = useState('3x² + 2x - 5');
  const [polyB, setPolyB] = useState('2x² - 4x + 1');
  const [operator, setOperator] = useState<PolyOperator>('+');
  const [mulA, setMulA] = useState('3x');
  const [mulB, setMulB] = useState('2x + 5');
  const [dividend, setDividend] = useState('6x² + 9x');
  const [divisor, setDivisor] = useState('3x');
  const [selectedAnchorId, setSelectedAnchorId] = useState<string>(MODULE_ANCHORS[module][0].id);
  const [activeField, setActiveField] = useState<'single' | 'a' | 'b'>('a');
  const [error, setError] = useState<string | null>(null);

  // Active scaffolding state
  const [run, setRun] = useState<ActiveRun | null>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [stepSolved, setStepSolved] = useState(false);
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);
  const [shakingIdx, setShakingIdx] = useState<number | null>(null);
  const [conceptualRevisions, setConceptualRevisions] = useState(0);
  const [hintedSteps, setHintedSteps] = useState<number[]>([]);
  const [stepAnnouncement, setStepAnnouncement] = useState('');
  const [finished, setFinished] = useState(false);
  const [recordId, setRecordId] = useState<string | null>(null);
  const [affectiveRating, setAffectiveRating] = useState<AffectiveRating>(null);
  const [studentNote, setStudentNote] = useState('');
  const [studentExplanation, setStudentExplanation] = useState('');
  const startedAtRef = useRef<number>(Date.now());
  const stepQuestionRef = useRef<HTMLParagraphElement>(null);

  const anchors = MODULE_ANCHORS[module];
  const reflectionQuestion = LEVEL_ONE_REFLECTION_PROMPTS[module];

  const resetStage = () => {
    setRun(null);
    setCurrentStep(0);
    setCompletedSteps([]);
    setStepSolved(false);
    setWrongIdx(null);
    setShakingIdx(null);
    setConceptualRevisions(0);
    setHintedSteps([]);
    setStepAnnouncement('');
    setFinished(false);
    setRecordId(null);
    setAffectiveRating(null);
    setStudentNote('');
    setStudentExplanation('');
    setError(null);
  };

  const handleApplyAnchor = (preset: AnchorPreset) => {
    resetStage();
    setSelectedAnchorId(preset.id);
    if (module === 'like-terms' && preset.expr) {
      setExprInput(preset.expr);
    } else if (module === 'add-sub' && preset.polyA && preset.polyB) {
      setPolyA(preset.polyA);
      setPolyB(preset.polyB);
      if (preset.operator) setOperator(preset.operator);
    } else if (module === 'multiply' && preset.polyA && preset.polyB) {
      setMulA(preset.polyA);
      setMulB(preset.polyB);
    } else if (module === 'division' && preset.polyA && preset.polyB) {
      setDividend(preset.polyA);
      setDivisor(preset.polyB);
    }
  };

  const handleInsertToken = (token: string) => {
    setSelectedAnchorId('');
    if (module === 'like-terms') {
      setExprInput((prev) => prev + token);
    } else if (module === 'add-sub') {
      if (activeField === 'b') setPolyB((prev) => prev + token);
      else setPolyA((prev) => prev + token);
    } else if (module === 'multiply') {
      if (activeField === 'b') setMulB((prev) => prev + token);
      else setMulA((prev) => prev + token);
    } else {
      if (activeField === 'b') setDivisor((prev) => prev + token);
      else setDividend((prev) => prev + token);
    }
  };

  const handleBackspace = () => {
    setSelectedAnchorId('');
    const trimLast = (s: string) => (s.length > 0 ? s.slice(0, -1) : s);
    if (module === 'like-terms') setExprInput(trimLast);
    else if (module === 'add-sub') {
      if (activeField === 'b') setPolyB(trimLast);
      else setPolyA(trimLast);
    } else if (module === 'multiply') {
      if (activeField === 'b') setMulB(trimLast);
      else setMulA(trimLast);
    } else {
      if (activeField === 'b') setDivisor(trimLast);
      else setDividend(trimLast);
    }
  };

  const handleExample = () => {
    resetStage();
    setSelectedAnchorId('');
    if (module === 'like-terms') {
      setExprInput(generateLikeTermsExample());
    } else if (module === 'add-sub') {
      const ex = generatePolynomialAddSubExample();
      setPolyA(ex.polyA);
      setPolyB(ex.polyB);
      setOperator(ex.operator);
    } else if (module === 'multiply') {
      const ex = generatePolynomialMultiplyExample();
      setMulA(ex.polyA);
      setMulB(ex.polyB);
    } else {
      const ex = generatePolynomialDivisionExample();
      setDividend(ex.dividend);
      setDivisor(ex.divisor);
    }
  };

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    resetStage();

    let built: ActiveRun | null = null;
    if (module === 'like-terms') {
      const { solution, error: err } = solveLikeTerms(exprInput);
      if (err || !solution) {
        setError(err || 'Expressão inválida.');
        return;
      }
      built = buildLikeTermsRun(solution);
    } else if (module === 'add-sub') {
      const { solution, error: err } = solvePolynomialAddSub(polyA, polyB, operator);
      if (err || !solution) {
        setError(err || 'Polinômios inválidos.');
        return;
      }
      built = buildAddSubRun(solution);
    } else if (module === 'multiply') {
      const { solution, error: err } = solvePolynomialMultiply(mulA, mulB);
      if (err || !solution) {
        setError(err || 'Fatores inválidos.');
        return;
      }
      built = buildMultiplyRun(solution);
    } else {
      const { solution, error: err } = solvePolynomialDivision(dividend, divisor);
      if (err || !solution) {
        setError(err || 'Divisão inválida.');
        return;
      }
      built = buildDivisionRun(solution);
    }

    startedAtRef.current = Date.now();
    setRun(built);
  };

  const handleOptionPick = (optIndex: number) => {
    if (!run || stepSolved) return;
    const step = run.steps[currentStep];
    if (optIndex === step.correctIndex) {
      setWrongIdx(null);
      setStepSolved(true);
      setStepAnnouncement(`Resposta correta na etapa ${currentStep + 1}. ${step.explanation}`);
    } else {
      setConceptualRevisions((c) => c + 1);
      setHintedSteps((prev) => (prev.includes(currentStep) ? prev : [...prev, currentStep]));
      setWrongIdx(optIndex);
      setShakingIdx(optIndex);
      setStepAnnouncement(`Revise a etapa ${currentStep + 1}. Dica: ${step.hint}`);
      window.setTimeout(() => setShakingIdx(null), 380);
    }
  };

  const handleAdvanceStep = () => {
    if (!run) return;
    const nextCompleted = [...completedSteps, currentStep];
    setCompletedSteps(nextCompleted);
    setStepSolved(false);
    setWrongIdx(null);

    if (currentStep + 1 < run.steps.length) {
      setCurrentStep(currentStep + 1);
      setStepAnnouncement(`Avançou para a etapa ${currentStep + 2} de ${run.steps.length}.`);
      window.setTimeout(() => stepQuestionRef.current?.focus(), 60);
    } else {
      setFinished(true);
      const hintsActuallyShown = hintedSteps.length;
      const firstTrySteps = Math.max(0, run.steps.length - hintsActuallyShown);
      setStepAnnouncement('Conclusão construída! Todas as etapas conceituais foram validadas.');
      const durationSeconds = Math.max(
        1,
        Math.round((Date.now() - startedAtRef.current) / 1000)
      );
      const id = onRecordCompleted({
        participantCode,
        module,
        moduleLabel,
        fadingLevel: 'level-1',
        activityTitle: 'Andaime Completo (Conceitual)',
        inputSummary: run.inputSummary,
        resultSummary: run.resultSummary,
        attempts: run.steps.length + conceptualRevisions,
        errorCategories: [],
        hintsViewed: hintsActuallyShown,
        checkpointsPassed: run.steps.length,
        conceptualRevisions,
        firstTrySteps,
        durationSeconds,
        outcome: 'resolvido',
      });
      setRecordId(id);
      onLevelOneCompleted?.();
    }
  };

  const handleRate = (val: Exclude<AffectiveRating, null>, note?: string) => {
    setAffectiveRating(val);
    setStudentNote(note || '');
    if (recordId) {
      onUpdateAffective(recordId, val, note);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Control Deck */}
      <form
        onSubmit={handleStart}
        className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5"
      >
        <div>
          <p className="text-xs font-semibold text-[#1B4F72] uppercase tracking-wider">
            Nível 1 · Andaime Completo
          </p>
          <h2 className="mt-1 text-lg font-bold text-slate-900">{moduleLabel}</h2>
          <p className="mt-1 text-xs text-slate-600 leading-relaxed">
            A expressão é construída passo a passo com você. O resultado final só aparece depois que
            você valida cada decisão conceitual.
          </p>
        </div>

        {/* Exemplos-âncora controlados para a turma */}
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-slate-500">
            Exemplos-âncora (sequência sugerida)
          </p>
          <div className="flex flex-wrap gap-1.5">
            {anchors.map((preset) => {
              const active = selectedAnchorId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleApplyAnchor(preset)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4F72] ${
                    active
                      ? 'bg-[#EBF5FB] border-[#1B4F72] text-[#154360] font-semibold'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-white hover:border-slate-300'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Dynamic Inputs (hidden during classroom collectionMode to prevent bypassing fading) */}
        {collectionMode ? (
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3.5 space-y-1">
            <p className="text-xs font-semibold text-slate-700">Modo Coleta ativo</p>
            <p className="text-xs text-slate-600 leading-relaxed">
              Use os três exemplos-âncora acima para estudar os passos conceituais. A entrada livre
              fica temporariamente pausada durante a atividade avaliativa em sala.
            </p>
          </div>
        ) : (
          <>
        {module === 'like-terms' && (
          <div className="space-y-2">
            <label htmlFor="lt-input" className="block text-sm font-medium text-slate-700">
              Expressão algébrica
            </label>
            <input
              id="lt-input"
              type="text"
              value={exprInput}
              onFocus={() => setActiveField('single')}
              onChange={(e) => setExprInput(e.target.value)}
              placeholder="Ex: 4x² + 3x - 2x² + 5 - x"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-base text-slate-900 focus:outline-none focus:border-[#1B4F72] focus:ring-2 focus:ring-sky-100"
            />
          </div>
        )}

        {module === 'add-sub' && (
          <div className="space-y-3.5">
            <div className="space-y-1.5">
              <label htmlFor="as-a" className="block text-sm font-medium text-slate-700">
                Polinômio A
              </label>
              <input
                id="as-a"
                type="text"
                value={polyA}
                onFocus={() => setActiveField('a')}
                onChange={(e) => setPolyA(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-base text-slate-900 focus:outline-none focus:border-[#1B4F72] focus:ring-2 focus:ring-sky-100"
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-sm font-medium text-slate-700">Operação</span>
              <div className="grid grid-cols-2 gap-2">
                {(['+', '-'] as PolyOperator[]).map((op) => (
                  <button
                    key={op}
                    type="button"
                    onClick={() => setOperator(op)}
                    className={`py-2 text-sm font-semibold rounded-lg border transition-colors ${
                      operator === op
                        ? 'bg-[#EBF5FB] border-[#1B4F72] text-[#154360]'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {op === '+' ? 'Adição (+)' : 'Subtração (−)'}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="as-b" className="block text-sm font-medium text-slate-700">
                Polinômio B
              </label>
              <input
                id="as-b"
                type="text"
                value={polyB}
                onFocus={() => setActiveField('b')}
                onChange={(e) => setPolyB(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-base text-slate-900 focus:outline-none focus:border-[#1B4F72] focus:ring-2 focus:ring-sky-100"
              />
            </div>
          </div>
        )}

        {module === 'multiply' && (
          <div className="space-y-3.5">
            <div className="space-y-1.5">
              <label htmlFor="mul-a" className="block text-sm font-medium text-slate-700">
                1º Fator (Monômio ou Polinômio)
              </label>
              <input
                id="mul-a"
                type="text"
                value={mulA}
                onFocus={() => setActiveField('a')}
                onChange={(e) => setMulA(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-base text-slate-900 focus:outline-none focus:border-[#1B4F72] focus:ring-2 focus:ring-sky-100"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="mul-b" className="block text-sm font-medium text-slate-700">
                2º Fator (Polinômio)
              </label>
              <input
                id="mul-b"
                type="text"
                value={mulB}
                onFocus={() => setActiveField('b')}
                onChange={(e) => setMulB(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-base text-slate-900 focus:outline-none focus:border-[#1B4F72] focus:ring-2 focus:ring-sky-100"
              />
            </div>
          </div>
        )}

        {module === 'division' && (
          <div className="space-y-3.5">
            <div className="space-y-1.5">
              <label htmlFor="div-p" className="block text-sm font-medium text-slate-700">
                Dividendo P(x)
              </label>
              <input
                id="div-p"
                type="text"
                value={dividend}
                onFocus={() => setActiveField('a')}
                onChange={(e) => setDividend(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-base text-slate-900 focus:outline-none focus:border-[#1B4F72] focus:ring-2 focus:ring-sky-100"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="div-d" className="block text-sm font-medium text-slate-700">
                Divisor D(x)
              </label>
              <input
                id="div-d"
                type="text"
                value={divisor}
                onFocus={() => setActiveField('b')}
                onChange={(e) => setDivisor(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-base text-slate-900 focus:outline-none focus:border-[#1B4F72] focus:ring-2 focus:ring-sky-100"
              />
            </div>
          </div>
        )}

        {/* Scaffolding Técnico: Integrated Algebraic Keypad */}
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-slate-500">Teclado algébrico auxiliar</p>
          <MathKeypad onInsert={handleInsertToken} onBackspace={handleBackspace} />
        </div>
          </>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-800"
          >
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="submit"
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-[#1B4F72] text-white hover:bg-[#154360] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4F72]"
          >
            <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
            Iniciar Andaime
          </button>
          {!collectionMode && (
            <button
              type="button"
              onClick={handleExample}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-sm font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4F72]"
            >
              <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
              Outro exemplo
            </button>
          )}
        </div>
      </form>

      {/* Right: Interactive Scaffolding Canvas (NO upfront answer spoiler!) */}
      <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-7 min-h-[26rem]">
        {!run ? (
          <div className="h-full flex flex-col justify-center items-start py-8 space-y-3 max-w-lg">
            <p className="text-xs font-semibold text-[#1B4F72] uppercase tracking-wider">
              Zona de Construção Guiada
            </p>
            <h3 className="text-xl font-bold text-slate-900">
              Clique em “Iniciar Andaime” para construir a resolução passo a passo
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Neste primeiro nível, você acompanha cada etapa organizando o raciocínio antes de ver
              o resultado final. Você pode usar o exemplo já preenchido, gerar outro ou digitar uma
              expressão do seu caderno.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Expression header — intentionally WITHOUT final answer */}
            <div className="pb-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-slate-500">Expressão em estudo</p>
                <p className="mt-1 font-mono text-lg sm:text-xl font-semibold text-slate-950">
                  {run.promptLabel}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  Etapa {Math.min(completedSteps.length + (finished ? 0 : 1), run.steps.length)} de{' '}
                  {run.steps.length}
                </span>
                <button
                  type="button"
                  onClick={resetStage}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  Reiniciar
                </button>
              </div>
            </div>

            {/* Completed steps timeline */}
            {completedSteps.length > 0 && (
              <div className="space-y-3">
                {completedSteps.map((stepIndex) => {
                  const s = run.steps[stepIndex];
                  return (
                    <div
                      key={stepIndex}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5 animate-step"
                    >
                      <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800">
                        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{s.title}</span>
                      </div>
                      <div>{s.renderMath()}</div>
                      <p className="text-xs text-slate-600 leading-relaxed">{s.explanation}</p>
                    </div>
                  );
                })}
              </div>
            )}

            <p role="status" aria-live="polite" className="sr-only">
              {stepAnnouncement}
            </p>

            {/* Current active conceptual question */}
            {!finished && (
              <div className="rounded-xl border border-[#2874A6]/35 bg-[#F8FBFE] p-5 space-y-4 animate-step">
                <div>
                  <p className="text-xs font-semibold text-[#1B4F72]">
                    {run.steps[currentStep].title}
                  </p>
                  <p
                    ref={stepQuestionRef}
                    tabIndex={-1}
                    className="mt-1.5 text-base font-semibold text-slate-900 leading-snug focus:outline-none"
                  >
                    {run.steps[currentStep].question}
                  </p>
                </div>

                <div className="space-y-2">
                  {run.steps[currentStep].options.map((opt, idx) => {
                    const isPickedWrong = wrongIdx === idx;
                    const isPickedCorrect = stepSolved && idx === run.steps[currentStep].correctIndex;
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={stepSolved}
                        onClick={() => handleOptionPick(idx)}
                        className={`w-full text-left px-4 py-3 text-sm rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4F72] ${
                          shakingIdx === idx ? 'animate-shake' : ''
                        } ${
                          isPickedCorrect
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold'
                            : isPickedWrong
                              ? 'bg-amber-50 border-amber-400 text-amber-950'
                              : 'bg-white border-slate-200 text-slate-800 hover:border-[#2874A6] hover:bg-white'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {/* Empathetic cognitive hint on wrong choice */}
                {wrongIdx !== null && !stepSolved && (
                  <div
                    role="alert"
                    className="rounded-lg bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-2.5 animate-step"
                  >
                    <Lightbulb
                      className="w-4 h-4 text-amber-700 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="text-xs sm:text-sm text-amber-950 space-y-1 leading-relaxed">
                      <p className="font-semibold">Vamos pensar juntos sobre essa etapa:</p>
                      <p>{run.steps[currentStep].hint}</p>
                    </div>
                  </div>
                )}

                {/* Unlocked step content + Advance button */}
                {stepSolved && (
                  <div className="rounded-lg bg-white border border-emerald-200 p-4 space-y-3 animate-step">
                    <p className="text-xs font-semibold text-emerald-800">
                      Etapa validada no caderno
                    </p>
                    <div>{run.steps[currentStep].renderMath()}</div>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {run.steps[currentStep].explanation}
                    </p>
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={handleAdvanceStep}
                        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-[#1B4F72] text-white hover:bg-[#154360] transition-colors whitespace-nowrap"
                      >
                        {currentStep + 1 < run.steps.length
                          ? 'Compreendi! Avançar'
                          : 'Revelar conclusão no caderno'}
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Final Conclusion — revealed ONLY after finishing all steps */}
            {finished && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-5 space-y-4 animate-step">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-emerald-800 uppercase tracking-wider">
                      Conclusão Construída
                    </p>
                    <div className="mt-1.5">{run.finalNode()}</div>
                  </div>
                  <button
                    type="button"
                    onClick={onAdvanceToLevel2}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-[#1B4F72] text-white hover:bg-[#154360] transition-colors whitespace-nowrap shrink-0"
                  >
                    Ir para Nível 2 · Parcial
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                {run.openExpressionNote && (
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {run.openExpressionNote}
                  </p>
                )}

                <ReflectionPromptBox
                  question={reflectionQuestion}
                  savedValue={studentExplanation}
                  onSave={(explanation) => {
                    setStudentExplanation(explanation);
                    if (recordId && onUpdateReflection) {
                      onUpdateReflection(recordId, reflectionQuestion, explanation);
                    }
                  }}
                />

                <FeedbackBar
                  rating={affectiveRating}
                  studentNote={studentNote}
                  onRate={handleRate}
                />
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
