// Petits composants réutilisables pour les états de chargement, d'erreur et vides

export function Loader({ text = 'Chargement...' }) {
  return (
    <div className="loader">
      <span className="spinner" />
      {text}
    </div>
  );
}

export function Alert({ type = 'error', children }) {
  if (!children) return null; // rien à afficher
  return <div className={`alert alert-${type}`}>{children}</div>;
}

export function EmptyState({ icon = '📭', title, text }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">{icon}</div>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
    </div>
  );
}
