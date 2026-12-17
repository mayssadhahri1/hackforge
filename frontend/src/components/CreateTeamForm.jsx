import { useState } from 'react';
import api from '../services/api';
import { getErrorMessage } from '../utils/helpers';
import { Alert } from './Feedback';

// Valeurs initiales du formulaire (réutilisées pour le vider après envoi)
const EMPTY_FORM = { name: '', projectTitle: '', projectDescription: '', repoUrl: '', neededSkills: '' };

// Formulaire contrôlé de création d'équipe
export default function CreateTeamForm({ hackathonId, onCreated }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  // Un seul gestionnaire pour tous les champs grâce à l'attribut "name"
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError("Le nom de l'équipe est obligatoire");

    try {
      setError('');
      setSending(true);
      // On n'envoie pas le lien GitHub s'il est vide
      const payload = { ...form, hackathonId };
      if (!payload.repoUrl.trim()) delete payload.repoUrl;

      await api.post('/teams', payload);
      setForm(EMPTY_FORM);
      onCreated();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <form className="card form-card" onSubmit={handleSubmit}>
      <h4>Créer mon équipe</h4>
      <Alert>{error}</Alert>

      <div className="grid-2">
        <label>
          Nom de l'équipe *
          <input name="name" value={form.name} onChange={handleChange} placeholder="Alpha" />
        </label>
        <label>
          Titre du projet
          <input name="projectTitle" value={form.projectTitle} onChange={handleChange} placeholder="StudyBot" />
        </label>
      </div>

      <label>
        Description du projet
        <textarea
          name="projectDescription"
          rows="2"
          value={form.projectDescription}
          onChange={handleChange}
          placeholder="Que va faire votre projet ?"
        />
      </label>

      <div className="grid-2">
        <label>
          Compétences recherchées
          <input name="neededSkills" value={form.neededSkills} onChange={handleChange} placeholder="React, Node, Design" />
        </label>
        <label>
          Lien GitHub
          <input name="repoUrl" value={form.repoUrl} onChange={handleChange} placeholder="https://github.com/user/projet" />
        </label>
      </div>

      <button type="submit" className="btn btn-primary" disabled={sending}>
        {sending ? 'Création...' : "Créer l'équipe"}
      </button>
    </form>
  );
}
