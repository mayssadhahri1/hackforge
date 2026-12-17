import axios from 'axios';
import { store } from '../redux/store';
import { logout } from '../redux/authSlice';

// Client Axios centralisé : l'URL vient de .env (Vercel en production, S9)
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
});

// INTERCEPTEUR DE REQUÊTE : ajoute automatiquement le token à chaque appel (S8)
api.interceptors.request.use((config) => {
  const token = store.getState().auth.token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config; // obligatoire : on rend la config à Axios
});

// INTERCEPTEUR DE RÉPONSE : déconnexion automatique si le token est expiré (challenge S8)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    // On ignore le changement de mot de passe (401 = ancien mot de passe faux, pas session expirée)
    const isPasswordCheck = url.includes('/auth/update-password');

    if (status === 401 && store.getState().auth.token && !isPasswordCheck) {
      store.dispatch(logout());
      window.location.assign('/login');
    }
    return Promise.reject(error);
  }
);

export default api;
