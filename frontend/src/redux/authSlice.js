import { createSlice } from '@reduxjs/toolkit';

// 1. Lecture synchrone au démarrage : la session survit à F5 (S8)
const savedUser = localStorage.getItem('user');

const initialState = {
  user: savedUser ? JSON.parse(savedUser) : null,
  token: localStorage.getItem('token') || null
};

// 2. Slice d'authentification (même principe que cartSlice en S6)
export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    // Appelé après un login ou un register réussi
    loginSuccess: (state, action) => {
      const { token, user } = action.payload;
      state.token = token;
      state.user = user;
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
    },
    // Appelé au clic sur "Déconnexion" ou quand le token expire
    logout: (state) => {
      state.token = null;
      state.user = null;
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
  }
});

export const { loginSuccess, logout } = authSlice.actions;
export default authSlice.reducer;
