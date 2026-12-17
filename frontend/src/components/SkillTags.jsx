// Affiche une liste de compétences sous forme de petites étiquettes
// highlight : compétences à mettre en valeur (ex : celles qui matchent)
export default function SkillTags({ skills = [], highlight = [] }) {
  if (skills.length === 0) return null;

  const highlighted = highlight.map((s) => s.toLowerCase());

  return (
    <div className="tags">
      {skills.map((skill) => (
        <span key={skill} className={highlighted.includes(skill.toLowerCase()) ? 'tag tag-match' : 'tag'}>
          {skill}
        </span>
      ))}
    </div>
  );
}
