import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice';
import uiReducer from './uiSlice';

// Store central Redux : la "source unique de vérité" de l'application (S6)
export const store = configureStore({
  reducer: {
    auth: authReducer, // session : user + token
    ui: uiReducer // notifications (toasts)
  }
});
