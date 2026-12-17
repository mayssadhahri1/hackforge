import { Fragment, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import api from '../services/api';
import { getErrorMessage } from '../utils/helpers';
import { Alert } from './Feedback';
import SkillTags from './SkillTags';
import EvaluationForm from './EvaluationForm';
import PitchCoach from './PitchCoach';
import { showToast } from '../redux/uiSlice';

// Carte d'une équipe avec les actions possibles selon l'utilisateur
// myScore : note déjà donnée par l'admin connecté (undefined si pas encore noté)
export default function TeamCard({ team, user, maxTeamSize, canJoin, myScore, onChanged }) {
  const [error, setError] = useState('');
  const [showEvaluation, setShowEvaluation] = useState(false);
  const dispatch = useDispatch();

  const userId = user?._id;
  const isMember = team.members.some((m) => m._id === userId);
  const isLeader = team.leader?._id === userId;
  const isAdmin = user?.role === 'admin';
  const isFull = team.members.length >= maxTeamSize;

  // Fonction générique : appelle l'API puis demande au parent de recharger
  const runAction = async (request, successMessage, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    try {
      setError('');
      await request();
      dispatch(showToast({ message: successMessage }));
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
        <strong>Membres :</strong> {/* Chaque nom mène au portfolio du membre */}
        {team.members.map((m, index) => (
          <Fragment key={m._id}>
            {index > 0 && ', '}
            <Link to={`/members/${m._id}`}>{m.name}</Link>
            {m._id === team.leader?._id && ' 👑'}
          </Fragment>
        ))}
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
          <button
            className="btn btn-primary btn-sm"
            onClick={() =>
              runAction(() => api.post(`/teams/${team._id}/join`), `Bienvenue dans l'équipe ${team.name} !`)
            }
          >
            Rejoindre
          </button>
        )}
        {isMember && (
          <button
            className="btn btn-ghost btn-sm"
            onClick={() =>
              runAction(() => api.post(`/teams/${team._id}/leave`), "Vous avez quitté l'équipe", "Quitter l'équipe ?")
            }
          >
            Quitter
          </button>
        )}
        {(isLeader || isAdmin) && (
          <button
            className="btn btn-danger btn-sm"
            onClick={() =>
              runAction(
                () => api.delete(`/teams/${team._id}`),
                'Équipe supprimée',
                'Supprimer définitivement cette équipe ?'
              )
            }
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

      {/* Coach IA : visible pour les membres de l'équipe (et l'admin) si le projet est décrit */}
      {(isMember || isAdmin) && team.projectTitle && <PitchCoach teamId={team._id} />}

      {showEvaluation && (
        <EvaluationForm
          teamId={team._id}
          onCancel={() => setShowEvaluation(false)}
          onDone={() => {
            setShowEvaluation(false);
            dispatch(showToast({ message: `Note enregistrée pour ${team.name} ⭐` }));
            onChanged();
          }}
        />
      )}
    </article>
  );
}
