import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import api from '../services/api';

// Palette de commandes façon "VS Code" : Ctrl + K pour chercher et aller n'importe où
export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [hackathons, setHackathons] = useState([]);
  const [selected, setSelected] = useState(0);
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);

  // 1. Raccourci clavier global Ctrl/Cmd + K (écouteur + NETTOYAGE, challenge 3 de la S5)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuery('');
        setSelected(0);
        setOpen((prev) => !prev);
      }
      if (e.key === 'Escape') setOpen(false);
    };
    // Permet d'ouvrir la palette depuis un bouton (événement personnalisé)
    const handleOpen = () => {
      setQuery('');
      setSelected(0);
      setOpen(true);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('open-command-palette', handleOpen);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('open-command-palette', handleOpen);
    };
  }, []);

  // 2. À l'ouverture : on place le curseur dans le champ et on charge les hackathons
  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    api
      .get('/hackathons', { params: { limit: 50 } })
      .then((res) => setHackathons(res.data.hackathons))
      .catch(() => setHackathons([]));
  }, [open]);

  if (!open) return null;

  // 3. Liste des commandes : pages + chaque hackathon
  const pages = [
    { label: 'Accueil — tous les hackathons', hint: 'page', path: '/' },
    { label: 'Calendrier des hackathons', hint: 'page', path: '/calendar' },
    { label: 'Mon profil', hint: 'page', path: '/profile' },
    { label: 'Mon portfolio et mes badges', hint: 'page', path: `/members/${user?._id}` }
  ];
  if (user?.role === 'admin') {
    pages.push(
      { label: "Journal d'activité", hint: 'admin', path: '/admin/activity' },
      { label: 'Tableau de bord', hint: 'admin', path: '/admin' },
      { label: 'Créer un hackathon', hint: 'admin', path: '/admin/hackathons/new' },
      { label: 'Gérer les utilisateurs', hint: 'admin', path: '/admin/users' }
    );
  }
  const hackathonItems = hackathons.map((h) => ({ label: h.title, hint: h.theme, path: `/hackathons/${h._id}` }));

  const q = query.trim().toLowerCase();
  const results = [...pages, ...hackathonItems].filter(
    (item) => item.label.toLowerCase().includes(q) || item.hint.toLowerCase().includes(q)
  );

  const go = (item) => {
    setOpen(false);
    navigate(item.path);
  };

  // Navigation au clavier dans la liste (flèches + Entrée)
  const handleInputKey = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelected((s) => Math.min(s + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelected((s) => Math.max(s - 1, 0));
    } else if (e.key === 'Enter' && results[selected]) {
      go(results[selected]);
    }
  };

  return (
    <div className="palette-backdrop" onClick={() => setOpen(false)}>
      <div className="palette glass" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Recherche rapide">
        <div className="palette-input-row">
          <span className="palette-prompt">&gt;_</span>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelected(0);
            }}
            onKeyDown={handleInputKey}
            placeholder="Rechercher une page ou un hackathon..."
          />
          <kbd>Échap</kbd>
        </div>

        <ul className="palette-list">
          {results.length === 0 && <li className="palette-empty">Aucun résultat</li>}
          {results.map((item, index) => (
            <li
              key={item.path}
              className={index === selected ? 'palette-item active' : 'palette-item'}
              onMouseEnter={() => setSelected(index)}
              onClick={() => go(item)}
            >
              <span>{item.label}</span>
              <span className="palette-hint">{item.hint}</span>
            </li>
          ))}
        </ul>

        <div className="palette-footer">
          <span>
            <kbd>↑</kbd> <kbd>↓</kbd> naviguer
          </span>
          <span>
            <kbd>Entrée</kbd> ouvrir
          </span>
          <span>
            <kbd>Ctrl</kbd> + <kbd>K</kbd> ouvrir / fermer
          </span>
        </div>
      </div>
    </div>
  );
}
