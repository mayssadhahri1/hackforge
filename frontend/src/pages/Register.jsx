import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { loginSuccess } from '../redux/authSlice';
import { getErrorMessage } from '../utils/helpers';
import { Alert } from '../components/Feedback';
import AuthShell from '../components/AuthShell';

// Force du mot de passe sur 4 (longueur, majuscule, chiffre, caractère spécial)
const passwordStrength = (password) => {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  return score;
};
const STRENGTH_LABELS = ['Très faible', 'Faible', 'Moyen', 'Bon', 'Excellent'];

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  // Un seul gestionnaire pour tous les champs (attribut "name")
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const strength = passwordStrength(form.password);

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validation côté client avant d'appeler l'API
    if (form.password.length < 6) return setError('Le mot de passe doit contenir au moins 6 caractères');
    if (form.password !== form.confirm) return setError('Les deux mots de passe ne correspondent pas');

    try {
      setError('');
      setSending(true);
      const { name, email, password } = form;
      const res = await api.post('/auth/register', { name, email, password });
      // Après l'inscription, l'utilisateur est directement connecté
      dispatch(loginSuccess({ token: res.data.token, user: res.data.user }));
      navigate('/profile');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <AuthShell>
      <form className="auth-card" onSubmit={handleSubmit}>
        <span className="eyebrow">// inscription</span>
        <h2>Rejoindre le club 🚀</h2>
        <p className="muted">Créez votre compte en 30 secondes, puis complétez votre profil.</p>

        <Alert>{error}</Alert>

        <label>
          Nom complet
          <input
            name="name"
            required
            autoComplete="name"
            value={form.name}
            onChange={handleChange}
            placeholder="Mayssa Dhahri"
          />
        </label>
        <label>
          Email
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            value={form.email}
            onChange={handleChange}
            placeholder="vous@exemple.tn"
          />
        </label>

        <div className="grid-2">
          <label>
            Mot de passe
            <input
              name="password"
              type="password"
              required
              autoComplete="new-password"
              value={form.password}
              onChange={handleChange}
            />
          </label>
          <label>
            Confirmation
            <input
              name="confirm"
              type="password"
              required
              autoComplete="new-password"
              value={form.confirm}
              onChange={handleChange}
            />
          </label>
        </div>

        {/* Indicateur de force du mot de passe (affichage conditionnel) */}
        {form.password && (
          <div className="strength">
            <div className="strength-bars">
              {[1, 2, 3, 4].map((level) => (
                <span key={level} className={level <= strength ? `strength-bar on-${strength}` : 'strength-bar'} />
              ))}
            </div>
            <span className="small muted">{STRENGTH_LABELS[strength]}</span>
          </div>
        )}

        <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={sending}>
          {sending ? 'Création...' : 'Créer mon compte →'}
        </button>

        <p className="auth-switch">
          Déjà inscrit(e) ? <Link to="/login">Se connecter</Link>
        </p>
      </form>
    </AuthShell>
  );
}
