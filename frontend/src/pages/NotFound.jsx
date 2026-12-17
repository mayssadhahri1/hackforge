import { useNavigate, Link } from 'react-router-dom';

// Page 404 (route "*") avec retour à la page précédente (challenge S7)
export default function NotFound() {
  const navigate = useNavigate();

  return (
    <div className="empty-state">
      <div className="empty-icon">🧭</div>
      <h1>404</h1>
      <p>Cette page n'existe pas.</p>
      <div className="actions center">
        <button className="btn btn-ghost" onClick={() => navigate(-1)}>
          ← Retour
        </button>
        <Link to="/" className="btn btn-primary">
          Accueil
        </Link>
      </div>
    </div>
  );
}
