import type {
  ErrorCategory,
  ErrorDiagnosis,
  LikeTermsSolution,
  LongDivisionIteration,
  LongDivisionTrace,
  MultiplyPartialTerm,
  PolyAddSubSolution,
  PolyDivisionSolution,
  PolyMultiplySolution,
  PolyOperator,
  PolyTerm,
  TermFamilyGroup,
} from '../types';

const EPSILON = 1e-9;

const SUPERSCRIPT_MAP: Record<string, string> = {
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
};

export function normalizeExponents(input: string): string {
  return input
    .replace(/,/g, '.')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/⁴/g, '^4')
    .replace(/⁵/g, '^5')
    .replace(/⁶/g, '^6')
    .replace(/⁷/g, '^7')
    .replace(/⁸/g, '^8')
    .replace(/⁹/g, '^9')
    .replace(/−/g, '-');
}

export function formatNum(n: number): string {
  if (Math.abs(n) < EPSILON) return '0';
  if (Number.isInteger(n)) return String(n);
  return Number(n.toFixed(4)).toString();
}

function getRandomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function familySortValue(key: string): number {
  if (key === 'c') return -1;
  const exp = parseInt(key.substring(1), 10);
  const charCode = key.charCodeAt(0);
  return exp * 1000 + charCode;
}

export function getTermFamilyKey(term: PolyTerm): string {
  if (!term.variable || term.exp === 0) return 'c';
  return `${term.variable}${term.exp}`;
}

export function getFamilyDisplayLabel(familyKey: string): string {
  if (familyKey === 'c') return 'Constantes';
  const v = familyKey.charAt(0);
  const exp = parseInt(familyKey.substring(1), 10);
  if (exp === 1) return `Termos em ${v}`;
  const sup = SUPERSCRIPT_MAP[String(exp)] || `^${exp}`;
  return `Termos em ${v}${sup}`;
}

/** Parses polynomial into raw sequence of terms (preserving repeated families for Level 1 grouping). */
export function parseRawTerms(rawInput: string): PolyTerm[] {
  const normalized = normalizeExponents(rawInput).replace(/\s+/g, '');
  if (!normalized) return [];

  const prepared = normalized.replace(/-/g, '+-');
  const rawTokens = prepared.split('+').filter(Boolean);
  const result: PolyTerm[] = [];

  for (const token of rawTokens) {
    const varMatches = token.match(/[a-zA-Z]/g);
    if (varMatches && varMatches.length > 1) {
      throw new Error(`Use apenas uma variável por termo (verifique "${token}").`);
    }

    const variable = varMatches ? varMatches[0] : '';
    let coeff = 0;
    let exp = 0;

    if (variable) {
      const parts = token.split(variable);
      const cp = parts[0];
      if (cp === '' || cp === '+') coeff = 1;
      else if (cp === '-') coeff = -1;
      else coeff = parseFloat(cp);

      if (parts[1]) {
        const expStr = parts[1].replace('^', '');
        exp = parseInt(expStr, 10);
      } else {
        exp = 1;
      }

      if (Number.isNaN(coeff) || Number.isNaN(exp) || exp < 0) {
        throw new Error(`Não foi possível ler o termo "${token}". Use o formato 3x² + 2x - 5.`);
      }
      result.push({ coeff, variable: exp === 0 ? '' : variable, exp });
    } else {
      coeff = parseFloat(token);
      if (Number.isNaN(coeff)) {
        throw new Error(`Valor numérico inválido em "${token}".`);
      }
      result.push({ coeff, variable: '', exp: 0 });
    }
  }

  return result;
}

export function termsToMap(terms: PolyTerm[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const t of terms) {
    const key = getTermFamilyKey(t);
    map.set(key, (map.get(key) || 0) + t.coeff);
  }
  return map;
}

