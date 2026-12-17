import { useState } from 'react';
import { useDispatch } from 'react-redux';
import api from '../services/api';
import { getErrorMessage } from '../utils/helpers';
import { showToast } from '../redux/uiSlice';
import { Alert } from './Feedback';

// Valeurs initiales du formulaire (réutilisées pour le vider après envoi)
const EMPTY_FORM = { name: '', projectTitle: '', projectDescription: '', repoUrl: '', neededSkills: '' };

// Formulaire contrôlé de création d'équipe + idées de projet générées par Gemini
export default function CreateTeamForm({ hackathonId, onCreated }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [ideas, setIdeas] = useState([]);
  const [loadingIdeas, setLoadingIdeas] = useState(false);
  const dispatch = useDispatch();

  // Un seul gestionnaire pour tous les champs grâce à l'attribut "name"
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // Demande 3 idées de projet à l'IA (selon le thème du hackathon et les compétences saisies)
  const askIdeas = async () => {
    try {
      setError('');
      setLoadingIdeas(true);
      const res = await api.post('/ai/project-ideas', { hackathonId, skills: form.neededSkills });
      setIdeas(res.data.ideas);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoadingIdeas(false);
    }
  };

  // Remplit le formulaire avec l'idée choisie
  const applyIdea = (idea) => {
    setForm({
      ...form,
      projectTitle: idea.title,
      projectDescription: idea.pitch,
      neededSkills: idea.skills.join(', ')
    });
    setIdeas([]);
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
      dispatch(showToast({ message: `Équipe « ${form.name} » créée 🚀` }));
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
      <div className="row-between">
        <h4>Créer mon équipe</h4>
        <button type="button" className="btn btn-ai btn-sm" onClick={askIdeas} disabled={loadingIdeas}>
          {loadingIdeas ? 'Réflexion...' : '✨ Idées de projet IA'}
        </button>
      </div>
      <Alert>{error}</Alert>

      {/* Idées proposées par Gemini (affichage conditionnel) */}
      {ideas.length > 0 && (
        <div className="ideas">
          {ideas.map((idea) => (
            <div key={idea.title} className="idea">
              <div>
                <strong>{idea.title}</strong>
                <p className="small muted">{idea.pitch}</p>
                <span className="small mono">{idea.skills.join(' · ')}</span>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => applyIdea(idea)}>
                Utiliser
              </button>
            </div>
          ))}
        </div>
      )}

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
          <input
            name="neededSkills"
            value={form.neededSkills}
            onChange={handleChange}
            placeholder="React, Node, Design"
          />
        </label>
        <label>
          Lien GitHub
          <input
            name="repoUrl"
            value={form.repoUrl}
            onChange={handleChange}
            placeholder="https://github.com/user/projet"
          />
        </label>
      </div>

      <button type="submit" className="btn btn-primary" disabled={sending}>
        {sending ? 'Création...' : "Créer l'équipe"}
      </button>
    </form>
  );
}
