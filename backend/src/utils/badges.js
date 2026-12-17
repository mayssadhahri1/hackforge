// Les badges : une règle (fonction) par badge.
// Ils sont CALCULÉS à partir des statistiques à chaque lecture (jamais stockés à la main) :
// impossible d'avoir un badge "faux" ou oublié. Fonction pure -> testée par les tests unitaires.
const BADGES = [
  {
    key: 'first',
    icon: '🚀',
    label: 'Premier pas',
    description: 'Participer à un premier hackathon',
    rule: (s) => s.hackathons >= 1
  },
  {
    key: 'leader',
    icon: '👑',
    label: 'Leader',
    description: 'Créer et diriger une équipe',
    rule: (s) => s.ledTeams >= 1
  },
  {
    key: 'veteran',
    icon: '🔥',
    label: 'Vétéran',
    description: 'Participer à 3 hackathons',
    rule: (s) => s.hackathons >= 3
  },
  {
    key: 'perfect',
    icon: '⭐',
    label: 'Note parfaite',
    description: 'Obtenir une moyenne de 36/40 ou plus',
    rule: (s) => s.bestScore >= 36
  },
  {
    key: 'winner',
    icon: '🥇',
    label: 'Vainqueur',
    description: 'Finir 1er du classement d’un hackathon terminé',
    rule: (s) => s.wins >= 1
  },
  {
    key: 'complete',
    icon: '🧩',
    label: 'Profil complet',
    description: 'Renseigner bio, compétences et GitHub',
    rule: (s) => Boolean(s.profileComplete)
  }
];

// On applique chaque règle aux statistiques : unlocked = true / false
const computeBadges = (stats) => BADGES.map(({ rule, ...badge }) => ({ ...badge, unlocked: rule(stats) }));

module.exports = { BADGES, computeBadges };