export function mapToSortedTerms(polyMap: Map<string, number>): PolyTerm[] {
  const sortedKeys = Array.from(polyMap.keys()).sort(
    (a, b) => familySortValue(b) - familySortValue(a)
  );
  const terms: PolyTerm[] = [];
  for (const key of sortedKeys) {
    const coeff = polyMap.get(key) || 0;
    if (Math.abs(coeff) < EPSILON) continue;
    if (key === 'c') {
      terms.push({ coeff, variable: '', exp: 0 });
    } else {
      terms.push({
        coeff,
        variable: key.charAt(0),
        exp: parseInt(key.substring(1), 10),
      });
    }
  }
  return terms;
}

export function groupTermsByFamily(rawTerms: PolyTerm[]): TermFamilyGroup[] {
  const buckets = new Map<string, PolyTerm[]>();
  for (const t of rawTerms) {
    if (Math.abs(t.coeff) < EPSILON) continue;
    const key = getTermFamilyKey(t);
    const list = buckets.get(key) || [];
    list.push(t);
    buckets.set(key, list);
  }

  const sortedKeys = Array.from(buckets.keys()).sort(
    (a, b) => familySortValue(b) - familySortValue(a)
  );

  return sortedKeys.map((key) => {
    const list = buckets.get(key) || [];
    const sumCoeff = list.reduce((acc, item) => acc + item.coeff, 0);
    const sample = list[0];
    return {
      familyKey: key,
      label: getFamilyDisplayLabel(key),
      terms: list,
      sumTerm:
        Math.abs(sumCoeff) >= EPSILON
          ? { coeff: sumCoeff, variable: sample.variable, exp: sample.exp }
          : null,
    };
  });
}

export function formatPolyTermsPlain(terms: PolyTerm[], useSuperscripts = true): string {
  const nonZero = terms.filter((t) => Math.abs(t.coeff) >= EPSILON);
  if (nonZero.length === 0) return '0';

  return nonZero
    .map((term, idx) => {
      const abs = Math.abs(term.coeff);
      const sign = idx === 0 ? (term.coeff < 0 ? '−' : '') : term.coeff < 0 ? ' − ' : ' + ';
      const coeffStr =
        term.exp !== 0 && term.variable && Math.abs(abs - 1) < EPSILON ? '' : formatNum(abs);

      let varPart = '';
      if (term.variable && term.exp > 0) {
        if (term.exp === 1) {
          varPart = term.variable;
        } else {
          const expStr = String(term.exp);
          varPart =
            useSuperscripts && SUPERSCRIPT_MAP[expStr]
              ? `${term.variable}${SUPERSCRIPT_MAP[expStr]}`
              : `${term.variable}^${expStr}`;
        }
      }
      return `${sign}${coeffStr}${varPart}`;
    })
    .join('');
}

export function arePolynomialsEquivalent(rawA: string, rawB: string): boolean {
  try {
    const mapA = termsToMap(parseRawTerms(rawA));
    const mapB = termsToMap(parseRawTerms(rawB));
    const allKeys = new Set<string>([...mapA.keys(), ...mapB.keys()]);
    if (allKeys.size === 0) return false;
    for (const key of allKeys) {
      const a = mapA.get(key) || 0;
      const b = mapB.get(key) || 0;
      if (Math.abs(a - b) > 1e-4) return false;
    }
    return true;
  } catch {
    return false;
  }
}

// ============================================================
// MÓDULO 1: TERMOS SEMELHANTES E EXPRESSÕES ABERTAS
// ============================================================

export function generateLikeTermsExample(): string {
  const vars = ['x', 'a', 'y', 'm'];
  const v = vars[Math.floor(Math.random() * vars.length)];
  const parts: PolyTerm[] = [];

  const c1 = getRandomInt(2, 6);
  let c2 = getRandomInt(-5, 5);
  while (c2 === 0) c2 = getRandomInt(-5, 5);
  let c3 = getRandomInt(-4, 6);
  while (c3 === 0 || c3 === -c1) c3 = getRandomInt(-4, 6);
  let c4 = getRandomInt(-6, 6);
  while (c4 === 0) c4 = getRandomInt(-6, 6);
  let k1 = getRandomInt(-5, 7);
  while (k1 === 0) k1 = getRandomInt(-5, 7);

  // Interleave terms intentionally so the student identifies families
  parts.push({ coeff: c1, variable: v, exp: 2 });
  parts.push({ coeff: c2, variable: v, exp: 1 });
  parts.push({ coeff: k1, variable: '', exp: 0 });
  parts.push({ coeff: c3, variable: v, exp: 2 });
  parts.push({ coeff: c4, variable: v, exp: 1 });

  return formatPolyTermsPlain(parts, true).replace(/−/g, '-');
}

