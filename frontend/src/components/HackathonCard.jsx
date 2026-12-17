import { Link } from 'react-router-dom';
import { STATUS, formatDate } from '../utils/helpers';

// Carte réutilisable : résumé d'un hackathon dans la liste (props = données reçues du parent)
export default function HackathonCard({ hackathon }) {
  const status = STATUS[hackathon.status];
  const count = hackathon.participants.length;

  return (
    <Link to={`/hackathons/${hackathon._id}`} className="card hackathon-card">
      <div className="card-top">
        <span className={status.className}>{status.label}</span>
        <span className="muted small">
          👥 {count} inscrit{count > 1 ? 's' : ''}
        </span>
      </div>

      <h3>{hackathon.title}</h3>
      <p className="theme-line">🎯 {hackathon.theme}</p>

      <div className="card-meta">
        <span>📅 {formatDate(hackathon.startDate)}</span>
        <span>📍 {hackathon.location}</span>
      </div>

      <span className="card-link">Voir le détail →</span>
    </Link>
  );
}
