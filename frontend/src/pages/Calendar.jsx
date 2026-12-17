import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { STATUS, formatDate, getErrorMessage, icsUrl } from '../utils/helpers';
import { Alert } from '../components/Feedback';

const WEEK_DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

// ===== Petites fonctions de dates (calendrier codé "à la main", sans librairie) =====

// Clé "AAAA-MM-JJ" d'un jour LOCAL (sert à comparer des jours sans les heures)
const dayKey = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

// Ajoute n jours à une date (sans modifier l'originale)
const addDays = (date, n) => {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + n);
  return copy;
};

// Lundi de la semaine d'une date (getDay : 0 = dimanche, 1 = lundi...)
const startOfWeek = (date) => {
  const shift = (date.getDay() + 6) % 7; // nombre de jours depuis lundi
  return addDays(new Date(date.getFullYear(), date.getMonth(), date.getDate()), -shift);
};

// Les jours à afficher : 6 semaines (42 cases) en vue mois, 7 jours en vue semaine
const buildDays = (cursor, view) => {
  const first =
    view === 'month' ? startOfWeek(new Date(cursor.getFullYear(), cursor.getMonth(), 1)) : startOfWeek(cursor);
  const count = view === 'month' ? 42 : 7;
  return Array.from({ length: count }, (_, i) => addDays(first, i));
};

// Un hackathon a-t-il lieu ce jour-là ? (les dates de l'API sont des jours UTC "AAAA-MM-JJ...")
const happensOn = (hackathon, key) => hackathon.startDate.slice(0, 10) <= key && key <= hackathon.endDate.slice(0, 10);

export default function Calendar() {
  const [view, setView] = useState('month'); // 'month' | 'week'
  const [cursor, setCursor] = useState(() => new Date()); // date de référence affichée
  const [todayKey] = useState(() => dayKey(new Date())); // aujourd'hui, calculé une seule fois
  const [selected, setSelected] = useState(todayKey); // jour cliqué
  const [hackathons, setHackathons] = useState([]);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const days = buildDays(cursor, view);
  const from = dayKey(days[0]);
  const to = dayKey(days[days.length - 1]);

  // Rechargement quand la période affichée change (from / to dans les dépendances)
  useEffect(() => {
    const fetchCalendar = async () => {
      try {
        setError('');
        const res = await api.get('/hackathons/calendar', { params: { from, to: `${to}T23:59:59` } });
        setHackathons(res.data);
      } catch (err) {
        setError(getErrorMessage(err));
      }
    };
    fetchCalendar();
  }, [from, to]);

  // Navigation : mois/semaine précédent(e) ou suivant(e)
  const move = (direction) => {
    if (view === 'month') {
      setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + direction, 1));
    } else {
      setCursor(addDays(cursor, 7 * direction));
    }
  };

  const goToday = () => {
    setCursor(new Date());
    setSelected(todayKey);
  };

  const title =
    view === 'month'
      ? cursor.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
      : `Semaine du ${days[0].toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`;

  const selectedEvents = hackathons.filter((h) => happensOn(h, selected));
  const selectedLabel = new Date(`${selected}T12:00:00`).toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  });

  return (
    <>
      <div className="row-between page-title">
        <div>
          <span className="eyebrow">// planning du club</span>
          <h2>Calendrier des hackathons</h2>
        </div>
        <div className="legend">
          <span className="legend-item ev-a_venir">À venir</span>
          <span className="legend-item ev-en_cours">En cours</span>
          <span className="legend-item ev-termine">Terminé</span>
        </div>
      </div>

      <Alert>{error}</Alert>

      <div className="calendar-layout">
        <section className="card calendar">
          <div className="calendar-toolbar">
            <div className="calendar-nav">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => move(-1)} aria-label="Précédent">
                ←
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={goToday}>
                Aujourd'hui
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => move(1)} aria-label="Suivant">
                →
              </button>
            </div>
            <h3 className="calendar-title">{title}</h3>
            <div className="filters">
              <button
                type="button"
                className={view === 'month' ? 'chip chip-active' : 'chip'}
                onClick={() => setView('month')}
              >
                Mois
              </button>
              <button
                type="button"
                className={view === 'week' ? 'chip chip-active' : 'chip'}
                onClick={() => setView('week')}
              >
                Semaine
              </button>
            </div>
          </div>

          <div className="calendar-grid calendar-head">
            {WEEK_DAYS.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>

          <div className={view === 'month' ? 'calendar-grid' : 'calendar-grid calendar-week'}>
            {days.map((day) => {
              const key = dayKey(day);
              const events = hackathons.filter((h) => happensOn(h, key));
              const outside = view === 'month' && day.getMonth() !== cursor.getMonth();
              // En vue mois, on montre 2 événements max par case (+N pour le reste)
              const visible = view === 'month' ? events.slice(0, 2) : events;

              const classes = ['calendar-cell'];
              if (outside) classes.push('outside');
              if (key === todayKey) classes.push('today');
              if (key === selected) classes.push('selected');

              return (
                <div
                  key={key}
                  className={classes.join(' ')}
                  onClick={() => setSelected(key)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && setSelected(key)}
                >
                  <span className="calendar-day">{day.getDate()}</span>
                  {visible.map((h) => (
                    <button
                      key={h._id}
                      type="button"
                      className={`calendar-event ev-${h.status}`}
                      title={`${h.title} — ${h.theme}`}
                      onClick={(e) => {
                        e.stopPropagation(); // ne pas sélectionner la case en même temps
                        navigate(`/hackathons/${h._id}`);
                      }}
                    >
                      {h.title}
                    </button>
                  ))}
                  {events.length > visible.length && (
                    <span className="calendar-more">+{events.length - visible.length}</span>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <aside className="card calendar-side">
          <span className="eyebrow">// jour sélectionné</span>
          <h3 className="capitalize">{selectedLabel}</h3>

          {selectedEvents.length === 0 && <p className="muted">Aucun hackathon ce jour-là.</p>}

          {selectedEvents.map((h) => (
            <div key={h._id} className="day-event">
              <span className={STATUS[h.status].className}>{STATUS[h.status].label}</span>
              <strong>{h.title}</strong>
              <span className="small muted">🎯 {h.theme}</span>
              <span className="small muted">
                📅 {formatDate(h.startDate)} → {formatDate(h.endDate)}
              </span>
              <span className="small muted">
                📍 {h.location} · 👥 {h.participantsCount} inscrit(s)
              </span>
              <div className="actions">
                <Link to={`/hackathons/${h._id}`} className="btn btn-primary btn-sm">
                  Voir
                </Link>
                <a
                  href={icsUrl(h._id)}
                  className="btn btn-ghost btn-sm"
                  title="Fichier .ics : Google Agenda, Outlook..."
                >
                  📅 Ajouter à mon agenda
                </a>
              </div>
            </div>
          ))}
        </aside>
      </div>
    </>
  );
}
