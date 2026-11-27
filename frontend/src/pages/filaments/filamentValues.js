export const STOCK_STATUS = {
  NORMAL: 'NORMAL',
  ESTOQUE_BAIXO: 'ESTOQUE_BAIXO',
  SEM_ESTOQUE: 'SEM_ESTOQUE',
};

export const pricePerKg = f => f.preco_kg ?? (f.preco_pago != null && f.peso_total_g > 0 ? f.preco_pago * 1000 / f.peso_total_g : null);
export const costPerGram = f => pricePerKg(f) != null ? pricePerKg(f) / 1000 : f.custo_por_grama;

export const formatGrams = (value) =>
  `${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }).format(Number(value) || 0)} g`;

export function evaluateFilamentStock(filament = {}) {
  const currentStock = Number(filament.estoque_gramas ?? filament.peso_total_g ?? 0);
  const rawMin = filament.estoque_minimo_g;
  const minStock =
    rawMin !== undefined && rawMin !== null && rawMin !== '' && Number.isFinite(Number(rawMin))
      ? Number(rawMin)
      : null;

  if (currentStock <= 0) {
    return {
      currentStock,
      minStock,
      code: STOCK_STATUS.SEM_ESTOQUE,
      outOfStock: true,
      lowStock: true,
      needsRestock: true,
    };
  }

  if (minStock !== null && currentStock <= minStock) {
    return {
      currentStock,
      minStock,
      code: STOCK_STATUS.ESTOQUE_BAIXO,
      outOfStock: false,
      lowStock: true,
      needsRestock: true,
    };
  }

  return {
    currentStock,
    minStock,
    code: STOCK_STATUS.NORMAL,
    outOfStock: false,
    lowStock: false,
    needsRestock: false,
  };
}

const STATUS_META = {
  [STOCK_STATUS.SEM_ESTOQUE]: { label: 'Sem estoque', tone: 'red' },
  [STOCK_STATUS.ESTOQUE_BAIXO]: { label: 'Estoque baixo', tone: 'amber' },
  [STOCK_STATUS.NORMAL]: { label: 'Normal', tone: 'green' },
};

export function getStockStatusMeta(filament = {}) {
  const evaluation = evaluateFilamentStock(filament);
  const meta = STATUS_META[evaluation.code] || STATUS_META[STOCK_STATUS.NORMAL];
  return { ...evaluation, ...meta };
}

export function filterFilamentsList(filamentos = [], { filtroCampo = 'nome', filtroValor = '', filtroSituacao = 'TODOS' } = {}) {
  const query = String(filtroValor || '').trim().toLowerCase();
  return filamentos.filter((f) => {
    const status = evaluateFilamentStock(f);
    if (filtroSituacao === 'REPOSICAO' && !status.needsRestock) return false;
    if (filtroSituacao === STOCK_STATUS.ESTOQUE_BAIXO && status.code !== STOCK_STATUS.ESTOQUE_BAIXO) return false;
    if (filtroSituacao === STOCK_STATUS.SEM_ESTOQUE && status.code !== STOCK_STATUS.SEM_ESTOQUE) return false;
    if (filtroSituacao === STOCK_STATUS.NORMAL && status.code !== STOCK_STATUS.NORMAL) return false;

    if (!query) return true;
    if (filtroCampo === 'nome') return f.nome?.toLowerCase().includes(query);
    if (filtroCampo === 'material') return f.tipo_polimero?.toLowerCase().includes(query);
    return true;
  });
}

