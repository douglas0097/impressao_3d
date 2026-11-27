import test from 'node:test';
import assert from 'node:assert/strict';
import Filamento from '../../backend/models/Filamento.js';
import {
  avaliarEstoqueFilamento,
  ESTADOS_ESTOQUE,
  normalizarEstoqueMinimo,
} from '../../backend/utils/estoqueFilamento.js';
import {
  createFilamento,
  updateFilamento,
  getFilamentosAlertas,
} from '../../backend/controllers/filamentoController.js';
import {
  STOCK_STATUS,
  evaluateFilamentStock,
  getStockStatusMeta,
  filterFilamentsList,
} from '../src/pages/filaments/filamentValues.js';

function createRes() {
  return {
    statusCode: 200,
    data: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.data = payload;
      return this;
    },
  };
}

test('avaliarEstoqueFilamento aplica regras de normal, estoque baixo, sem estoque e legado sem mínimo', () => {
  assert.deepEqual(
    avaliarEstoqueFilamento({ estoque_gramas: 300, estoque_minimo_g: 200 }),
    {
      estoque_atual_g: 300,
      estoque_minimo_g: 200,
      situacao_estoque: ESTADOS_ESTOQUE.NORMAL,
      sem_estoque: false,
      estoque_baixo: false,
      precisa_reposicao: false,
    }
  );

  assert.deepEqual(
    avaliarEstoqueFilamento({ estoque_gramas: 200, estoque_minimo_g: 200 }),
    {
      estoque_atual_g: 200,
      estoque_minimo_g: 200,
      situacao_estoque: ESTADOS_ESTOQUE.ESTOQUE_BAIXO,
      sem_estoque: false,
      estoque_baixo: true,
      precisa_reposicao: true,
    }
  );

  assert.deepEqual(
    avaliarEstoqueFilamento({ estoque_gramas: 150, estoque_minimo_g: 200 }),
    {
      estoque_atual_g: 150,
      estoque_minimo_g: 200,
      situacao_estoque: ESTADOS_ESTOQUE.ESTOQUE_BAIXO,
      sem_estoque: false,
      estoque_baixo: true,
      precisa_reposicao: true,
    }
  );

  assert.deepEqual(
    avaliarEstoqueFilamento({ estoque_gramas: 0, estoque_minimo_g: 200 }),
    {
      estoque_atual_g: 0,
      estoque_minimo_g: 200,
      situacao_estoque: ESTADOS_ESTOQUE.SEM_ESTOQUE,
      sem_estoque: true,
      estoque_baixo: true,
      precisa_reposicao: true,
    }
  );

  // Filamento antigo sem estoque mínimo configurado e com saldo > 0 permanece normal
  assert.deepEqual(
    avaliarEstoqueFilamento({ estoque_gramas: 150 }),
    {
      estoque_atual_g: 150,
      estoque_minimo_g: null,
      situacao_estoque: ESTADOS_ESTOQUE.NORMAL,
      sem_estoque: false,
      estoque_baixo: false,
      precisa_reposicao: false,
    }
  );

  // Filamento sem mínimo configurado mas com estoque zerado indica sem estoque
  assert.equal(avaliarEstoqueFilamento({ estoque_gramas: 0 }).situacao_estoque, ESTADOS_ESTOQUE.SEM_ESTOQUE);
});

test('normalizarEstoqueMinimo e schema Filamento rejeitam valores negativos e aceitam remoção', async () => {
  assert.equal(normalizarEstoqueMinimo(undefined), null);
  assert.equal(normalizarEstoqueMinimo(''), null);
  assert.equal(normalizarEstoqueMinimo(null), null);
  assert.equal(normalizarEstoqueMinimo('250'), 250);
  assert.equal(normalizarEstoqueMinimo(0), 0);
  assert.throws(() => normalizarEstoqueMinimo(-1), { status: 400 });

  const valido = new Filamento({ nome: 'PLA Preto', tipo_polimero: 'PLA', estoque_gramas: 150, estoque_minimo_g: 200 });
  await valido.validate();
  assert.equal(valido.situacao_estoque, 'ESTOQUE_BAIXO');
  assert.equal(valido.estoque_baixo, true);
  assert.equal(valido.precisa_reposicao, true);

  const invalido = new Filamento({ nome: 'PLA Preto', tipo_polimero: 'PLA', estoque_gramas: 150, estoque_minimo_g: -10 });
  await assert.rejects(() => invalido.validate());
});

