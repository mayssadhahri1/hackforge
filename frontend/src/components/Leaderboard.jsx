import { EmptyState } from './Feedback';

const MEDALS = ['🥇', '🥈', '🥉'];

// Tableau du classement calculé par l'API (GET /hackathons/:id/leaderboard)
export default function Leaderboard({ rows }) {
  const evaluated = rows.filter((row) => row.evaluationsCount > 0);

  if (evaluated.length === 0) {
    return <EmptyState icon="🏆" title="Pas encore de classement" text="Le jury n'a encore noté aucune équipe." />;
  }

  return (
    <div className="table-wrapper">
      <table className="table">
        <thead>
          <tr>
            <th>Rang</th>
            <th>Équipe</th>
            <th>Projet</th>
            <th>Évaluations</th>
            <th>Moyenne /40</th>
          </tr>
        </thead>
        <tbody>
          {evaluated.map((row, index) => (
            <tr key={row.teamId}>
              <td className="rank">{MEDALS[index] || `#${row.rank}`}</td>
              <td>
                <strong>{row.name}</strong>
              </td>
              <td>{row.projectTitle || '—'}</td>
              <td>{row.evaluationsCount}</td>
              <td>
                <div className="score-bar">
                  <div className="score-fill" style={{ width: `${(row.averageScore / 40) * 100}%` }} />
                  <span>{row.averageScore}</span>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