export function solveLikeTerms(rawInput: string): {
  solution?: LikeTermsSolution;
  error?: string;
} {
  if (!rawInput.trim()) {
    return { error: 'Digite uma expressão algébrica com termos para organizar.' };
  }
  try {
    const rawTerms = parseRawTerms(rawInput);
    if (rawTerms.length === 0) {
      return { error: 'Nenhum termo válido foi encontrado.' };
    }
    const families = groupTermsByFamily(rawTerms);
    const resultTerms = mapToSortedTerms(termsToMap(rawTerms));

    return {
      solution: {
        originalText: rawInput.trim(),
        rawTerms,
        families,
        resultTerms,
        formattedResult: formatPolyTermsPlain(resultTerms, true),
      },
    };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : 'Não foi possível interpretar a expressão.',
    };
  }
}

// ============================================================
// MÓDULO 2: ADIÇÃO E SUBTRAÇÃO DE POLINÔMIOS
// ============================================================

function generateRandomPoly(maxDegree: number, maxTerms: number, variable: string): PolyTerm[] {
  const map = new Map<string, number>();
  const degree = Math.floor(Math.random() * maxDegree) + 1;
  const numTerms = Math.floor(Math.random() * Math.min(degree + 1, maxTerms)) + 1;
  const exponents = new Set<number>([degree]);

  while (exponents.size < numTerms) {
    exponents.add(Math.floor(Math.random() * (degree + 1)));
  }

  for (const exp of exponents) {
    let coeff = 0;
    do {
      coeff = getRandomInt(-6, 7);
    } while (coeff === 0);
    map.set(exp === 0 ? 'c' : `${variable}${exp}`, coeff);
  }
  return mapToSortedTerms(map);
}

export function generatePolynomialAddSubExample(): {
  polyA: string;
  polyB: string;
  operator: PolyOperator;
} {
  const vars = ['x', 'a', 'y', 'g'];
  const v = vars[Math.floor(Math.random() * vars.length)];
  const operator: PolyOperator = Math.random() > 0.45 ? '-' : '+';

  return {
    polyA: formatPolyTermsPlain(generateRandomPoly(2, 3, v), true).replace(/−/g, '-'),
    polyB: formatPolyTermsPlain(generateRandomPoly(2, 3, v), true).replace(/−/g, '-'),
    operator,
  };
}

export function solvePolynomialAddSub(
  polyAInput: string,
  polyBInput: string,
  operator: PolyOperator
): { solution?: PolyAddSubSolution; error?: string } {
  if (!polyAInput.trim() || !polyBInput.trim()) {
    return { error: 'Preencha os dois polinômios (A e B) para iniciar.' };
  }
  try {
    const termsA = mapToSortedTerms(termsToMap(parseRawTerms(polyAInput)));
    const termsB = mapToSortedTerms(termsToMap(parseRawTerms(polyBInput)));
    const adjustedB = termsB.map((t) => ({
      ...t,
      coeff: operator === '+' ? t.coeff : -t.coeff,
    }));

    const signsTerms = [...termsA, ...adjustedB];
    const families = groupTermsByFamily(signsTerms);
    const resultTerms = mapToSortedTerms(termsToMap(signsTerms));

    return {
      solution: {
        polyAText: polyAInput.trim(),
        polyBText: polyBInput.trim(),
        operator,
        signsTerms,
        families,
        resultTerms,
        formattedResult: formatPolyTermsPlain(resultTerms, true),
      },
    };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : 'Erro ao interpretar os polinômios.',
    };
  }
}

// ============================================================
// MÓDULO 3: MULTIPLICAÇÃO DE POLINÔMIOS (8º ANO BNCC)
// ============================================================

