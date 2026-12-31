import { POLYNOMIAL_EXERCISES } from './polynomialExercises';
import { ERROR_CATEGORY_LABELS } from '../utils/polyEngine';
import type { ErrorCategory, PolyModuleId, SessionRecord } from '../types';

const MODULE_NAMES: Record<PolyModuleId, string> = {
  'like-terms': 'Módulo 1 — Termos Semelhantes e Expressões Abertas',
  'add-sub': 'Módulo 2 — Adição e Subtração de Polinômios',
  multiply: 'Módulo 3 — Multiplicação de Polinômios',
  division: 'Módulo 4 — Divisão de Polinômios (Monômio → Método da Chave)',
};

function formatDatePtBr(date = new Date()): string {
  return date.toLocaleString('pt-BR', {
    dateStyle: 'long',
    timeStyle: 'short',
  });
}

function renderPromptPlain(tokens: (typeof POLYNOMIAL_EXERCISES)[number]['promptTokens']): string {
  return tokens
    .map((t) => {
      if (t.type === 'text') return t.value;
      if (t.type === 'sup') return `${t.base}^${t.exp}`;
      return `(${t.num}/${t.den})`;
    })
    .join('');
}

export function buildFullResearchDocument(
  customNote: string,
  sessionRecords: SessionRecord[]
): string {
  const lines: string[] = [];

  lines.push('DESENVOLVIMENTO DA CENTRAL DE EXERCÍCIOS (CDE)');
  lines.push('Diário Técnico-Pedagógico para Dissertação de Mestrado (PPGE/Unimontes)');
  lines.push(`Última atualização gerada pela plataforma: ${formatDatePtBr()}`);
  lines.push('');

  lines.push('1. CONTEXTO, RECORTES E PROPÓSITO');
  lines.push(
    '- Título da pesquisa: Scaffolding Digital à luz do pensamento algébrico na aprendizagem de operações com polinômios no 8º ano do Ensino Fundamental.'
  );
  lines.push(
    '- Público-alvo: estudantes do 8º ano do Ensino Fundamental Anos Finais (EFAF) da rede pública estadual de Montes Claros (MG).'
  );
  lines.push(
    '- Recorte matemático: operações com polinômios (BNCC/CRMG), evitando sobrecarga cognitiva e preservando o foco empírico dos Artigos 2 (teórico-descritivo) e 3 (empírico/estudo de caso).'
  );
  lines.push(
    '- Distribuição técnica: Aplicativo Web Progressivo (PWA) instalável em celulares, tablets e notebooks, com funcionamento offline após o primeiro acesso.'
  );
  lines.push('');

  lines.push('2. FUNDAMENTAÇÃO TEÓRICA INCORPORADA À ARQUITETURA');
  lines.push(
    '- Pensamento Algébrico e Expressões Abertas (Kaput, 1995; Lins e Gimenez, 2001; Kieran, 2004; Radford, 2010): a CDE suspende a busca aritmética por fechamento numérico imediato, explicita que termos não semelhantes não se fundem e emprega figuras geométricas vetoriais (perímetro, comparação de terrenos, modelo de área particionado) como mediação semiótica.'
  );
  lines.push(
    '- Pensamento Algorítmico (BNCC, 2018): sequenciamento finito e ordenado em cada operação (montagem, jogo de sinais, agrupamento por famílias, redução; distributiva completa; divisão por monômio evoluindo para o método da chave).'
  );
  lines.push(
    '- Zona de Desenvolvimento Proximal e Esvanecimento (Vygotsky, 1998; Wood, Bruner e Ross, 1976): a ferramenta atua como suporte temporário e ajustável, sem revelar a resposta final pronta durante a tarefa e reduzindo os auxílios em três níveis explícitos.'
  );
  lines.push(
    '- Três Eixos do Scaffolding Digital (Yelland e Masters, 2007): Cognitivo (diagnóstico automático de desvios de rota + dicas progressivas com checkpoints), Técnico (teclado algébrico integrado para expoentes e sinais em dispositivos móveis) e Afetivo (feedback não punitivo, autoavaliação de autonomia pós-tarefa e persistência do progresso).'
  );
  lines.push(
    '- Teoria da Carga Cognitiva e Usabilidade (Sweller, 2011; Nielsen, 1994): interface limpa em três zonas, alto contraste, marcadores visuais combinando forma (●, ▲, ■) e cor para acessibilidade e foco total em uma tarefa por vez.'
  );
  lines.push('');

  lines.push('3. ARQUITETURA DE ESVANECIMENTO (FADING) E SUPORTE CONTINGENTE');
  lines.push(
    '- Nível 1 (Andaime Completo): oferece 3 exemplos-âncora controlados por módulo (além de entrada livre do caderno), conduzindo decisões conceituais passo a passo sem antecipar o resultado final.'
  );
  lines.push(
    '- Nível 2 (Andaime Parcial): tarefas no caderno acompanhadas de dicas graduais (folha pautada), checkpoints intermediários obrigatórios, botão "Já sei! Voltar ao problema" e diagramas geométricos que reagem às dicas. Ao acertar de primeira sem dicas, o sistema sugere avançar para o Nível 3.'
  );
  lines.push(
    '- Nível 3 (Resolução Autônoma): esvanecimento completo (sem botão de dicas e com figuras limpas sem destaques). Se o estudante acumular 2 ou mais desvios seguidos no mesmo desafio, o sistema oferece uma ponte contingente de retorno ao Nível 2.'
  );
  lines.push('');

  lines.push('4. TAXONOMIA AUTOMÁTICA DE DESVIOS DE ROTA (MONITORAMENTO)');
  (Object.keys(ERROR_CATEGORY_LABELS) as ErrorCategory[])
    .filter((k) => k !== 'nenhum')
    .forEach((key) => {
      lines.push(`- ${key}: ${ERROR_CATEGORY_LABELS[key]}`);
    });
  lines.push('');

  lines.push('5. INVENTÁRIO ATUAL DE TAREFAS POR MÓDULO');
  const modules: PolyModuleId[] = ['like-terms', 'add-sub', 'multiply', 'division'];
  for (const mod of modules) {
    lines.push('');
    lines.push(MODULE_NAMES[mod]);
    const modExercises = POLYNOMIAL_EXERCISES.filter((e) => e.module === mod);
    for (const ex of modExercises) {
      const lvl = ex.level === 'level-2' ? 'Nível 2 (Parcial)' : 'Nível 3 (Autônomo)';
      const visualTag = ex.diagram ? ' [Com figura geométrica interativa]' : '';
      lines.push(`  • [${lvl}] ${ex.title}${visualTag}`);
      lines.push(`    Enunciado: ${renderPromptPlain(ex.promptTokens)}`);
      lines.push(`    Foco pedagógico: ${ex.skillFocus}`);
      lines.push(`    Resposta esperada: ${ex.displayAnswer}`);
    }
  }
  lines.push('');

  lines.push('6. HISTÓRICO DE ITERAÇÕES E DECISÕES DE DESIGN DA CDE');
  lines.push(
    '- Versão 1 (Protótipo inicial): estrutura geral de matemática básica com equações, frações e polinômios + empacotamento PWA offline.'
  );
  lines.push(
    '- Versão 2 (Alinhamento ao recorte da dissertação): remoção de conteúdos fora do recorte para evitar sobrecarga cognitiva; foco exclusivo nos 4 módulos de polinômios (8º ano); eliminação de spoilers de resposta no Nível 1; criação dos 3 níveis explícitos de fading, teclado algébrico, diagnóstico automático de desvios e código anônimo do participante.'
  );
  lines.push(
    '- Versão 3 (Mediação semiótica e contingência): inclusão de problemas contextualizados com figuras geométricas SVG interativas (perímetro, comparação de cercados, modelo de área particionado na multiplicação e dimensão desconhecida na divisão); calibração da divisão (polinômio ÷ monômio evoluindo para método da chave); exemplos-âncora fixos no Nível 1; suporte contingente bidirecional (Nível 2 ↔ Nível 3); persistência do progresso visual; separação entre Visão do Estudante e Área do Professor com sincronização no Google Docs.'
  );
  lines.push(
    '- Versão 4 (Rigor de coleta, acessibilidade, fidelidade visual e justificativas qualitativas): registro de tentativas não concluídas (evitando viés de sobrevivência), respostas incorretas literais e transições contingentes (oferta/aceite N2 ↔ N3); duas novas categorias diagnósticas exclusivas para Divisão (expoente na divisão e sinal na divisão/método da chave); correção do indicador de dicas realmente exibidas e separação de etapas certas de 1ª no Nível 1; correção da Etapa 3 da divisão por monômio (estratégia termo a termo); ocultação do código padrão na tela de bloqueio + Modo Coleta em sala (código obrigatório e pausa na entrada livre do Nível 1); recomendação não bloqueante de avanço ao Nível 3 após 3/4 (75%) no Nível 2; acessibilidade (aria-live, foco entre etapas e movimento reduzido); perguntas abertas estratégicas opcionais com colunas próprias no CSV para subsidiar a Análise Temática; remoção de todos os placeholders que antecipavam respostas (16 no Nível 2 e 3 em checkpoints); e ajuste proporcional das figuras geométricas (trapézio não isósceles, quadrilátero escalonado, cercados comparados, modelo de área em escala uniforme e nota explícita de esquema nos retângulos de divisão).'
  );
  lines.push(
    '- Versão 5 (Orquestração docente em nuvem e progressão contingente): integração com Cloud Firestore para sincronização em tempo real dos códigos anônimos conectados, dos registros de sessão e das configurações de sala; nova aba "Turma e Liberações" na Área do Professor (autenticação Google restrita ao pesquisador) com chave remota do Modo Coleta e liberação de módulos (M1–M4) tanto globalmente quanto individualmente por código anônimo; e progressão contingente no Modo Coleta (navegação de retorno sempre livre; N1 → N2 liberado após concluir ao menos 1 exemplo-âncora no Nível 1; N2 → N3 ou salto N1 → N3 liberado após 75% do Nível 2 ou aprovação na Verificação Rápida sem dicas com justificativa escrita de 1 frase, registrada automaticamente no banco e no CSV).'
  );
  lines.push(
    '- Versão 6 (Usabilidade em teste-piloto familiar, redução de carga cognitiva e eixo afetivo): separação da identificação em tela inicial dedicada (evitando que estudantes rolem diretamente para os módulos sem conectar o apelido de pesquisa), com opção de trocar apelido na barra superior; linguagem acolhedora voltada ao 8º ano ("Fala, lenda! 🫡" e orientação explícita sem acento e sem emoji, com validação clara); e ocultação de jargões teóricos da interface discente (substituindo "Andaime Completo/Parcial", "Esvanecimento" e "Exemplos-âncora" por "Nível 1 · Passo a Passo", "Nível 2 · Com Dicas", "Nível 3 · Desafio Solo" e "Exemplo 1/2/3"), mantendo os termos teóricos preservados apenas na Área do Professor e no CSV de pesquisa.'
  );
  lines.push('');

  lines.push('7. RESUMO DOS REGISTROS LOCAIS DESTE DISPOSITIVO');
  lines.push(`- Total de registros na sessão local: ${sessionRecords.length}`);
  if (sessionRecords.length > 0) {
    const l3 = sessionRecords.filter((r) => r.fadingLevel === 'level-3').length;
    const auto = sessionRecords.filter((r) => r.affectiveRating === 'autonomo').length;
    lines.push(`- Atividades concluídas no Nível 3 (Autônomo): ${l3}`);
    lines.push(`- Autoavaliações de autonomia ("Consigo fazer sozinho(a)"): ${auto}`);
  }

  if (customNote.trim()) {
    lines.push('');
    lines.push('8. ANOTAÇÃO DO PESQUISADOR NESTA ATUALIZAÇÃO');
    lines.push(customNote.trim());
  }

  lines.push('');
  return lines.join('\n');
}

