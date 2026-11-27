import { Link } from 'react-router-dom';
import { FiAlertTriangle, FiArrowRight, FiX } from 'react-icons/fi';
import StatusBadge from '../../../components/StatusBadge';
import Button from '../../../components/Button';
import { formatGrams } from '../../filaments/filamentValues';

export default function StockAlertBanner({ alerts, dismissed = false, onDismiss }) {
  const filamentos = alerts?.filamentos || [];
  if (dismissed || filamentos.length === 0) return null;

  const hasOutOfStock = (alerts.sem_estoque || 0) > 0;
  const preview = filamentos.slice(0, 4);
  const remaining = filamentos.length - preview.length;

  return (
    <section
      aria-label="Alerta de estoque mínimo de filamentos"
      role="region"
      className={`rounded-2xl border p-4 sm:p-5 ${
        hasOutOfStock
          ? 'border-red-500/35 bg-red-500/5'
          : 'border-amber-500/35 bg-amber-500/5'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span
            className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl ${
              hasOutOfStock
                ? 'bg-red-500/15 text-danger'
                : 'bg-amber-500/15 text-warning'
            }`}
          >
            <FiAlertTriangle size={18} aria-hidden="true" />
          </span>
          <div>
            <h2 className="mb-0 text-sm font-semibold tracking-tight text-text-primary sm:text-base">
              {filamentos.length === 1
                ? '1 filamento precisa de reposição'
                : `${filamentos.length} filamentos precisam de reposição`}
            </h2>
            <p className="mt-0.5 text-xs text-text-secondary">
              {alerts.sem_estoque > 0 && `${alerts.sem_estoque} sem estoque`}
              {alerts.sem_estoque > 0 && alerts.estoque_baixo > 0 && ' · '}
              {alerts.estoque_baixo > 0 && `${alerts.estoque_baixo} abaixo ou no estoque mínimo`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/filamentos?situacao=REPOSICAO"
            className="btn btn-outline btn-sm no-underline"
          >
            Ver lista completa
            <FiArrowRight size={14} aria-hidden="true" />
          </Link>
          {onDismiss && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={onDismiss}
              aria-label="Ocultar aviso do dashboard"
              title="Ocultar aviso (permanece acessível no menu lateral)"
            >
              <FiX size={16} aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>

      <div className="mt-3.5 grid gap-2 sm:grid-cols-2">
        {preview.map((f) => {
          const id = f.id || f._id;
          return (
            <Link
              key={id}
              to={`/filamentos/${id}`}
              className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-surface/80 px-3 py-2.5 text-xs text-inherit no-underline transition-colors hover:border-brand/50 hover:bg-surface-hover"
            >
              <div className="min-w-0">
                <p className="truncate font-semibold text-text-primary">
                  {f.nome}
                  <span className="ml-1.5 font-normal text-text-secondary">({f.tipo_polimero})</span>
                </p>
                <p className="mt-0.5 text-[11px] text-text-secondary">
                  Atual: <strong className="text-text-primary">{formatGrams(f.estoque_gramas)}</strong>
                  {f.estoque_minimo_g != null && (
                    <>
                      {' · '}Mínimo: <strong className="text-text-primary">{formatGrams(f.estoque_minimo_g)}</strong>
                    </>
                  )}
                </p>
              </div>
              <StatusBadge type="estoque" status={f.situacao_estoque} />
            </Link>
          );
        })}
      </div>

      {remaining > 0 && (
        <p className="mt-2.5 text-[11px] text-text-secondary">
          +{remaining} {remaining === 1 ? 'outro filamento precisa' : 'outros filamentos precisam'} de reposição.
        </p>
      )}
    </section>
  );
}
