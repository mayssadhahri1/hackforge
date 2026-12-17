import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { timeAgo } from '../utils/helpers';

// Libellé de chaque type de notification (info-bulle de la pastille de couleur)
const TYPE_LABELS = {
  reminder: 'Rappel',
  team: 'Équipe',
  evaluation: 'Évaluation',
  hackathon: 'Hackathon',
  system: 'Compte'
};

// Cloche 🔔 de la barre de navigation : badge "non lues" + menu déroulant
export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState({ unread: 0, notifications: [] });
  const boxRef = useRef(null);
  const navigate = useNavigate();

  // Chargement des notifications (utilisé par les boutons)
  const load = async () => {
    try {
      const res = await api.get('/notifications');
      setData(res.data);
    } catch {
      // En cas d'erreur réseau, on garde simplement l'ancienne liste
    }
  };

  // Au montage + toutes les 30 secondes (polling), avec NETTOYAGE du minuteur
  useEffect(() => {
    let active = true; // évite de modifier l'état après le démontage du composant
    const fetchNotifications = async () => {
      try {
        const res = await api.get('/notifications');
        if (active) setData(res.data);
      } catch {
        // on réessaiera au prochain tour
      }
    };
    fetchNotifications();
    const intervalId = setInterval(fetchNotifications, 30000);
    return () => {
      active = false;
      clearInterval(intervalId);
    };
  }, []);

  // Fermer le menu quand on clique en dehors (écouteur ajouté seulement quand il est ouvert)
  useEffect(() => {
    if (!open) return;
    const handleClick = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [open]);

  const toggle = () => {
    if (!open) load(); // on rafraîchit à l'ouverture
    setOpen(!open);
  };

  const openNotification = async (notification) => {
    if (!notification.read) {
      // Mise à jour "optimiste" : l'interface change tout de suite, l'API suit
      setData((prev) => ({
        unread: Math.max(prev.unread - 1, 0),
        notifications: prev.notifications.map((n) => (n._id === notification._id ? { ...n, read: true } : n))
      }));
      api.patch(`/notifications/${notification._id}/read`).catch(() => load());
    }
    setOpen(false);
    if (notification.link) navigate(notification.link);
  };

  const markAllRead = async () => {
    setData((prev) => ({ unread: 0, notifications: prev.notifications.map((n) => ({ ...n, read: true })) }));
    try {
      await api.patch('/notifications/read-all');
    } catch {
      load();
    }
  };

  return (
    <div className="bell" ref={boxRef}>
      <button
        type="button"
        className="bell-btn"
        onClick={toggle}
        aria-label={`Notifications (${data.unread} non lues)`}
        title="Notifications"
      >
        🔔
        {data.unread > 0 && <span className="bell-count">{data.unread > 9 ? '9+' : data.unread}</span>}
      </button>

      {open && (
        <div className="bell-menu glass" role="menu">
          <div className="bell-head">
            <strong>Notifications</strong>
            {data.unread > 0 && (
              <button type="button" className="link-btn" onClick={markAllRead}>
                ✓ Tout lire
              </button>
            )}
          </div>

          {data.notifications.length === 0 && <p className="bell-empty">Aucune notification pour le moment 🎈</p>}

          <ul className="bell-list">
            {data.notifications.map((n) => (
              <li key={n._id}>
                <button
                  type="button"
                  className={n.read ? 'bell-item' : 'bell-item unread'}
                  onClick={() => openNotification(n)}
                >
                  {/* Le message commence déjà par un emoji : on affiche juste une pastille de couleur selon le type */}
                  <span className={`bell-type bell-${n.type}`} title={TYPE_LABELS[n.type]} />
                  <span className="bell-text">
                    <span>{n.message}</span>
                    <span className="small muted">{timeAgo(n.createdAt)}</span>
                  </span>
                  {!n.read && <span className="bell-dot" />}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