export function buildAppendUpdateEntry(
  customNote: string,
  sessionRecords: SessionRecord[]
): string {
  const totalExercises = POLYNOMIAL_EXERCISES.length;
  const visualExercises = POLYNOMIAL_EXERCISES.filter((e) => Boolean(e.diagram)).length;
  const lines: string[] = [
    '------------------------------------------------------------',
    `REGISTRO DE EVOLUÇÃO DA CDE — ${formatDatePtBr()}`,
    `- Inventário atual: ${totalExercises} tarefas graduadas nos Níveis 2 e 3 (${visualExercises} com figuras geométricas vetoriais) + 12 exemplos-âncora no Nível 1.`,
    `- Recursos pedagógicos e de coleta ativos (Versão 6): 4 módulos de polinômios (divisão escalonada até o método da chave), 9 categorias diagnósticas de erro, sincronização em tempo real com Cloud Firestore, liberação global e individual de módulos, progressão contingente no Modo Coleta (1 exemplo no N1 → N2; 75% do N2 ou Verificação Rápida com justificativa → N3), tela inicial dedicada ao apelido de pesquisa com tom acolhedor ao 8º ano, redução de carga cognitiva (jargões teóricos ocultos para o estudante e preservados nos registros/CSV), acessibilidade (aria-live + foco), perguntas abertas estratégicas, placeholders neutros e diagramas geométricos proporcionais.`,
    `- Registros locais no dispositivo neste momento: ${sessionRecords.length}.`,
  ];

  if (customNote.trim()) {
    lines.push(`- Observação do pesquisador: ${customNote.trim()}`);
  }

  return lines.join('\n');
}
