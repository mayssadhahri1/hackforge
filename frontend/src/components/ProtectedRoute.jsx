import { Navigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';

// Gardien de route (S8) : bloque l'accès si l'utilisateur n'est pas connecté
// adminOnly : bloque aussi si l'utilisateur n'est pas administrateur
export default function ProtectedRoute({ children, adminOnly = false }) {
  const user = useSelector((state) => state.auth.user);
  const location = useLocation();

  // Visiteur non connecté : redirection vers /login (on retient la page demandée)
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  // Connecté mais pas admin : retour à l'accueil
  if (adminOnly && user.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return children;
}
