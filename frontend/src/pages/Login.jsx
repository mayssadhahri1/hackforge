import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import api from '../services/api';
import { loginSuccess } from '../redux/authSlice';
import { getErrorMessage } from '../utils/helpers';
import { Alert } from '../components/Feedback';
import AuthShell from '../components/AuthShell';

export default function Login() {
  // Formulaire contrôlé : la valeur des champs vient de l'état React
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  // Page d'origine (si l'utilisateur a été redirigé par ProtectedRoute)
  const from = location.state?.from || '/';

  const handleSubmit = async (e) => {
    e.preventDefault(); // empêche le rechargement de la page
    try {
      setError('');
      setSending(true);
      const res = await api.post('/auth/login', { email, password });
      // On envoie { token, user } au store Redux (visible dans Redux DevTools)
      dispatch(loginSuccess({ token: res.data.token, user: res.data.user }));
      navigate(from, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <AuthShell>
      <form className="auth-card" onSubmit={handleSubmit}>
        <span className="eyebrow">// connexion</span>
        <h2>Bon retour parmi nous 👋</h2>
        <p className="muted">Connectez-vous pour rejoindre vos hackathons et votre équipe.</p>

        <Alert>{error}</Alert>

        <label>
          Email
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="vous@exemple.tn"
          />
        </label>

        <label>
          Mot de passe
          <div className="password-field">
            <input
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
            >
              {showPassword ? '🙈' : '👁️'}
            </button>
          </div>
        </label>

        <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={sending}>
          {sending ? 'Connexion...' : 'Se connecter →'}
        </button>

        <p className="auth-switch">
          Pas encore de compte ? <Link to="/register">Créer un compte</Link>
        </p>
      </form>
    </AuthShell>
  );
}
