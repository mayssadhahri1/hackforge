import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';

// Inverse de ProtectedRoute : les pages /login et /register sont réservées aux visiteurs.
// Un utilisateur déjà connecté est renvoyé vers l'accueil.
export default function GuestRoute({ children }) {
  const user = useSelector((state) => state.auth.user);

  if (user) {
    return <Navigate to="/" replace />;
  }

  return children;
}
