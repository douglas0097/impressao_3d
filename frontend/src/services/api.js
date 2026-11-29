import axios from 'axios';

export const STOCK_CHANGED_EVENT = '3d-manager:stock-changed';

const getBaseURL = () => {
  const envUrl = import.meta.env.VITE_API_URL;
  if (envUrl) {
    return envUrl.endsWith('/api') ? envUrl : `${envUrl.replace(/\/$/, '')}/api`;
  }
  return `http://${typeof window !== 'undefined' ? window.location.hostname : 'localhost'}:5000/api`;
};

const api = axios.create({
  baseURL: getBaseURL(),
});

api.interceptors.response.use((response) => {
  const method = response.config?.method?.toLowerCase();
  const url = response.config?.url || '';
  if (
    typeof window !== 'undefined' &&
    method &&
    ['post', 'put', 'patch', 'delete'].includes(method) &&
    (/\/filamentos(\/|$)/.test(url) || /\/pedidos(\/|$)/.test(url))
  ) {
    window.dispatchEvent(new CustomEvent(STOCK_CHANGED_EVENT));
  }
  return response;
});

export default api;