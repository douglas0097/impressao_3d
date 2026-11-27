import { useNavigate } from 'react-router-dom';
import { FiAlertTriangle, FiArrowRight, FiCheckCircle } from 'react-icons/fi';
import Modal from './Modal';
import Button from './Button';
import StatusBadge from './StatusBadge';
import { formatGrams } from '../pages/filaments/filamentValues';

export default function FilamentAlertsModal({ isOpen, onClose, alerts }) {
  const navigate = useNavigate();
  const filamentos = alerts?.filamentos || [];

  const goToFilament = (id) => {
    onClose();
    navigate(`/filamentos/${id}`);
  };

  const goToRestockList = () => {
    onClose();
    navigate('/filamentos?situacao=REPOSICAO');
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Alertas de estoque de filamentos" maxWidth="560px">
      {filamentos.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-6 text-center">
          <span className="mb-3 flex size-11 items-center justify-center rounded-xl bg-emerald-500/10 text-success">
            <FiCheckCircle size={22} aria-hidden="true" />
          </span>
          <p className="text-sm font-semibold text-text-primary">Tudo em ordem com o estoque</p>
          <p className="mt-1 text-xs text-text-secondary">
            Nenhum filamento está sem estoque ou abaixo do limite mínimo configurado.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs">
            <FiAlertTriangle size={16} className="mt-0.5 shrink-0 text-warning" aria-hidden="true" />
            <div>
              <p className="font-semibold text-text-primary">
                {filamentos.length === 1
                  ? '1 filamento precisa de reposição'
                  : `${filamentos.length} filamentos precisam de reposição`}
              </p>
              <p className="mt-0.5 text-text-secondary">
                {alerts.sem_estoque > 0 && `${alerts.sem_estoque} sem estoque`}
                {alerts.sem_estoque > 0 && alerts.estoque_baixo > 0 && ' · '}
                {alerts.estoque_baixo > 0 && `${alerts.estoque_baixo} com estoque baixo`}
              </p>
            </div>
          </div>

          <ul className="space-y-2.5">
            {filamentos.map((f) => {
              const id = f.id || f._id;
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => goToFilament(id)}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-border bg-background/50 p-3 text-left transition-colors hover:border-brand/50 hover:bg-surface-hover"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold text-text-primary">{f.nome}</span>
                        <span className="shrink-0 rounded bg-surface-hover px-1.5 py-0.5 text-[10px] font-medium text-text-secondary">
                          {f.tipo_polimero}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-text-secondary">
                        Estoque atual: <strong className="text-text-primary">{formatGrams(f.estoque_gramas)}</strong>
                        {f.estoque_minimo_g != null && (
                          <>
                            {' · '}Mínimo: <strong className="text-text-primary">{formatGrams(f.estoque_minimo_g)}</strong>
                          </>
                        )}
                      </p>
                    </div>
                    <StatusBadge type="estoque" status={f.situacao_estoque} />
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Fechar
            </Button>
            <Button type="button" variant="primary" onClick={goToRestockList}>
              Ver filamentos para reposição
              <FiArrowRight size={15} aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