export function generatePolynomialMultiplyExample(): {
  polyA: string;
  polyB: string;
} {
  const vars = ['x', 'a', 'y'];
  const v = vars[Math.floor(Math.random() * vars.length)];
  const isMonomialByPoly = Math.random() > 0.5;

  if (isMonomialByPoly) {
    let cA = 0;
    do {
      cA = getRandomInt(-4, 5);
    } while (cA === 0 || cA === 1);
    const polyA = formatPolyTermsPlain([{ coeff: cA, variable: v, exp: 1 }], true).replace(
      /−/g,
      '-'
    );
    const polyB = formatPolyTermsPlain(generateRandomPoly(2, 3, v), true).replace(/−/g, '-');
    return { polyA, polyB };
  }

  // Binomial x Binomial
  const makeBinomial = () => {
    let c1 = 0;
    let c0 = 0;
    do {
      c1 = getRandomInt(-3, 4);
    } while (c1 === 0);
    do {
      c0 = getRandomInt(-5, 5);
    } while (c0 === 0);
    return formatPolyTermsPlain(
      [
        { coeff: c1, variable: v, exp: 1 },
        { coeff: c0, variable: '', exp: 0 },
      ],
      true
    ).replace(/−/g, '-');
  };

  return {
    polyA: makeBinomial(),
    polyB: makeBinomial(),
  };
}

export function solvePolynomialMultiply(
  polyAInput: string,
  polyBInput: string
): { solution?: PolyMultiplySolution; error?: string } {
  if (!polyAInput.trim() || !polyBInput.trim()) {
    return { error: 'Preencha os dois fatores (Polinômio A e Polinômio B).' };
  }
  try {
    const termsA = mapToSortedTerms(termsToMap(parseRawTerms(polyAInput)));
    const termsB = mapToSortedTerms(termsToMap(parseRawTerms(polyBInput)));

    const vars = new Set(
      [...termsA, ...termsB].map((t) => t.variable).filter((v) => v.length > 0)
    );
    if (vars.size > 1) {
      return {
        error: `Use a mesma variável nos dois fatores (encontradas: ${Array.from(vars).join(', ')}).`,
      };
    }

    const partials: MultiplyPartialTerm[] = [];
    for (const a of termsA) {
      for (const b of termsB) {
        const variable = a.variable || b.variable;
        const exp = a.exp + b.exp;
        partials.push({
          fromA: a,
          fromB: b,
          product: {
            coeff: a.coeff * b.coeff,
            variable: exp === 0 ? '' : variable,
            exp,
          },
        });
      }
    }

    const rawProducts = partials.map((p) => p.product);
    const families = groupTermsByFamily(rawProducts);
    const resultTerms = mapToSortedTerms(termsToMap(rawProducts));

    return {
      solution: {
        polyAText: polyAInput.trim(),
        polyBText: polyBInput.trim(),
        partials,
        families,
        resultTerms,
        formattedResult: formatPolyTermsPlain(resultTerms, true),
      },
    };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : 'Erro ao multiplicar os polinômios.',
    };
  }
}

// ============================================================
// MÓDULO 4: DIVISÃO DE POLINÔMIOS
// ============================================================

function parseSingleVarPoly(raw: string, variable: string): Map<number, number> {
  const map = new Map<number, number>();
  const terms = parseRawTerms(raw);
  for (const t of terms) {
    if (t.variable && t.variable !== variable) {
      throw new Error(`Use a mesma variável '${variable}' no dividendo e no divisor.`);
    }
    map.set(t.exp, (map.get(t.exp) || 0) + t.coeff);
  }
  return map;
}

function singleVarMapToTerms(map: Map<number, number>, variable: string): PolyTerm[] {
  const exps = Array.from(map.keys()).sort((a, b) => b - a);
  const terms: PolyTerm[] = [];
  for (const exp of exps) {
    const coeff = map.get(exp) || 0;
    if (Math.abs(coeff) < EPSILON) continue;
    terms.push({ coeff, variable: exp === 0 ? '' : variable, exp });
  }
  return terms;
}

function getDegree(p: Map<number, number>): number {
  const active = Array.from(p.keys()).filter((k) => Math.abs(p.get(k) || 0) >= EPSILON);
  if (active.length === 0) return -Infinity;
  return Math.max(...active);
}

