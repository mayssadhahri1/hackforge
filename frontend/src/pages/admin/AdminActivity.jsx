import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import api from '../../services/api';
import { showToast } from '../../redux/uiSlice';
import { ACTIVITY, getErrorMessage } from '../../utils/helpers';
import { Loader, Alert } from '../../components/Feedback';
import ActivityTimeline from '../../components/ActivityTimeline';

// Journal d'audit de la plateforme (admin) : qui a fait quoi, et quand
export default function AdminActivity() {
  const [action, setAction] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const dispatch = useDispatch();

  useEffect(() => {
    const fetchActivity = async () => {
      try {
        setError('');
        const params = { page };
        if (action) params.action = action;
        const res = await api.get('/activities', { params });
        setData(res.data);
      } catch (err) {
        setError(getErrorMessage(err));
      }
    };
    fetchActivity();
  }, [action, page]);

  // Démonstration de la tâche planifiée : lancer la vérification des rappels tout de suite
  const runReminders = async () => {
    try {
      const res = await api.post('/notifications/run-reminders');
      dispatch(showToast({ message: `⏰ ${res.data.message}` }));
    } catch (err) {
      dispatch(showToast({ type: 'error', message: getErrorMessage(err) }));
    }
  };

  return (
    <>
      <div className="row-between page-title">
        <div>
          <span className="eyebrow">// audit log</span>
          <h2>Journal d'activité</h2>
        </div>
        <div className="actions">
          <button type="button" className="btn btn-secondary" onClick={runReminders}>
            ⏰ Envoyer les rappels maintenant
          </button>
          <Link to="/admin" className="btn btn-ghost">
            ← Dashboard
          </Link>
        </div>
      </div>

      <div className="card">
        <div className="row-between toolbar-line">
          <select
            value={action}
            onChange={(e) => {
              setAction(e.target.value);
              setPage(1); // nouveau filtre : on revient à la page 1
            }}
            aria-label="Filtrer par action"
          >
            <option value="">Toutes les actions</option>
            {Object.entries(ACTIVITY).map(([key, meta]) => (
              <option key={key} value={key}>
                {meta.icon} {meta.label}
              </option>
            ))}
          </select>
          {data && <span className="small muted mono">{data.total} événement(s)</span>}
        </div>

        <Alert>{error}</Alert>
        {!data && !error && <Loader />}
        {data && <ActivityTimeline items={data.activities} emptyText="Aucune activité pour ce filtre." />}

        {data && data.pages > 1 && (
          <div className="pagination">
            <button className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              ← Précédent
            </button>
            <span className="small muted">
              Page {data.page} / {data.pages}
            </span>
            <button className="btn btn-ghost btn-sm" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>
              Suivant →
            </button>
          </div>
        )}
      </div>
    </>
  );
}
