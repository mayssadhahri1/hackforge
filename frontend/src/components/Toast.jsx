import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { hideToast } from '../redux/uiSlice';

const ICONS = { success: '✓', error: '✕', info: 'ℹ' };

// Notification en bas de l'écran, lue dans le store Redux (state.ui.toast)
export default function Toast() {
  const toast = useSelector((state) => state.ui.toast);
  const dispatch = useDispatch();

  // Le toast disparaît tout seul après 3,5 secondes (avec nettoyage du minuteur)
  useEffect(() => {
    if (!toast) return;
    const timeoutId = setTimeout(() => dispatch(hideToast()), 3500);
    return () => clearTimeout(timeoutId);
  }, [toast, dispatch]);

  if (!toast) return null;

  return (
    <div className={`toast toast-${toast.type}`} role="status" key={toast.id}>
      <span className="toast-icon">{ICONS[toast.type]}</span>
      <span>{toast.message}</span>
      <button type="button" className="toast-close" onClick={() => dispatch(hideToast())} aria-label="Fermer">
        ×
      </button>
    </div>
  );
}
