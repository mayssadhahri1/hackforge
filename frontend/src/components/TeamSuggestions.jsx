import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { getErrorMessage } from '../utils/helpers';
import { Alert } from './Feedback';
import SkillTags from './SkillTags';

// Matching : équipes qui recherchent les compétences de l'utilisateur
export default function TeamSuggestions({ hackathonId, refreshKey, onJoin }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  // Rechargé quand le hackathon change ou quand le parent demande un rafraîchissement
  useEffect(() => {
    const fetchSuggestions = async () => {
      try {
        const res = await api.get(`/teams/suggestions/${hackathonId}`);
        setData(res.data);
      } catch (err) {
        setError(getErrorMessage(err));
      }
    };
    fetchSuggestions();
  }, [hackathonId, refreshKey]);

  if (error) return <Alert>{error}</Alert>;
  if (!data) return null;

  // Aucune compétence dans le profil : on invite à compléter le profil
  if (data.mySkills.length === 0) {
    return (
      <div className="card suggestion-hint">
        🧩 Ajoutez vos compétences dans <Link to="/profile">votre profil</Link> pour recevoir des suggestions
        d'équipes.
      </div>
    );
  }

  const matches = data.suggestions.filter((s) => s.score > 0).slice(0, 3);
  if (matches.length === 0) return null;

  return (
    <div className="card suggestions">
      <h4>🧩 Équipes faites pour vous</h4>
      {matches.map((s) => (
        <div key={s.team._id} className="suggestion-row">
          <div>
            <strong>{s.team.name}</strong>
            <span className="muted small"> · {s.freeSpots} place(s) libre(s)</span>
            <SkillTags skills={s.team.neededSkills} highlight={s.matchingSkills} />
          </div>
          <div className="suggestion-score">
            <strong>{s.score}%</strong>
            <button className="btn btn-primary btn-sm" onClick={() => onJoin(s.team._id)}>
              Rejoindre
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
