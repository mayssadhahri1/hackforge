import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { getErrorMessage } from '../../utils/helpers';
import { Loader, Alert } from '../../components/Feedback';

// Tableau de bord de l'administrateur : chiffres clés calculés par GET /api/stats
export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await api.get('/stats');
        setStats(res.data);
      } catch (err) {
        setError(getErrorMessage(err));
      }
    };
    fetchStats();
  }, []);

  if (error) return <Alert>{error}</Alert>;
  if (!stats) return <Loader text="Calcul des statistiques..." />;

  const tiles = [
    { label: 'Membres inscrits', value: stats.users, sub: `dont ${stats.admins} admin` },
    { label: 'Hackathons', value: stats.hackathons, sub: `${stats.byStatus.en_cours} en cours` },
    { label: 'Équipes', value: stats.teams, sub: `${stats.participations} participations` },
    { label: 'Note moyenne', value: `${stats.averageScore}/40`, sub: `${stats.evaluations} évaluation(s)` }
  ];

  const statusRows = [
    { key: 'a_venir', label: 'À venir' },
    { key: 'en_cours', label: 'En cours' },
    { key: 'termine', label: 'Terminés' }
  ];
  const maxSkill = stats.topSkills[0]?.count || 1;

  return (
    <>
      <div className="row-between page-title">
        <div>
          <span className="eyebrow">// administration</span>
          <h2>Tableau de bord</h2>
        </div>
        <div className="actions">
          <Link to="/admin/activity" className="btn btn-secondary">
            📜 Journal d'activité
          </Link>
          <Link to="/admin/hackathons/new" className="btn btn-primary">
            + Nouveau hackathon
          </Link>
        </div>
      </div>

      <div className="dashboard-tiles">
        {tiles.map((t) => (
          <div key={t.label} className="card tile">
            <span className="tile-label">{t.label}</span>
            <strong className="tile-value">{t.value}</strong>
            <span className="small muted">{t.sub}</span>
          </div>
        ))}
      </div>

      <div className="grid-2 dashboard-grid">
        <section className="card">
          <h3>Hackathons par statut</h3>
          {statusRows.map((row) => (
            <div key={row.key} className="bar-row">
              <span>{row.label}</span>
              <div className="bar-track">
                <div
                  className="bar-fill"
                  style={{ width: `${stats.hackathons ? (stats.byStatus[row.key] / stats.hackathons) * 100 : 0}%` }}
                />
              </div>
              <strong>{stats.byStatus[row.key]}</strong>
            </div>
          ))}
          {stats.mostPopular && (
            <p className="small muted popular">
              🔥 Le plus populaire : <Link to={`/hackathons/${stats.mostPopular._id}`}>{stats.mostPopular.title}</Link>{' '}
              ({stats.mostPopular.participants} inscrit(s))
            </p>
          )}
        </section>

        <section className="card">
          <h3>Compétences les plus présentes</h3>
          {stats.topSkills.length === 0 && <p className="muted">Aucune compétence renseignée pour l'instant.</p>}
          {stats.topSkills.map((s) => (
            <div key={s.skill} className="bar-row">
              <span className="mono">{s.skill}</span>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: `${(s.count / maxSkill) * 100}%` }} />
              </div>
              <strong>{s.count}</strong>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
