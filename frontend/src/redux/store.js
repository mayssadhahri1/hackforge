import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice';

// Store central Redux : la "source unique de vérité" de l'application (S6)
export const store = configureStore({
  reducer: {
    auth: authReducer
  }
});
