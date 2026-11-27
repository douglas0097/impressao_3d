import { FiEye, FiEdit2, FiTrash2, FiAlertTriangle } from 'react-icons/fi';
import { useNavigate, useSearchParams } from 'react-router-dom';
import FilamentForm from './FilamentForm';
import {
  STOCK_STATUS,
  pricePerKg,
  costPerGram,
  formatGrams,
  getStockStatusMeta,
  filterFilamentsList,
} from './filamentValues';
import Button from '../../components/Button';
import StatusBadge from '../../components/StatusBadge';
import React, { useState, useEffect, useMemo } from 'react';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import { TbCylinderPlus } from 'react-icons/tb';
import api, { STOCK_CHANGED_EVENT } from '../../services/api';
import Modal from '../../components/Modal';
import { DeleteDetailsDialog } from '../../components/details/Details';

const VALID_SITUATIONS = new Set(['TODOS', 'REPOSICAO', STOCK_STATUS.ESTOQUE_BAIXO, STOCK_STATUS.SEM_ESTOQUE, STOCK_STATUS.NORMAL]);

const Filaments = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [filamentos, setFilamentos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingFilament, setEditingFilament] = useState(null);
  const [deletingFilament, setDeletingFilament] = useState(null);
  const [filtroCampo, setFiltroCampo] = useState('nome');
  const [filtroValor, setFiltroValor] = useState('');

  const paramSituacao = searchParams.get('situacao');
  const filtroSituacao = VALID_SITUATIONS.has(paramSituacao) ? paramSituacao : 'TODOS';

  const setFiltroSituacao = (value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'TODOS') {
      next.delete('situacao');
    } else {
      next.set('situacao', value);
    }
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    fetchFilamentos();
    const handleStockChanged = () => {
      fetchFilamentos();
    };
    window.addEventListener(STOCK_CHANGED_EVENT, handleStockChanged);
    return () => window.removeEventListener(STOCK_CHANGED_EVENT, handleStockChanged);
  }, []);

  async function fetchFilamentos() {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/filamentos');
      setFilamentos(res.data);
    } catch {
      setError('Não foi possível carregar os filamentos.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (payload) => {
    setSaving(true);
    setSaveError('');
    try {
      if (editingFilament) {
        await api.put(`/filamentos/${editingFilament._id || editingFilament.id}`, payload);
      } else {
        await api.post('/filamentos', payload);
      }
      setIsModalOpen(false);
      setEditingFilament(null);
      await fetchFilamentos();
    } catch (err) {
      setSaveError(err.response?.data?.message || 'Não foi possível salvar a bobina.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    setSaveError('');
    try {
      await api.delete(`/filamentos/${deletingFilament._id || deletingFilament.id}`);
      setDeletingFilament(null);
      await fetchFilamentos();
    } catch (err) {
      setSaveError(err.response?.data?.message || 'Falha ao excluir a bobina.');
    } finally { setSaving(false); }
  };

  const formatCurrency = (value) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

  const resumoReposicao = useMemo(() => {
    let semEstoque = 0;
    let estoqueBaixo = 0;
    for (const f of filamentos) {
      const meta = getStockStatusMeta(f);
      if (meta.outOfStock) semEstoque += 1;
      else if (meta.lowStock) estoqueBaixo += 1;
    }
    return {
      total: semEstoque + estoqueBaixo,
      semEstoque,
      estoqueBaixo,
    };
  }, [filamentos]);

  const filamentosFiltrados = useMemo(
    () => filterFilamentsList(filamentos, { filtroCampo, filtroValor, filtroSituacao }),
    [filamentos, filtroCampo, filtroValor, filtroSituacao]
  );

  return (
    <div>
      <PageHeader
        title="Estoque de Filamentos"
        subtitle="Controle suas bobinas e os materiais disponíveis para impressão."
        buttonLabel="Adicionar Bobina"
        buttonIcon={<TbCylinderPlus size={20} />}
        onButtonClick={() => { setSaveError(''); setEditingFilament(null); setIsModalOpen(true); }}
      />

      {!loading && !error && resumoReposicao.total > 0 && (
        <div
          role="status"
          className={`mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${
            resumoReposicao.semEstoque > 0
              ? 'border-red-500/30 bg-red-500/5 text-text-primary'
              : 'border-amber-500/30 bg-amber-500/5 text-text-primary'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <span
              className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${
                resumoReposicao.semEstoque > 0
                  ? 'bg-red-500/15 text-danger'
                  : 'bg-amber-500/15 text-warning'
              }`}
            >
              <FiAlertTriangle size={16} aria-hidden="true" />
            </span>
            <div>
              <p className="font-semibold text-text-primary">
                {resumoReposicao.total === 1
                  ? '1 filamento precisa de reposição'
                  : `${resumoReposicao.total} filamentos precisam de reposição`}
              </p>
              <p className="text-text-secondary">
                {resumoReposicao.semEstoque > 0 && `${resumoReposicao.semEstoque} sem estoque`}
                {resumoReposicao.semEstoque > 0 && resumoReposicao.estoqueBaixo > 0 && ' · '}
                {resumoReposicao.estoqueBaixo > 0 && `${resumoReposicao.estoqueBaixo} abaixo ou no limite mínimo`}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant={filtroSituacao === 'REPOSICAO' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setFiltroSituacao(filtroSituacao === 'REPOSICAO' ? 'TODOS' : 'REPOSICAO')}
          >
            {filtroSituacao === 'REPOSICAO' ? 'Mostrar todos' : 'Filtrar reposição'}
          </Button>
        </div>
      )}

      <DataTable
        title="Lista de filamentos"
        description="Suas bobinas, materiais e estoque em um só lugar."
        columns={[
          { key: 'nome', label: 'Nome da Cor', className: 'font-semibold whitespace-nowrap' },
          { key: 'peso_total_g', label: 'Peso Original', className: 'whitespace-nowrap', render: f => formatGrams(f.peso_total_g) },
          {
            key: 'estoque_gramas',
            label: 'Estoque Atual',
            className: 'whitespace-nowrap',
            render: f => {
              const meta = getStockStatusMeta(f);
              const toneClass = meta.outOfStock
                ? 'text-danger'
                : meta.lowStock
                  ? 'text-warning'
                  : 'text-text-primary';
              return <span className={`font-semibold tabular-nums ${toneClass}`}>{formatGrams(meta.currentStock)}</span>;
            },
          },
          {
            key: 'estoque_minimo_g',
            label: 'Estoque Mínimo',
            className: 'whitespace-nowrap text-text-secondary',
            render: f => {
              const meta = getStockStatusMeta(f);
              return meta.minStock != null ? <span className="tabular-nums">{formatGrams(meta.minStock)}</span> : 'Não definido';
            },
          },
          {
            key: 'situacao_estoque',
            label: 'Situação',
            render: f => <StatusBadge type="estoque" status={getStockStatusMeta(f).code} />,
          },
          { key: 'temperatura_bico', label: 'Temp. Bico (°C)', render: f => f.temperatura_bico ? `${f.temperatura_bico}°C` : '-' },
          { key: 'temperatura_mesa', label: 'Temp. Mesa (°C)', render: f => f.temperatura_mesa ? `${f.temperatura_mesa}°C` : '-' },
          { key: 'preco_kg', label: 'Preço/kg', className: 'whitespace-nowrap', render: f => pricePerKg(f) == null ? 'Não informado' : formatCurrency(pricePerKg(f)) },
          { key: 'custo_por_grama', label: 'Custo/g', className: 'font-semibold text-success whitespace-nowrap', render: f => costPerGram(f) == null ? 'Não informado' : new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 4 }).format(costPerGram(f)) },
          { key: 'acoes', label: 'Ações', className: 'w-1 whitespace-nowrap', render: f => (
            <div className="flex items-center gap-1.5">
              <Button type="button" variant="outline" size="icon-sm" disabled={saving} title="Ver detalhes" onClick={() => navigate(`/filamentos/${f._id || f.id}`)} aria-label={`Detalhes de ${f.nome}`}><FiEye size={17} aria-hidden="true" /></Button>
              <Button type="button" variant="outline" size="icon-sm" disabled={saving} title="Editar bobina" onClick={() => { setSaveError(''); setEditingFilament(f); setIsModalOpen(true); }} aria-label={`Editar ${f.nome}`}><FiEdit2 size={16} aria-hidden="true" /></Button>
              <Button type="button" variant="danger-ghost" size="icon-sm" disabled={saving} title="Excluir bobina" onClick={() => { setSaveError(''); setDeletingFilament(f); }} aria-label={`Excluir ${f.nome}`}><FiTrash2 size={16} aria-hidden="true" /></Button>
            </div>
          ) },
        ]}
        rows={filamentosFiltrados}
        getRowKey={f => f._id}
        loading={loading}
        loadingMessage="Carregando filamentos..."
        emptyIcon={TbCylinderPlus}
        error={error}
        onRetry={fetchFilamentos}
        search={{ value: filtroValor, onChange: setFiltroValor, label: `Pesquisar filamentos por ${filtroCampo}`, placeholder: `Buscar por ${filtroCampo === 'nome' ? 'nome' : 'material'}...` }}
        filters={[
          {
            label: 'Campo de pesquisa',
            value: filtroCampo,
            onChange: value => { setFiltroCampo(value); setFiltroValor(''); },
            options: [
              { value: 'nome', label: 'Nome do Filamento' },
              { value: 'material', label: 'Material' },
            ],
          },
          {
            label: 'Situação do estoque',
            value: filtroSituacao,
            onChange: setFiltroSituacao,
            options: [
              { value: 'TODOS', label: 'Todos os estoques' },
              { value: 'REPOSICAO', label: 'Precisam de reposição' },
              { value: STOCK_STATUS.ESTOQUE_BAIXO, label: 'Estoque baixo' },
              { value: STOCK_STATUS.SEM_ESTOQUE, label: 'Sem estoque' },
              { value: STOCK_STATUS.NORMAL, label: 'Estoque normal' },
            ],
          },
        ]}
        emptyMessage={filamentos.length === 0 ? 'Nenhum filamento cadastrado.' : 'Nenhum filamento encontrado.'}
        emptyDescription={filamentos.length === 0 ? 'Adicione sua primeira bobina no botão Adicionar Bobina.' : 'Tente outro termo ou altere os filtros aplicados.'}
      />

      <Modal isOpen={isModalOpen} onClose={() => { if (!saving) setIsModalOpen(false); }} title={editingFilament ? "Editar Bobina" : "Nova Bobina"}>
        {saveError && <p role="alert" className="mb-4 text-danger">{saveError}</p>}
        {isModalOpen && <FilamentForm initial={editingFilament || {}} onSubmit={handleSubmit} saving={saving} />}
      </Modal>
      <DeleteDetailsDialog
        isOpen={Boolean(deletingFilament)}
        title="Excluir bobina"
        busy={saving}
        error={saveError}
        onCancel={() => { setDeletingFilament(null); setSaveError(''); }}
        onConfirm={handleDelete}
      >
        Deseja excluir a bobina <strong>{deletingFilament?.nome}</strong>?
      </DeleteDetailsDialog>
    </div>
  );
};

export default Filaments;