test('createFilamento e updateFilamento persistem, validam e permitem remover estoque_minimo_g', async (t) => {
  let savedPayload = null;
  t.mock.method(Filamento.prototype, 'save', async function () {
    savedPayload = this.toObject();
    return this;
  });

  // Criação com estoque mínimo
  const resCreate = createRes();
  await createFilamento({
    body: {
      nome: 'PLA Preto',
      tipo_polimero: 'PLA',
      peso_total_g: 1000,
      estoque_gramas: 150,
      estoque_minimo_g: 200,
    },
  }, resCreate);
  assert.equal(resCreate.statusCode, 201);
  assert.equal(savedPayload.estoque_minimo_g, 200);
  assert.equal(resCreate.data.situacao_estoque, 'ESTOQUE_BAIXO');

  // Rejeita criação com estoque mínimo negativo
  const resNegative = createRes();
  await createFilamento({
    body: {
      nome: 'PLA Azul',
      tipo_polimero: 'PLA',
      peso_total_g: 1000,
      estoque_minimo_g: -50,
    },
  }, resNegative);
  assert.equal(resNegative.statusCode, 400);

  // Edição para remover estoque mínimo (string vazia ou null)
  let updatedArgs = null;
  t.mock.method(Filamento, 'findByIdAndUpdate', async (id, data, options) => {
    updatedArgs = { id, data, options };
    return new Filamento({ _id: id, nome: 'PLA Preto', tipo_polimero: 'PLA', estoque_gramas: 150, ...data });
  });

  const resRemoveMin = createRes();
  await updateFilamento({ params: { id: 'fil1' }, body: { estoque_minimo_g: '' } }, resRemoveMin);
  assert.equal(resRemoveMin.statusCode, 200);
  assert.equal(updatedArgs.data.estoque_minimo_g, null);
  assert.equal(updatedArgs.options.runValidators, true);
  assert.equal(resRemoveMin.data.situacao_estoque, 'NORMAL');

  // Rejeita edição com estoque mínimo negativo
  const resUpdateNeg = createRes();
  await updateFilamento({ params: { id: 'fil1' }, body: { estoque_minimo_g: -5 } }, resUpdateNeg);
  assert.equal(resUpdateNeg.statusCode, 400);
});

test('getFilamentosAlertas retorna apenas filamentos que precisam de reposição ordenados por criticidade', async (t) => {
  const fakeFilamentos = [
    { _id: '1', nome: 'PLA Verde', tipo_polimero: 'PLA', estoque_gramas: 500, estoque_minimo_g: 200 },
    { _id: '2', nome: 'PLA Preto', tipo_polimero: 'PLA', estoque_gramas: 150, estoque_minimo_g: 200 },
    { _id: '3', nome: 'PETG Branco', tipo_polimero: 'PETG', estoque_gramas: 0, estoque_minimo_g: 100 },
    { _id: '4', nome: 'ABS Cinza (Legado)', tipo_polimero: 'ABS', estoque_gramas: 80 },
    { _id: '5', nome: 'TPU Vermelho', tipo_polimero: 'TPU', estoque_gramas: 200, estoque_minimo_g: 200 },
  ];

  t.mock.method(Filamento, 'find', () => ({
    lean: async () => fakeFilamentos,
  }));

  const res = createRes();
  await getFilamentosAlertas({}, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.data.total, 3);
  assert.equal(res.data.sem_estoque, 1);
  assert.equal(res.data.estoque_baixo, 2);
  assert.deepEqual(
    res.data.filamentos.map((f) => ({ id: f.id, situacao: f.situacao_estoque })),
    [
      { id: '3', situacao: 'SEM_ESTOQUE' },
      { id: '2', situacao: 'ESTOQUE_BAIXO' },
      { id: '5', situacao: 'ESTOQUE_BAIXO' },
    ]
  );
});

test('helpers do frontend avaliam situação de estoque e filtram filamentos para reposição', () => {
  const lista = [
    { _id: '1', nome: 'PLA Preto', tipo_polimero: 'PLA', estoque_gramas: 150, estoque_minimo_g: 200 },
    { _id: '2', nome: 'PETG Azul', tipo_polimero: 'PETG', estoque_gramas: 0, estoque_minimo_g: 100 },
    { _id: '3', nome: 'PLA Branco', tipo_polimero: 'PLA', estoque_gramas: 600, estoque_minimo_g: 200 },
    { _id: '4', nome: 'ABS Legado', tipo_polimero: 'ABS', estoque_gramas: 90 },
  ];

  assert.equal(evaluateFilamentStock(lista[0]).code, STOCK_STATUS.ESTOQUE_BAIXO);
  assert.equal(getStockStatusMeta(lista[0]).label, 'Estoque baixo');
  assert.equal(getStockStatusMeta(lista[1]).label, 'Sem estoque');
  assert.equal(getStockStatusMeta(lista[2]).label, 'Normal');
  assert.equal(getStockStatusMeta(lista[3]).label, 'Normal');

  assert.deepEqual(
    filterFilamentsList(lista, { filtroSituacao: 'REPOSICAO' }).map((f) => f._id),
    ['1', '2']
  );
  assert.deepEqual(
    filterFilamentsList(lista, { filtroSituacao: STOCK_STATUS.SEM_ESTOQUE }).map((f) => f._id),
    ['2']
  );
  assert.deepEqual(
    filterFilamentsList(lista, { filtroSituacao: 'REPOSICAO', filtroCampo: 'material', filtroValor: 'pla' }).map((f) => f._id),
    ['1']
  );
});