function mulSingle(p1: Map<number, number>, p2: Map<number, number>): Map<number, number> {
  const r = new Map<number, number>();
  for (const [e1, c1] of p1.entries()) {
    for (const [e2, c2] of p2.entries()) {
      r.set(e1 + e2, (r.get(e1 + e2) || 0) + c1 * c2);
    }
  }
  return r;
}

function subSingle(p1: Map<number, number>, p2: Map<number, number>): Map<number, number> {
  const r = new Map(p1);
  for (const [e, c] of p2.entries()) {
    r.set(e, (r.get(e) || 0) - c);
  }
  return r;
}

function addSingle(p1: Map<number, number>, p2: Map<number, number>): Map<number, number> {
  const r = new Map(p1);
  for (const [e, c] of p2.entries()) {
    r.set(e, (r.get(e) || 0) + c);
  }
  return r;
}

export function generatePolynomialDivisionExample(): {
  dividend: string;
  divisor: string;
} {
  const v = ['x', 'a', 'y'][Math.floor(Math.random() * 3)];
  const dMap = new Map<number, number>();
  dMap.set(1, 1);
  let d0 = 0;
  do {
    d0 = getRandomInt(-4, 4);
  } while (d0 === 0);
  dMap.set(0, d0);

  const qMap = new Map<number, number>();
  let q1 = 0;
  let q0 = 0;
  do {
    q1 = getRandomInt(1, 4);
  } while (q1 === 0);
  do {
    q0 = getRandomInt(-5, 5);
  } while (q0 === 0);
  qMap.set(1, q1);
  qMap.set(0, q0);

  const rMap = new Map<number, number>([[0, Math.random() > 0.5 ? 0 : getRandomInt(-4, 4)]]);
  const pMap = addSingle(mulSingle(dMap, qMap), rMap);

  return {
    dividend: formatPolyTermsPlain(singleVarMapToTerms(pMap, v), true).replace(/−/g, '-'),
    divisor: formatPolyTermsPlain(singleVarMapToTerms(dMap, v), true).replace(/−/g, '-'),
  };
}

export function solvePolynomialDivision(
  dividendInput: string,
  divisorInput: string
): { solution?: PolyDivisionSolution; error?: string } {
  if (!dividendInput.trim() || !divisorInput.trim()) {
    return { error: 'Preencha o dividendo P(x) e o divisor D(x).' };
  }
  const combined = dividendInput + divisorInput;
  const variable = (combined.match(/[a-zA-Z]/) || ['x'])[0];

  try {
    const dividend = parseSingleVarPoly(dividendInput, variable);
    const divisor = parseSingleVarPoly(divisorInput, variable);
    if (getDegree(divisor) < 0) {
      return { error: 'O divisor D(x) não pode ser zero.' };
    }

    const quotient = new Map<number, number>();
    let remainder = new Map<number, number>(dividend);
    const iterations: LongDivisionIteration[] = [];
    let safety = 0;

    while (getDegree(remainder) >= getDegree(divisor) && safety < 20) {
      const degR = getDegree(remainder);
      const degD = getDegree(divisor);
      const coeffR = remainder.get(degR) || 0;
      const coeffD = divisor.get(degD) || 0;

      const newExp = degR - degD;
      const newCoeff = coeffR / coeffD;
      quotient.set(newExp, (quotient.get(newExp) || 0) + newCoeff);

      const toSubtract = mulSingle(new Map([[newExp, newCoeff]]), divisor);
      remainder = subSingle(remainder, toSubtract);

      iterations.push({
        subtractTerms: singleVarMapToTerms(toSubtract, variable),
        remainderTerms: singleVarMapToTerms(remainder, variable),
      });
      safety++;
    }

    const quotientTerms = singleVarMapToTerms(quotient, variable);
    const remainderTerms = singleVarMapToTerms(remainder, variable);
    const isExact = getDegree(remainder) < 0;

    const trace: LongDivisionTrace = {
      dividendTerms: singleVarMapToTerms(dividend, variable),
      divisorTerms: singleVarMapToTerms(divisor, variable),
      quotientTerms,
      remainderTerms,
      iterations,
    };

    const formattedResult = isExact
      ? `Q(${variable}) = ${formatPolyTermsPlain(quotientTerms, true)} (divisão exata)`
      : `Q(${variable}) = ${formatPolyTermsPlain(quotientTerms, true)}; R(${variable}) = ${formatPolyTermsPlain(remainderTerms, true)}`;

    return {
      solution: {
        dividendText: dividendInput.trim(),
        divisorText: divisorInput.trim(),
        variable,
        trace,
        quotientTerms,
        remainderTerms,
        isExact,
        formattedResult,
      },
    };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : 'Não foi possível dividir os polinômios.',
    };
  }
}

