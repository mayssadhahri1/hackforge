import { createSlice } from '@reduxjs/toolkit';

// 2e slice Redux (challenge 3 de la S6) : notifications "toast" de l'interface
export const uiSlice = createSlice({
  name: 'ui',
  initialState: { toast: null }, // { id, type: 'success' | 'error' | 'info', message }
  reducers: {
    showToast: (state, action) => {
      state.toast = {
        id: Date.now(), // identifiant unique pour relancer le minuteur à chaque nouveau toast
        type: action.payload.type || 'success',
        message: action.payload.message
      };
    },
    hideToast: (state) => {
      state.toast = null;
    }
  }
});

export const { showToast, hideToast } = uiSlice.actions;
export default uiSlice.reducer;
