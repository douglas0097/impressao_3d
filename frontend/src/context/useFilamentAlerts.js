import { createContext, useContext } from 'react';

export const EMPTY_ALERTS = {
  total: 0,
  sem_estoque: 0,
  estoque_baixo: 0,
  filamentos: [],
};

export const FilamentAlertsContext = createContext({
  alerts: EMPTY_ALERTS,
  loading: false,
  bannerDismissed: false,
  dismissBanner: () => {},
  refreshAlerts: () => {},
});

export function useFilamentAlerts() {
  return useContext(FilamentAlertsContext);
}
