import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { showToast } from '../../redux/uiSlice';
import api from '../../services/api';
import { getErrorMessage, toInputDate } from '../../utils/helpers';
import { Loader, Alert } from '../../components/Feedback';

const EMPTY_FORM = {
  title: '',
  theme: '',
  description: '',
  location: 'En ligne',
  startDate: '',
  endDate: '',
  maxTeamSize: 4,
  status: 'a_venir'
};

// Même formulaire pour CRÉER (pas d'id dans l'URL) et MODIFIER (id présent)
export default function HackathonForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(isEdit);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingAI, setLoadingAI] = useState(false);
  const dispatch = useDispatch();

  // En mode modification : on pré-remplit le formulaire avec les données existantes
  useEffect(() => {
    if (!isEdit) return;
    const fetchHackathon = async () => {
      try {
        const res = await api.get(`/hackathons/${id}`);
        const h = res.data;
        setForm({
          title: h.title,
          theme: h.theme,
          description: h.description,
          location: h.location,
          startDate: toInputDate(h.startDate),
          endDate: toInputDate(h.endDate),
          maxTeamSize: h.maxTeamSize,
          status: h.status
        });
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    fetchHackathon();
  }, [id, isEdit]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // Assistant Gemini (TP 9) : rédige la description à partir du titre et du thème
  const handleGenerateAI = async () => {
    if (form.title.trim().length < 3 || !form.theme.trim()) {
      return setError("Saisissez d'abord le titre et le thème");
    }
    try {
      setError('');
      setLoadingAI(true);
      const res = await api.post('/ai/hackathon-description', { title: form.title, theme: form.theme });
      setForm({ ...form, description: res.data.text });
      dispatch(
        showToast({
          type: 'info',
          message: res.data.demo ? 'Description générée (mode démo)' : 'Description générée par Gemini ✨'
        })
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoadingAI(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.endDate <= form.startDate) return setError('La date de fin doit être après la date de début');

    try {
      setError('');
      setSending(true);
      const payload = { ...form, maxTeamSize: Number(form.maxTeamSize) };
      // POST pour créer, PUT pour modifier
      const res = isEdit ? await api.put(`/hackathons/${id}`, payload) : await api.post('/hackathons', payload);
      dispatch(showToast({ message: isEdit ? 'Hackathon mis à jour' : 'Hackathon créé 🎉' }));
      navigate(`/hackathons/${res.data._id}`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  if (loading) return <Loader />;

  return (
    <form className="card form-card narrow" onSubmit={handleSubmit}>
      <h2>{isEdit ? 'Modifier le hackathon' : 'Nouveau hackathon'}</h2>
      <Alert>{error}</Alert>

      <div className="grid-2">
        <label>
          Titre *
          <input
            name="title"
            required
            minLength={3}
            value={form.title}
            onChange={handleChange}
            placeholder="Hack IA Sousse"
          />
        </label>
        <label>
          Thème *
          <input
            name="theme"
            required
            value={form.theme}
            onChange={handleChange}
            placeholder="Intelligence artificielle"
          />
        </label>
      </div>

      <label>
        <span className="row-between">
          Description
          <button type="button" className="btn btn-ai btn-sm" onClick={handleGenerateAI} disabled={loadingAI}>
            {loadingAI ? 'Rédaction...' : '✨ Rédiger avec Gemini'}
          </button>
        </span>
        <textarea name="description" rows="5" maxLength={2000} value={form.description} onChange={handleChange} />
      </label>

      <div className="grid-3">
        <label>
          Date de début *
          <input type="date" name="startDate" required value={form.startDate} onChange={handleChange} />
        </label>
        <label>
          Date de fin *
          <input type="date" name="endDate" required value={form.endDate} onChange={handleChange} />
        </label>
        <label>
          Lieu
          <input name="location" value={form.location} onChange={handleChange} />
        </label>
      </div>

      <div className="grid-2">
        <label>
          Taille max. d'une équipe
          <input type="number" name="maxTeamSize" min="2" max="6" value={form.maxTeamSize} onChange={handleChange} />
        </label>
        <label>
          Statut
          <select name="status" value={form.status} onChange={handleChange}>
            <option value="a_venir">À venir</option>
            <option value="en_cours">En cours</option>
            <option value="termine">Terminé</option>
          </select>
        </label>
      </div>

      <div className="actions">
        <button type="button" className="btn btn-ghost" onClick={() => navigate(-1)}>
          Annuler
        </button>
        <button type="submit" className="btn btn-primary" disabled={sending}>
          {sending ? 'Enregistrement...' : isEdit ? 'Enregistrer' : 'Créer le hackathon'}
        </button>
      </div>
    </form>
  );
}
