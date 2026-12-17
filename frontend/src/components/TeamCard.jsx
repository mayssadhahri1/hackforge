import { useState } from 'react';
import api from '../services/api';
import { getErrorMessage } from '../utils/helpers';
import { Alert } from './Feedback';
import SkillTags from './SkillTags';
import EvaluationForm from './EvaluationForm';

// Carte d'une équipe avec les actions possibles selon l'utilisateur
// myScore : note déjà donnée par l'admin connecté (undefined si pas encore noté)
export default function TeamCard({ team, user, maxTeamSize, canJoin, myScore, onChanged }) {
  const [error, setError] = useState('');
  const [showEvaluation, setShowEvaluation] = useState(false);

  const userId = user?._id;
  const isMember = team.members.some((m) => m._id === userId);
  const isLeader = team.leader?._id === userId;
  const isAdmin = user?.role === 'admin';
  const isFull = team.members.length >= maxTeamSize;

  // Fonction générique : appelle l'API puis demande au parent de recharger
  const runAction = async (request, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    try {
      setError('');
      await request();
      onChanged();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <article className={isMember ? 'card team-card team-mine' : 'card team-card'}>
      <div className="row-between">
        <h4>{team.name}</h4>
        <span className="muted small">
          {team.members.length}/{maxTeamSize} membres
        </span>
      </div>

      {team.projectTitle && <p className="project-title">💡 {team.projectTitle}</p>}
      {team.projectDescription && <p className="muted">{team.projectDescription}</p>}

      <p className="small">
        <strong>Membres :</strong>{' '}
        {team.members.map((m) => (m._id === team.leader?._id ? `${m.name} 👑` : m.name)).join(', ')}
      </p>

      {team.neededSkills.length > 0 && (
        <div>
          <span className="small muted">Compétences recherchées :</span>
          <SkillTags skills={team.neededSkills} />
        </div>
      )}

      {team.repoUrl && (
        <a href={team.repoUrl} target="_blank" rel="noreferrer" className="small">
          🔗 Dépôt GitHub
        </a>
      )}

      <Alert>{error}</Alert>

      <div className="actions">
        {canJoin && !isFull && (
          <button className="btn btn-primary btn-sm" onClick={() => runAction(() => api.post(`/teams/${team._id}/join`))}>
            Rejoindre
          </button>
        )}
        {isMember && (
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => runAction(() => api.post(`/teams/${team._id}/leave`), "Quitter l'équipe ?")}
          >
            Quitter
          </button>
        )}
        {(isLeader || isAdmin) && (
          <button
            className="btn btn-danger btn-sm"
            onClick={() => runAction(() => api.delete(`/teams/${team._id}`), 'Supprimer définitivement cette équipe ?')}
          >
            Supprimer
          </button>
        )}
        {isAdmin && myScore !== undefined && <span className="badge badge-success">Noté · {myScore}/40</span>}
        {isAdmin && myScore === undefined && !showEvaluation && (
          <button className="btn btn-secondary btn-sm" onClick={() => setShowEvaluation(true)}>
            ⭐ Évaluer
          </button>
        )}
      </div>

      {showEvaluation && (
        <EvaluationForm
          teamId={team._id}
          onCancel={() => setShowEvaluation(false)}
          onDone={() => {
            setShowEvaluation(false);
            onChanged();
          }}
        />
      )}
    </article>
  );
}
