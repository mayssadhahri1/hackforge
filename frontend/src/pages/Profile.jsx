import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { showToast } from '../redux/uiSlice';
import api from '../services/api';
import { getErrorMessage } from '../utils/helpers';
import { Loader, Alert } from '../components/Feedback';
import SkillTags from '../components/SkillTags';
import ActivityTimeline from '../components/ActivityTimeline';
import { Link } from 'react-router-dom';

export default function Profile() {
  const [form, setForm] = useState(null);
  const [account, setAccount] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [passwords, setPasswords] = useState({ oldPassword: '', newPassword: '' });
  const [passwordMessage, setPasswordMessage] = useState({ type: '', text: '' });
  const [history, setHistory] = useState(null); // mon historique d'activité
  const dispatch = useDispatch();

  // Historique : ce que j'ai fait + ce qui me concerne (ex : mon équipe a été notée)
  useEffect(() => {
    api
      .get('/activities/me')
      .then((res) => setHistory(res.data))
      .catch(() => setHistory([]));
  }, []);

  // Chargement du profil au montage du composant ([] = une seule fois)
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await api.get('/profiles/me');
        setAccount(res.data.user);
        setForm({
          bio: res.data.bio || '',
          skills: res.data.skills.join(', '), // tableau -> texte pour le champ
          githubUsername: res.data.githubUsername || '',
          phone: res.data.phone || '',
          level: res.data.level
        });
      } catch (err) {
        setMessage({ type: 'error', text: getErrorMessage(err) });
      }
    };
    fetchProfile();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // Les champs vides optionnels ne sont pas envoyés (sinon la regex les refuserait)
      const payload = { bio: form.bio, skills: form.skills, level: form.level };
      if (form.githubUsername.trim()) payload.githubUsername = form.githubUsername.trim();
      if (form.phone.trim()) payload.phone = form.phone.trim();

      const res = await api.put('/profiles/me', payload);
      setForm({ ...form, skills: res.data.skills.join(', ') });
      setMessage({ type: '', text: '' });
      dispatch(showToast({ message: 'Profil enregistré ✅' }));
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err) });
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put('/auth/update-password', passwords);
      setPasswords({ oldPassword: '', newPassword: '' });
      setPasswordMessage({ type: 'success', text: res.data.message });
    } catch (err) {
      setPasswordMessage({ type: 'error', text: getErrorMessage(err) });
    }
  };

  if (!form) return message.text ? <Alert>{message.text}</Alert> : <Loader />;

  // Aperçu des compétences pendant la saisie
  const skillsPreview = form.skills
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div className="profile-layout">
      <aside className="card profile-card">
        <span className="avatar avatar-lg">{account.name.charAt(0).toUpperCase()}</span>
        <h2>{account.name}</h2>
        <p className="muted">{account.email}</p>
        <span className={account.role === 'admin' ? 'badge badge-warning' : 'badge badge-info'}>
          {account.role === 'admin' ? 'Administrateur' : 'Membre'}
        </span>
        <SkillTags skills={skillsPreview} />
        {form.githubUsername && (
          <a href={`https://github.com/${form.githubUsername}`} target="_blank" rel="noreferrer" className="small">
            🔗 github.com/{form.githubUsername}
          </a>
        )}
        <Link to={`/members/${account._id}`} className="btn btn-secondary btn-sm">
          🏅 Mon portfolio & badges
        </Link>
      </aside>

      <div className="stack">
        <form className="card form-card" onSubmit={handleSubmit}>
          <h3>Mon profil</h3>
          <Alert type={message.type}>{message.text}</Alert>

          <label>
            Bio
            <textarea
              name="bio"
              rows="3"
              maxLength={300}
              value={form.bio}
              onChange={handleChange}
              placeholder="Parlez de vous en quelques mots"
            />
          </label>
          <label>
            Compétences (séparées par des virgules)
            <input
              name="skills"
              value={form.skills}
              onChange={handleChange}
              placeholder="React, Node, MongoDB, Design"
            />
          </label>
          <div className="grid-3">
            <label>
              GitHub
              <input
                name="githubUsername"
                value={form.githubUsername}
                onChange={handleChange}
                placeholder="mayssadhahri1"
              />
            </label>
            <label>
              Téléphone
              <input name="phone" value={form.phone} onChange={handleChange} placeholder="8 chiffres" />
            </label>
            <label>
              Niveau
              <select name="level" value={form.level} onChange={handleChange}>
                <option value="debutant">Débutant</option>
                <option value="intermediaire">Intermédiaire</option>
                <option value="avance">Avancé</option>
              </select>
            </label>
          </div>
          <button type="submit" className="btn btn-primary">
            Enregistrer
          </button>
        </form>

        <form className="card form-card" onSubmit={handlePasswordSubmit}>
          <h3>Changer le mot de passe</h3>
          <Alert type={passwordMessage.type}>{passwordMessage.text}</Alert>
          <div className="grid-2">
            <label>
              Ancien mot de passe
              <input
                type="password"
                required
                value={passwords.oldPassword}
                onChange={(e) => setPasswords({ ...passwords, oldPassword: e.target.value })}
              />
            </label>
            <label>
              Nouveau mot de passe
              <input
                type="password"
                required
                minLength={6}
                value={passwords.newPassword}
                onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
              />
            </label>
          </div>
          <button type="submit" className="btn btn-secondary">
            Modifier le mot de passe
          </button>
        </form>

        <section className="card">
          <h3>📜 Mon historique</h3>
          {history ? <ActivityTimeline items={history} /> : <Loader />}
        </section>
      </div>
    </div>
  );
}
