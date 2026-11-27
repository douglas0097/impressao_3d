import { useCallback, useEffect, useMemo, useState } from 'react';
import api, { STOCK_CHANGED_EVENT } from '../services/api';
import { EMPTY_ALERTS, FilamentAlertsContext } from './useFilamentAlerts';

const DISMISSED_STORAGE_KEY = '3d-manager-dismissed-stock-alert';

function buildSignature(filamentos = []) {
  return filamentos
    .map((f) => `${f.id || f._id}:${f.situacao_estoque}:${f.estoque_gramas}`)
    .sort()
    .join('|');
}

function readDismissedSignature() {
  try {
    return sessionStorage.getItem(DISMISSED_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function FilamentAlertsProvider({ children }) {
  const [alerts, setAlerts] = useState(EMPTY_ALERTS);
  const [loading, setLoading] = useState(true);
  const [dismissedSignature, setDismissedSignature] = useState(readDismissedSignature);

  const fetchAlerts = useCallback(async () => {
    const { data } = await api.get('/filamentos/alertas');
    return {
      total: Number(data?.total || 0),
      sem_estoque: Number(data?.sem_estoque || 0),
      estoque_baixo: Number(data?.estoque_baixo || 0),
      filamentos: Array.isArray(data?.filamentos) ? data.filamentos : [],
    };
  }, []);

  const refreshAlerts = useCallback(async () => {
    try {
      const next = await fetchAlerts();
      setAlerts(next);
    } catch {
      /* Mantém último estado conhecido em caso de falha transitória de rede. */
    } finally {
      setLoading(false);
    }
  }, [fetchAlerts]);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const next = await fetchAlerts();
        if (active) setAlerts(next);
      } catch {
        /* Mantém último estado conhecido em caso de falha transitória de rede. */
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    const handleStockChanged = () => {
      load();
    };
    window.addEventListener(STOCK_CHANGED_EVENT, handleStockChanged);
    return () => {
      active = false;
      window.removeEventListener(STOCK_CHANGED_EVENT, handleStockChanged);
    };
  }, [fetchAlerts]);

  const currentSignature = useMemo(() => buildSignature(alerts.filamentos), [alerts.filamentos]);

  const dismissBanner = useCallback(() => {
    if (!currentSignature) return;
    setDismissedSignature(currentSignature);
    try {
      sessionStorage.setItem(DISMISSED_STORAGE_KEY, currentSignature);
    } catch {
      /* Storage indisponível. */
    }
  }, [currentSignature]);

  const bannerDismissed = Boolean(currentSignature) && dismissedSignature === currentSignature;

  const value = useMemo(
    () => ({
      alerts,
      loading,
      bannerDismissed,
      dismissBanner,
      refreshAlerts,
    }),
    [alerts, loading, bannerDismissed, dismissBanner, refreshAlerts]
  );

  return (
    <FilamentAlertsContext.Provider value={value}>
      {children}
    </FilamentAlertsContext.Provider>
  );
}
