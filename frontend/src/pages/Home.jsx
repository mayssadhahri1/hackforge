import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { getErrorMessage } from '../utils/helpers';
import HackathonCard from '../components/HackathonCard';
import { Loader, Alert, EmptyState } from '../components/Feedback';

const FILTERS = [
  { value: '', label: 'Tous' },
  { value: 'a_venir', label: 'À venir' },
  { value: 'en_cours', label: 'En cours' },
  { value: 'termine', label: 'Terminés' }
];

export default function Home() {
  const user = useSelector((state) => state.auth.user);

  // Triptyque d'état asynchrone (S7) : données, chargement, erreur
  const [hackathons, setHackathons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filtres et pagination
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Effet 1 : on attend 400 ms après la dernière frappe avant de lancer la recherche
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timeoutId); // nettoyage : annule l'ancien timer
  }, [searchInput]);

  // Effet 2 : appel de l'API à chaque changement de recherche, filtre ou page
  useEffect(() => {
    const fetchHackathons = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await api.get('/hackathons', { params: { search, status, page, limit: 6 } });
        setHackathons(res.data.hackathons);
        setPages(res.data.pages || 1);
        setTotal(res.data.total);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    fetchHackathons();
  }, [search, status, page]);

  const changeStatus = (value) => {
    setStatus(value);
    setPage(1);
  };

  return (
    <>
      <section className="hero">
        <span className="live-pill">
          <span className="live-dot" /> &gt; hello, {user.name.split(' ')[0].toLowerCase()}_
        </span>
        <h1>
          Construisez, collaborez, <span className="gradient-text">gagnez.</span>
        </h1>
        <p>
          Inscrivez-vous à un hackathon, formez votre équipe selon vos compétences et présentez votre projet au
          jury.
        </p>
        <div className="hero-stats">
          <div className="stat">
            <strong>{total}</strong>
            <span>hackathon{total > 1 ? 's' : ''}</span>
          </div>
          <div className="stat">
            <strong>4</strong>
            <span>critères du jury</span>
          </div>
          <div className="stat">
            <strong>/40</strong>
            <span>note maximale</span>
          </div>
        </div>
        {user.role === 'admin' && (
          <Link to="/admin/hackathons/new" className="btn btn-primary">
            + Créer un hackathon
          </Link>
        )}
      </section>

      <div className="toolbar">
        <input
          className="search-input"
          type="search"
          placeholder="🔍 Rechercher un hackathon..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <div className="filters">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              className={status === f.value ? 'chip chip-active' : 'chip'}
              onClick={() => changeStatus(f.value)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Affichage conditionnel selon l'état de la requête */}
      {loading && <Loader text="Chargement des hackathons..." />}
      {!loading && error && <Alert>{error}</Alert>}
      {!loading && !error && hackathons.length === 0 && (
        <EmptyState icon="🔎" title="Aucun hackathon trouvé" text="Essayez une autre recherche ou un autre filtre." />
      )}

      {!loading && !error && hackathons.length > 0 && (
        <>
          <div className="grid-cards">
            {hackathons.map((h) => (
              <HackathonCard key={h._id} hackathon={h} />
            ))}
          </div>

          {pages > 1 && (
            <div className="pagination">
              <button className="btn btn-ghost btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>
                ← Précédent
              </button>
              <span>
                Page {page} / {pages}
              </span>
              <button className="btn btn-ghost btn-sm" disabled={page === pages} onClick={() => setPage(page + 1)}>
                Suivant →
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}
