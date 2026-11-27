export const ESTADOS_ESTOQUE = {
  NORMAL: 'NORMAL',
  ESTOQUE_BAIXO: 'ESTOQUE_BAIXO',
  SEM_ESTOQUE: 'SEM_ESTOQUE',
};

/**
 * Normaliza um valor opcional de estoque mínimo em gramas.
 * Retorna null quando não configurado e lança erro se for inválido ou negativo.
 */
export function normalizarEstoqueMinimo(valor) {
  if (valor === undefined || valor === null || valor === '') {
    return null;
  }

  const numero = Number(valor);
  if (!Number.isFinite(numero) || numero < 0) {
    const error = new Error('O estoque mínimo deve ser um número maior ou igual a zero.');
    error.status = 400;
    throw error;
  }

  return numero;
}

/**
 * Avalia a situação de estoque de um filamento com base no estoque atual
 * e no estoque mínimo configurado individualmente.
 */
export function avaliarEstoqueFilamento(filamento) {
  const estoqueAtual = Number(filamento?.estoque_gramas ?? filamento?.peso_total_g ?? 0);
  const rawMin = filamento?.estoque_minimo_g;
  const estoqueMinimo =
    rawMin !== undefined && rawMin !== null && rawMin !== '' && Number.isFinite(Number(rawMin))
      ? Number(rawMin)
      : null;

  if (estoqueAtual <= 0) {
    return {
      estoque_atual_g: estoqueAtual,
      estoque_minimo_g: estoqueMinimo,
      situacao_estoque: ESTADOS_ESTOQUE.SEM_ESTOQUE,
      sem_estoque: true,
      estoque_baixo: true,
      precisa_reposicao: true,
    };
  }

  if (estoqueMinimo !== null && estoqueAtual <= estoqueMinimo) {
    return {
      estoque_atual_g: estoqueAtual,
      estoque_minimo_g: estoqueMinimo,
      situacao_estoque: ESTADOS_ESTOQUE.ESTOQUE_BAIXO,
      sem_estoque: false,
      estoque_baixo: true,
      precisa_reposicao: true,
    };
  }

  return {
    estoque_atual_g: estoqueAtual,
    estoque_minimo_g: estoqueMinimo,
    situacao_estoque: ESTADOS_ESTOQUE.NORMAL,
    sem_estoque: false,
    estoque_baixo: false,
    precisa_reposicao: false,
  };
}
