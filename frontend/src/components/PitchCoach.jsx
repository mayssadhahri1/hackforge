import { useState } from 'react';
import api from '../services/api';
import { getErrorMessage } from '../utils/helpers';
import { Alert } from './Feedback';

// Coach IA (Gemini) : donne une note /10 au pitch de l'équipe avec ses points forts et à améliorer
export default function PitchCoach({ teamId }) {
  const [review, setReview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const askReview = async () => {
    try {
      setError('');
      setLoading(true);
      const res = await api.post(`/ai/pitch-review/${teamId}`);
      setReview(res.data); // { score, strengths, improvements, demo }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ai-box">
      {!review && (
        <button type="button" className="btn btn-ai btn-sm" onClick={askReview} disabled={loading}>
          {loading ? 'Analyse en cours...' : '🎤 Coach IA : évaluer notre pitch'}
        </button>
      )}
      <Alert>{error}</Alert>

      {review && (
        <div className="ai-result">
          <div className="row-between">
            <span className="ai-tag">✨ Coach IA {review.demo && '· démo'}</span>
            <strong className="ai-score">{review.score}/10</strong>
          </div>
          <p className="small">
            <strong>Points forts</strong>
          </p>
          <ul>
            {review.strengths.map((s) => (
              <li key={s}>✔ {s}</li>
            ))}
          </ul>
          <p className="small">
            <strong>À améliorer</strong>
          </p>
          <ul>
            {review.improvements.map((s) => (
              <li key={s}>➜ {s}</li>
            ))}
          </ul>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setReview(null)}>
            Fermer
          </button>
        </div>
      )}
    </div>
  );
}
