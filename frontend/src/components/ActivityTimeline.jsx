import { Link } from 'react-router-dom';
import { ACTIVITY, timeAgo } from '../utils/helpers';

// Frise chronologique (timeline) des activités : utilisée dans le Profil et le journal admin
export default function ActivityTimeline({ items, emptyText = 'Aucune activité pour le moment.' }) {
  if (items.length === 0) return <p className="muted">{emptyText}</p>;

  return (
    <ol className="timeline">
      {items.map((item) => {
        const meta = ACTIVITY[item.action] || { icon: '•', label: item.action };
        return (
          <li key={item._id} className="timeline-item">
            <span className="timeline-icon" title={meta.label}>
              {meta.icon}
            </span>
            <div className="timeline-body">
              <p>
                <strong>{item.actorName}</strong> {item.label}
              </p>
              <span className="small muted" title={new Date(item.createdAt).toLocaleString('fr-FR')}>
                {timeAgo(item.createdAt)}
                {item.link && (
                  <>
                    {' · '}
                    <Link to={item.link}>voir</Link>
                  </>
                )}
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