// ============================================================
// DIAGNÓSTICO DE DESVIOS DE ROTA (SCAFFOLDING COGNITIVO + AFETIVO)
// ============================================================

export function diagnosePolynomialError(
  studentInput: string,
  expectedPoly: string,
  context: {
    operation: 'like-terms' | 'add' | 'sub' | 'mul' | 'div';
    polyA?: string;
    polyB?: string;
  }
): ErrorDiagnosis {
  let studentTerms: PolyTerm[];
  let expectedTerms: PolyTerm[];

  try {
    studentTerms = mapToSortedTerms(termsToMap(parseRawTerms(studentInput)));
    expectedTerms = mapToSortedTerms(termsToMap(parseRawTerms(expectedPoly)));
  } catch {
    return {
      category: 'sintaxe_invalida',
      title: 'Atenção à escrita da expressão',
      cognitiveMessage:
        'Não consegui ler a expressão digitada. Confira se usou letras e expoentes no formato 3x² + 2x − 5 (você pode usar o teclado algébrico logo abaixo).',
      affectiveMessage:
        'Sem problema — ajustar a digitação é o primeiro passo. Tente novamente com calma!',
    };
  }

  const studentKeys = new Set(studentTerms.map(getTermFamilyKey));
  const expectedKeys = new Set(expectedTerms.map(getTermFamilyKey));
  const studentMap = termsToMap(studentTerms);
  const expectedMap = termsToMap(expectedTerms);

  // 1. Check subtraction sign error: did student ADD B instead of SUBTRACT B?
  if (context.operation === 'sub' && context.polyA && context.polyB) {
    const added = solvePolynomialAddSub(context.polyA, context.polyB, '+');
    if (added.solution && arePolynomialsEquivalent(studentInput, added.solution.formattedResult)) {
      return {
        category: 'erro_sinal_subtracao',
        title: 'Desvio de rota: jogo de sinais na subtração',
        cognitiveMessage:
          'Parece que os termos do segundo polinômio foram somados em vez de subtraídos. Lembre-se de que o sinal de menos (−) antes dos parênteses inverte o sinal de todos os termos lá dentro.',
        affectiveMessage:
          'Esse é um dos pontos mais comuns no 8º ano — você já fez o agrupamento certo, agora basta revisar os sinais do 2º parêntese!',
      };
    }

    // Did student invert ONLY the first term of B?
    try {
      const termsA = mapToSortedTerms(termsToMap(parseRawTerms(context.polyA)));
      const termsB = mapToSortedTerms(termsToMap(parseRawTerms(context.polyB)));
      const onlyFirstInverted = termsB.map((t, idx) => ({
        ...t,
        coeff: idx === 0 ? -t.coeff : t.coeff,
      }));
      const partialWrong = formatPolyTermsPlain(
        mapToSortedTerms(termsToMap([...termsA, ...onlyFirstInverted])),
        false
      );
      if (arePolynomialsEquivalent(studentInput, partialWrong)) {
        return {
          category: 'erro_sinal_subtracao',
          title: 'Desvio de rota: sinal aplicado só ao 1º termo',
          cognitiveMessage:
            'Você inverteu o sinal do primeiro termo do segundo parêntese, mas manteve os outros! O sinal de menos (−) vale para TODOS os termos dentro do segundo parêntese.',
          affectiveMessage:
            'Você está muito perto! Refaça apenas a troca de sinais do segundo polinômio no caderno.',
        };
      }
    } catch {
      // ignore fallback
    }
  }

  // 2. Check fusing non-like terms (Kieran 2004: answer-oriented closure error!)
  if (
    (context.operation === 'like-terms' ||
      context.operation === 'add' ||
      context.operation === 'sub') &&
    studentTerms.length < expectedTerms.length
  ) {
    const sumStudentCoeffs = studentTerms.reduce((acc, t) => acc + t.coeff, 0);
    const sumExpectedCoeffs = expectedTerms.reduce((acc, t) => acc + t.coeff, 0);
    if (Math.abs(sumStudentCoeffs - sumExpectedCoeffs) < 1e-4) {
      return {
        category: 'fusao_nao_semelhantes',
        title: 'Desvio de rota: fusão de termos não semelhantes',
        cognitiveMessage:
          'Você juntou termos de famílias diferentes em um único termo! Na álgebra, a resposta pode permanecer como uma expressão aberta (ex.: x² e x não se fundem porque têm expoentes diferentes).',
        affectiveMessage:
          'Excelente tentativa — é natural buscar um único número como na aritmética, mas aqui deixar os grupos separados é justamente o correto!',
      };
    }
  }

  // 3. Check adding exponents during addition/subtraction (e.g., 2x² + 3x² -> 5x⁴)
  if (
    context.operation === 'like-terms' ||
    context.operation === 'add' ||
    context.operation === 'sub'
  ) {
    const maxExpectedExp = Math.max(0, ...expectedTerms.map((t) => t.exp));
    const maxStudentExp = Math.max(0, ...studentTerms.map((t) => t.exp));
    if (maxStudentExp > maxExpectedExp) {
      return {
        category: 'soma_expoentes_adicao',
        title: 'Desvio de rota: alteração de expoentes na adição/subtração',
        cognitiveMessage:
          'Na soma e na subtração de polinômios, operamos apenas os coeficientes e REPETIMOS a parte literal (letra e expoente não mudam). Somar expoentes só acontece na multiplicação!',
        affectiveMessage:
          'Você já sabe diferenciar as operações — mantenha os expoentes originais de cada família e tente novamente.',
      };
    }
  }

  // 4. Multiplication-specific checks
  if (context.operation === 'mul') {
    const maxExpectedExp = Math.max(0, ...expectedTerms.map((t) => t.exp));
    const maxStudentExp = Math.max(0, ...studentTerms.map((t) => t.exp));
    if (maxStudentExp < maxExpectedExp) {
      return {
        category: 'erro_expoente_multiplicacao',
        title: 'Desvio de rota: expoentes na multiplicação',
        cognitiveMessage:
          'Ao multiplicar potências de mesma base (como x · x ou x · x²), somamos os expoentes (x¹ · x¹ = x²). Revise o grau do termo de maior expoente no caderno.',
        affectiveMessage:
          'Bom avanço na distributiva! Só falta atualizar a soma dos expoentes nas letras multiplicadas.',
      };
    }

    if (studentTerms.length < expectedTerms.length) {
      return {
        category: 'distributiva_incompleta',
        title: 'Desvio de rota: distributiva incompleta',
        cognitiveMessage:
          'Verifique se cada termo do primeiro fator multiplicou TODOS os termos do segundo fator antes de reduzir os termos semelhantes.',
        affectiveMessage:
          'Você está no caminho certo — risque no caderno cada par multiplicado para não esquecer nenhum termo.',
      };
    }
  }

  // 5. Division-specific checks (monomial & long division bracket)
  if (context.operation === 'div') {
    const maxExpectedExp = Math.max(0, ...expectedTerms.map((t) => t.exp));
    const maxStudentExp = Math.max(0, ...studentTerms.map((t) => t.exp));
    if (maxStudentExp !== maxExpectedExp) {
      return {
        category: 'erro_expoente_divisao',
        title: 'Desvio de rota: expoentes na divisão',
        cognitiveMessage:
          'Na divisão de potências de mesma base, subtraímos o expoente do divisor do expoente do dividendo (ex.: x³ ÷ x¹ = x²). Revise o grau do quociente no caderno.',
        affectiveMessage:
          'Bom esforço na divisão — conferir a subtração dos expoentes costuma destravar o restante da conta!',
      };
    }

    const sameStructureDiv =
      studentKeys.size === expectedKeys.size &&
      Array.from(studentKeys).every((k) => expectedKeys.has(k));

    if (sameStructureDiv) {
      let isLongDivision = false;
      if (context.polyB) {
        try {
          isLongDivision = parseRawTerms(context.polyB).length > 1;
        } catch {
          isLongDivision = false;
        }
      }
      const hasOppositeSign = Array.from(expectedKeys).some((k) => {
        const sc = studentMap.get(k) || 0;
        const ec = expectedMap.get(k) || 0;
        return Math.abs(sc - ec) > 1e-4 && Math.abs(sc + ec) < 1e-4;
      });
      if (isLongDivision || hasOppositeSign) {
        return {
          category: 'erro_sinal_chave_divisao',
          title: isLongDivision
            ? 'Desvio de rota: sinal ao subtrair na chave'
            : 'Desvio de rota: jogo de sinais na divisão',
          cognitiveMessage: isLongDivision
            ? 'Os expoentes estão certos! Revise o jogo de sinais ao multiplicar o termo do quociente pelo divisor e inverter o sinal para subtrair na chave.'
            : 'Os expoentes estão corretos! Confira apenas a regra de sinais entre os coeficientes ao dividir cada termo.',
          affectiveMessage:
            'Você acertou a estrutura do quociente — basta revisar os sinais no caderno para chegar lá!',
        };
      }
    }
  }

  // 6. Same literal structure, arithmetic/sign slip on coefficients
  const sameStructure =
    studentKeys.size === expectedKeys.size &&
    Array.from(studentKeys).every((k) => expectedKeys.has(k));

  if (sameStructure) {
    const diffKeys = Array.from(expectedKeys).filter(
      (k) => Math.abs((studentMap.get(k) || 0) - (expectedMap.get(k) || 0)) > 1e-4
    );
    const sampleLabel = diffKeys[0] ? getFamilyDisplayLabel(diffKeys[0]).toLowerCase() : 'termos';
    return {
      category: 'erro_aritmetico_coeficiente',
      title: 'Estrutura algébrica certa — revise os coeficientes',
      cognitiveMessage: `Você organizou corretamente as famílias literais! Houve apenas uma diferença numérica ou de sinal nos ${sampleLabel}.`,
      affectiveMessage:
        'Ótimo raciocínio algébrico! Falta só conferir essa conta de sinais no caderno para fechar com 100%.',
    };
  }

  // General cognitive + affective fallback
  const fallbackCategory: ErrorCategory =
    context.operation === 'mul'
      ? 'distributiva_incompleta'
      : 'erro_aritmetico_coeficiente';

  return {
    category: fallbackCategory,
    title: 'Ainda não confere — revise o percurso no caderno',
    cognitiveMessage:
      'Confira cada família de termos semelhantes (mesma letra e mesmo expoente) e verifique os sinais antes de reduzir.',
    affectiveMessage:
      'Errar faz parte da construção do pensamento algébrico. Revise o passo no papel ou use o apoio disponível!',
  };
}

export const ERROR_CATEGORY_LABELS: Record<ErrorCategory, string> = {
  nenhum: 'Sem desvios',
  fusao_nao_semelhantes: 'Fusão de termos não semelhantes',
  soma_expoentes_adicao: 'Soma indevida de expoentes',
  erro_sinal_subtracao: 'Jogo de sinais na subtração',
  erro_expoente_multiplicacao: 'Expoente na multiplicação',
  distributiva_incompleta: 'Distributiva incompleta',
  erro_expoente_divisao: 'Expoente na divisão',
  erro_sinal_chave_divisao: 'Sinal na divisão / método da chave',
  erro_aritmetico_coeficiente: 'Cálculo de coeficiente/sinal',
  sintaxe_invalida: 'Digitação/sintaxe',
};
