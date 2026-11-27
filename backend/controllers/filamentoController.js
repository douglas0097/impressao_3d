import Filamento from '../models/Filamento.js';
import { avaliarEstoqueFilamento, normalizarEstoqueMinimo } from '../utils/estoqueFilamento.js';

export const getFilamentos = async (req, res) => {
  try {
    const filamentos = await Filamento.find();
    res.json(filamentos);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getFilamentosAlertas = async (req, res) => {
  try {
    const filamentos = await Filamento.find().lean();
    const alertas = filamentos
      .map((f) => {
        const avaliacao = avaliarEstoqueFilamento(f);
        return {
          _id: f._id,
          id: String(f._id),
          nome: f.nome,
          marca: f.marca || '',
          tipo_polimero: f.tipo_polimero,
          cor: f.cor || '',
          peso_total_g: f.peso_total_g ?? null,
          estoque_gramas: avaliacao.estoque_atual_g,
          estoque_minimo_g: avaliacao.estoque_minimo_g,
          situacao_estoque: avaliacao.situacao_estoque,
          sem_estoque: avaliacao.sem_estoque,
          estoque_baixo: avaliacao.estoque_baixo,
          precisa_reposicao: avaliacao.precisa_reposicao,
        };
      })
      .filter((f) => f.precisa_reposicao)
      .sort((a, b) => Number(b.sem_estoque) - Number(a.sem_estoque) || a.estoque_gramas - b.estoque_gramas);

    res.json({
      total: alertas.length,
      sem_estoque: alertas.filter((f) => f.sem_estoque).length,
      estoque_baixo: alertas.filter((f) => !f.sem_estoque && f.estoque_baixo).length,
      filamentos: alertas,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createFilamento = async (req, res) => {
  try {
    const data = { ...req.body };
    if (data.estoque_gramas === undefined) {
      data.estoque_gramas = data.peso_total_g;
    }
    data.estoque_minimo_g = normalizarEstoqueMinimo(data.estoque_minimo_g);
    const filamento = new Filamento(data);
    const saved = await filamento.save();
    res.status(201).json(saved);
  } catch (error) {
    res.status(error.status || 400).json({ message: error.message });
  }
};

export const updateFilamento = async (req, res) => {
  try {
    const data = { ...req.body };
    if ('estoque_minimo_g' in data) {
      data.estoque_minimo_g = normalizarEstoqueMinimo(data.estoque_minimo_g);
    }
    const filamento = await Filamento.findByIdAndUpdate(req.params.id, data, {
      new: true,
      runValidators: true,
    });
    if (!filamento) {
      return res.status(404).json({ message: 'Filamento não encontrado.' });
    }
    res.json(filamento);
  } catch (error) {
    res.status(error.status || 400).json({ message: error.message });
  }
};

export const deleteFilamento = async (req, res) => {
  try {
    await Filamento.findByIdAndDelete(req.params.id);
    res.json({ message: 'Filamento removido' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
