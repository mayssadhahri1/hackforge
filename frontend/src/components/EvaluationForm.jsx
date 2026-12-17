import { useState } from 'react';
import api from '../services/api';
import { CRITERIA, getErrorMessage } from '../utils/helpers';
import { Alert } from './Feedback';

// Formulaire du jury (admin) : 4 notes sur 10 + commentaire
export default function EvaluationForm({ teamId, onDone, onCancel }) {
  // Formulaire contrôlé : chaque champ est lié à l'état React
  const [scores, setScores] = useState({ innovation: 5, technique: 5, design: 5, pitch: 5 });
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const total = CRITERIA.reduce((sum, c) => sum + scores[c.key], 0);

  // On crée un NOUVEL objet (immutabilité, S5) au lieu de modifier l'ancien
  const handleScoreChange = (key, value) => {
    setScores({ ...scores, [key]: Number(value) });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setError('');
      setSending(true);
      await api.post('/evaluations', { teamId, scores, comment });
      onDone();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <form className="evaluation-form" onSubmit={handleSubmit}>
      <Alert>{error}</Alert>

      {CRITERIA.map((c) => (
        <label key={c.key} className="range-field">
          <span>
            {c.label} <strong>{scores[c.key]}/10</strong>
          </span>
          <input
            type="range"
            min="0"
            max="10"
            value={scores[c.key]}
            onChange={(e) => handleScoreChange(c.key, e.target.value)}
          />
        </label>
      ))}

      <textarea
        rows="2"
        placeholder="Commentaire du jury (optionnel)"
        maxLength={500}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
      />

      <div className="row-between">
        <span className="muted">
          Total : <strong>{total}/40</strong>
        </span>
        <div className="actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>
            Annuler
          </button>
          <button type="submit" className="btn btn-primary btn-sm" disabled={sending}>
            {sending ? 'Envoi...' : 'Valider la note'}
          </button>
        </div>
      </div>
    </form>
  );
}
