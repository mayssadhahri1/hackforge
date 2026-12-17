import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import api from '../services/api';
import { showToast } from '../redux/uiSlice';
import { STATUS, getErrorMessage } from '../utils/helpers';
import { Loader, Alert } from '../components/Feedback';
import SkillTags from '../components/SkillTags';

const LEVELS = { debutant: 'Débutant', intermediaire: 'Intermédiaire', avance: 'Avancé' };
const MEDALS = { 1: '🥇', 2: '🥈', 3: '🥉' };

// Portfolio public d'un membre : badges, statistiques et projets réalisés
export default function Portfolio() {
  const { id } = useParams();
  const me = useSelector((state) => state.auth.user);
  const dispatch = useDispatch();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchPortfolio = async () => {
      try {
        setError('');
        setData(null);
        const res = await api.get(`/profiles/portfolio/${id}`);
        setData(res.data);
      } catch (err) {
        setError(getErrorMessage(err));
      }
    };
    fetchPortfolio();
  }, [id]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      dispatch(showToast({ message: 'Lien du portfolio copié 📋' }));
    } catch {
      dispatch(showToast({ type: 'error', message: 'Copie impossible dans ce navigateur' }));
    }
  };

  if (error) return <Alert>{error}</Alert>;
  if (!data) return <Loader text="Chargement du portfolio..." />;

  const { user, profile, stats, badges, projects } = data;
  const unlocked = badges.filter((b) => b.unlocked).length;
  const isMe = me?._id === user._id;

  const tiles = [
    { label: 'Hackathons', value: stats.hackathons },
    { label: 'Équipes', value: stats.teams },
    { label: 'Meilleure note', value: stats.bestScore ? `${stats.bestScore}/40` : '—' },
    { label: 'Victoires', value: stats.wins }
  ];

  return (
    <div className="profile-layout">
      <aside className="card profile-card">
        <span className="avatar avatar-lg">{user.name.charAt(0).toUpperCase()}</span>
        <h2>{user.name}</h2>
        <span className={user.role === 'admin' ? 'badge badge-warning' : 'badge badge-info'}>
          {user.role === 'admin' ? 'Administrateur' : `Membre · ${LEVELS[profile?.level] || 'Débutant'}`}
        </span>
        {profile?.bio && <p className="muted">{profile.bio}</p>}
        <SkillTags skills={profile?.skills || []} />
        {profile?.githubUsername && (
          <a href={`https://github.com/${profile.githubUsername}`} target="_blank" rel="noreferrer" className="small">
            🔗 github.com/{profile.githubUsername}
          </a>
        )}
        <span className="small muted">
          Membre depuis le {new Date(user.createdAt).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
        </span>
        <div className="actions">
          <button type="button" className="btn btn-secondary btn-sm" onClick={copyLink}>
            📋 Copier le lien
          </button>
          {isMe && (
            <Link to="/profile" className="btn btn-ghost btn-sm">
              ✏️ Modifier
            </Link>
          )}
        </div>
      </aside>

      <div className="stack">
        <div className="dashboard-tiles">
          {tiles.map((t) => (
            <div key={t.label} className="card tile">
              <span className="tile-label">{t.label}</span>
              <strong className="tile-value">{t.value}</strong>
            </div>
          ))}
        </div>

        <section className="card">
          <div className="row-between">
            <h3>🏅 Badges</h3>
            <span className="small muted mono">
              {unlocked}/{badges.length} débloqués
            </span>
          </div>
          <div className="badge-grid">
            {badges.map((b) => (
              <div key={b.key} className={b.unlocked ? 'achievement unlocked' : 'achievement'} title={b.description}>
                <span className="achievement-icon">{b.unlocked ? b.icon : '🔒'}</span>
                <strong>{b.label}</strong>
                <span className="small muted">{b.description}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="card">
          <h3>💡 Projets réalisés</h3>
          {projects.length === 0 && <p className="muted">Aucun projet pour le moment.</p>}
          <div className="project-list">
            {projects.map((p) => (
              <article key={p.teamId} className="project-item">
                <div className="row-between">
                  <strong>{p.projectTitle || `Équipe ${p.teamName}`}</strong>
                  {p.rank && (
                    <span className="badge badge-success">
                      {MEDALS[p.rank] || `#${p.rank}`} · {p.average}/40
                    </span>
                  )}
                </div>
                {p.projectDescription && <p className="muted small">{p.projectDescription}</p>}
                <span className="small">
                  {p.isLeader ? '👑 Chef' : '🧑‍💻 Membre'} de « {p.teamName} » ·{' '}
                  <Link to={`/hackathons/${p.hackathon._id}`}>{p.hackathon.title}</Link>{' '}
                  <span className={STATUS[p.hackathon.status].className}>{STATUS[p.hackathon.status].label}</span>
                </span>
                {p.repoUrl && (
                  <a href={p.repoUrl} target="_blank" rel="noreferrer" className="small">
                    🔗 Code source
                  </a>
                )}
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
