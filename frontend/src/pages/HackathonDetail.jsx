import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { showToast } from '../redux/uiSlice';
import api from '../services/api';
import { STATUS, formatDate, getErrorMessage, icsUrl } from '../utils/helpers';
import { Loader, Alert, EmptyState } from '../components/Feedback';
import Countdown from '../components/Countdown';
import TeamCard from '../components/TeamCard';
import CreateTeamForm from '../components/CreateTeamForm';
import TeamSuggestions from '../components/TeamSuggestions';
import Leaderboard from '../components/Leaderboard';

export default function HackathonDetail() {
  const { id } = useParams(); // lit :id dans l'URL (S7)
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const dispatch = useDispatch();

  const [hackathon, setHackathon] = useState(null);
  const [teams, setTeams] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [myScores, setMyScores] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState('');
  const [activeTab, setActiveTab] = useState('teams');
  // Incrémenter refreshKey relance le useEffect ci-dessous (rechargement des données)
  const [refreshKey, setRefreshKey] = useState(0);
  const refresh = () => setRefreshKey((k) => k + 1);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setError(null);
        const isAdminUser = user?.role === 'admin';
        // Promise.all : les requêtes partent en parallèle
        const [hackathonRes, leaderboardRes, teamsRes, evaluationsRes] = await Promise.all([
          api.get(`/hackathons/${id}`),
          api.get(`/hackathons/${id}/leaderboard`),
          user ? api.get('/teams', { params: { hackathon: id } }) : null, // route protégée
          isAdminUser ? api.get('/evaluations', { params: { hackathon: id } }) : null // notes du jury
        ]);

        setHackathon(hackathonRes.data);
        setLeaderboard(leaderboardRes.data.leaderboard);
        setTeams(teamsRes ? teamsRes.data : []);

        // Équipes déjà notées par CET admin : { idEquipe: total sur 40 }
        const scores = {};
        if (evaluationsRes) {
          evaluationsRes.data
            .filter((e) => e.judge?._id === user._id)
            .forEach((e) => {
              scores[e.team?._id] = e.scores.innovation + e.scores.technique + e.scores.design + e.scores.pitch;
            });
        }
        setMyScores(scores);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id, refreshKey, user]);

  // Action générique : appel API -> rechargement, ou message d'erreur
  const runAction = async (request, successMessage, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    try {
      setActionError('');
      await request();
      dispatch(showToast({ message: successMessage }));
      refresh();
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Supprimer ce hackathon, ses équipes et ses évaluations ?')) return;
    try {
      await api.delete(`/hackathons/${id}`);
      dispatch(showToast({ message: 'Hackathon supprimé' }));
      navigate('/');
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  };

  if (loading) return <Loader />;
  if (error) return <Alert>{error}</Alert>;
  if (!hackathon) return <EmptyState title="Hackathon introuvable" />;

  // Valeurs calculées à partir de l'état
  const status = STATUS[hackathon.status];
  const isAdmin = user?.role === 'admin';
  const isOver = hackathon.status === 'termine';
  const isParticipant = hackathon.participants.some((p) => p._id === user?._id);
  const myTeam = teams.find((t) => t.members.some((m) => m._id === user?._id));
  const canJoinTeam = isParticipant && !myTeam && !isOver;

  const tabs = [
    { key: 'teams', label: `Équipes (${teams.length})` },
    { key: 'participants', label: `Participants (${hackathon.participants.length})` },
    { key: 'leaderboard', label: '🏆 Classement' }
  ];

  return (
    <>
      <Link to="/" className="back-link">
        ← Tous les hackathons
      </Link>

      <section className="card detail-header">
        <div className="detail-main">
          <span className={status.className}>{status.label}</span>
          <h1>{hackathon.title}</h1>
          <p className="theme-line">🎯 {hackathon.theme}</p>
          <div className="card-meta">
            <span>
              📅 {formatDate(hackathon.startDate)} → {formatDate(hackathon.endDate)}
            </span>
            <span>📍 {hackathon.location}</span>
            <span>👥 Équipes de {hackathon.maxTeamSize} max.</span>
          </div>
          {hackathon.description && <p className="description">{hackathon.description}</p>}
        </div>

        <aside className="detail-side">
          {hackathon.status === 'a_venir' && <Countdown target={hackathon.startDate} label="Début dans" />}
          {hackathon.status === 'en_cours' && <Countdown target={hackathon.endDate} label="Fin dans" />}

          <Alert>{actionError}</Alert>

          {/* Fichier .ics généré par le backend : s'ouvre dans Google Agenda, Outlook, Apple Calendar */}
          {!isOver && (
            <a href={icsUrl(id)} className="btn btn-ghost btn-block">
              📅 Ajouter à mon agenda
            </a>
          )}

          {/* Boutons différents selon la situation de l'utilisateur */}
          {!user && (
            <Link to="/login" state={{ from: `/hackathons/${id}` }} className="btn btn-primary btn-block">
              Se connecter pour participer
            </Link>
          )}
          {user && !isParticipant && !isOver && (
            <button
              className="btn btn-primary btn-block"
              onClick={() =>
                runAction(() => api.post(`/hackathons/${id}/join`), 'Inscription confirmée, bonne chance ! 🎉')
              }
            >
              S'inscrire au hackathon
            </button>
          )}
          {user && isParticipant && (
            <>
              <div className="alert alert-success">✅ Vous êtes inscrit(e)</div>
              <button
                className="btn btn-ghost btn-block"
                onClick={() =>
                  runAction(
                    () => api.post(`/hackathons/${id}/leave`),
                    'Désinscription effectuée',
                    'Se désinscrire de ce hackathon ?'
                  )
                }
              >
                Se désinscrire
              </button>
            </>
          )}

          {isAdmin && (
            <div className="admin-box">
              <span className="small muted">Administration</span>
              <Link to={`/admin/hackathons/${id}/edit`} className="btn btn-secondary btn-block">
                ✏️ Modifier
              </Link>
              <button className="btn btn-danger btn-block" onClick={handleDelete}>
                🗑️ Supprimer
              </button>
            </div>
          )}
        </aside>
      </section>

      <div className="tabs">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            className={activeTab === tab.key ? 'tab tab-active' : 'tab'}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'teams' && (
        <section className="stack">
          {!user && <EmptyState icon="🔒" title="Connectez-vous pour voir les équipes" />}

          {canJoinTeam && (
            <>
              <TeamSuggestions
                hackathonId={id}
                refreshKey={refreshKey}
                onJoin={(teamId) => runAction(() => api.post(`/teams/${teamId}/join`), "Vous avez rejoint l'équipe !")}
              />
              <CreateTeamForm hackathonId={id} onCreated={refresh} />
            </>
          )}

          {user && teams.length === 0 && (
            <EmptyState icon="🧑‍🤝‍🧑" title="Aucune équipe pour le moment" text="Soyez la première équipe à se lancer !" />
          )}

          <div className="grid-cards">
            {teams.map((team) => (
              <TeamCard
                key={team._id}
                team={team}
                user={user}
                maxTeamSize={hackathon.maxTeamSize}
                canJoin={canJoinTeam}
                myScore={myScores[team._id]}
                onChanged={refresh}
              />
            ))}
          </div>
        </section>
      )}

      {activeTab === 'participants' &&
        (hackathon.participants.length === 0 ? (
          <EmptyState icon="🙋" title="Aucun participant inscrit" />
        ) : (
          <ul className="card participant-list">
            {hackathon.participants.map((p) => (
              <li key={p._id}>
                <span className="avatar">{p.name.charAt(0).toUpperCase()}</span>
                <div>
                  <Link to={`/members/${p._id}`}>
                    <strong>{p.name}</strong>
                  </Link>
                  {isAdmin && <div className="small muted">{p.email}</div>}
                </div>
              </li>
            ))}
          </ul>
        ))}

      {activeTab === 'leaderboard' && <Leaderboard rows={leaderboard} title={hackathon.title} />}
    </>
  );
}
