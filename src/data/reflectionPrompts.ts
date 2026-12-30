import type { PolyExercise, PolyModuleId } from '../types';

export const LEVEL_ONE_REFLECTION_PROMPTS: Record<PolyModuleId, string> = {
  'like-terms':
    'Com suas palavras, por que não juntamos x² e x em um único termo?',
  'add-sub':
    'O que acontece com os sinais quando há um sinal de menos (−) antes dos parênteses?',
  multiply:
    'O que muda nos expoentes ao multiplicar letras iguais e depois ao reduzir os termos semelhantes?',
  division:
    'Qual a diferença entre dividir por um monômio e usar o método da chave?',
};

export function getLevelThreeReflectionPrompt(exercise: PolyExercise): string | null {
  if (exercise.level !== 'level-3') return null;

  if (exercise.diagram) {
    switch (exercise.diagram.type) {
      case 'polygon-perimeter':
        return 'Se os lados da figura tivessem outros números, qual regra você continuaria usando para montar o perímetro?';
      case 'two-plots-compare':
        return 'Se as expressões dos dois terrenos mudassem, qual cuidado de sinais você manteria ao compará-los?';
      case 'area-model':
        return 'Como o desenho da área dividida ajuda a lembrar todos os produtos da distributiva?';
      case 'missing-side-area':
        return 'Se a área total mudasse, qual primeiro passo você repetiria para descobrir o lado desconhecido?';
    }
  }

  return null;
}
