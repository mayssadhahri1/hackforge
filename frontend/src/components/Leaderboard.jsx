import { EmptyState } from './Feedback';

const MEDALS = ['🥇', '🥈', '🥉'];

// Télécharge le classement au format CSV (ouvrable dans Excel)
const exportCsv = (rows, title) => {
  const header = 'Rang;Équipe;Projet;Évaluations;Moyenne /40';
  const lines = rows.map((r) => [r.rank, r.name, r.projectTitle || '', r.evaluationsCount, r.averageScore].join(';'));
  // \uFEFF : indique l'encodage UTF-8 à Excel (accents corrects)
  const blob = new Blob(['\uFEFF' + [header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `classement-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
};

// Tableau du classement calculé par l'API (GET /hackathons/:id/leaderboard)
export default function Leaderboard({ rows, title = 'hackathon' }) {
  const evaluated = rows.filter((row) => row.evaluationsCount > 0);

  if (evaluated.length === 0) {
    return <EmptyState icon="🏆" title="Pas encore de classement" text="Le jury n'a encore noté aucune équipe." />;
  }

  return (
    <div className="stack">
      <div className="row-between">
        <span className="muted small">{evaluated.length} équipe(s) classée(s)</span>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => exportCsv(evaluated, title)}>
          ⬇ Exporter en CSV
        </button>
      </div>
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
    </div>
  );
}
