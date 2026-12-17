import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { logout } from '../redux/authSlice';
import { useTheme } from '../context/ThemeContext';

// Classe CSS du lien actif (NavLink fournit isActive)
const linkClass = ({ isActive }) => (isActive ? 'nav-link active' : 'nav-link');

export default function Navbar() {
  const user = useSelector((state) => state.auth.user); // lecture du store Redux
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme(); // lecture du contexte

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-logo">&lt;/&gt;</span>
          Hack<span className="brand-accent">Forge</span>
        </Link>

        <nav className="nav-links">
          <NavLink to="/" end className={linkClass}>
            Hackathons
          </NavLink>

          {/* Affichage conditionnel : liens admin seulement pour le rôle admin */}
          {user?.role === 'admin' && (
            <>
              <NavLink to="/admin/hackathons/new" className={linkClass}>
                + Nouveau
              </NavLink>
              <NavLink to="/admin/users" className={linkClass}>
                Utilisateurs
              </NavLink>
            </>
          )}

          <NavLink to="/profile" className={linkClass}>
            Mon profil
          </NavLink>

          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label="Changer de thème"
            title={theme === 'light' ? 'Mode sombre' : 'Mode clair'}
          >
            {theme === 'light' ? '🌙' : '☀️'}
          </button>

          {user && (
            <div className="user-chip">
              <span className="avatar avatar-sm">{user.name.charAt(0).toUpperCase()}</span>
              <span className="user-chip-name">
                {user.name.split(' ')[0]}
                {user.role === 'admin' && <span className="role-tag">admin</span>}
              </span>
              <button type="button" className="logout-btn" onClick={handleLogout} title="Déconnexion">
                ⏻
              </button>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
