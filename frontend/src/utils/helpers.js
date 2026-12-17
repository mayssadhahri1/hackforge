// Fonctions utilitaires partagées par plusieurs composants
import api from '../services/api';

// Message d'erreur lisible à partir d'une erreur Axios
export const getErrorMessage = (err) =>
  err.response?.data?.message || 'Impossible de joindre le serveur. Vérifiez votre connexion.';

// Date au format français : "1 mars 2027"
export const formatDate = (date) =>
  new Date(date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

// Date au format attendu par <input type="date"> : "2027-03-01"
export const toInputDate = (date) => (date ? new Date(date).toISOString().slice(0, 10) : '');

// Libellés et couleurs des statuts d'un hackathon
export const STATUS = {
  a_venir: { label: 'À venir', className: 'badge badge-info' },
  en_cours: { label: 'En cours', className: 'badge badge-success' },
  termine: { label: 'Terminé', className: 'badge badge-muted' }
};

// Adresse du fichier agenda (.ics) d'un hackathon (route publique du backend)
export const icsUrl = (hackathonId) => `${api.defaults.baseURL}/hackathons/${hackathonId}/ics`;

// Temps relatif en français : "il y a 5 minutes", "il y a 2 jours"
const rtf = new Intl.RelativeTimeFormat('fr', { numeric: 'auto' });
export const timeAgo = (date) => {
  const seconds = Math.round((new Date(date) - Date.now()) / 1000);
  const units = [
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60]
  ];
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit);
  }
  return "à l'instant";
};

// Icônes et libellés des actions du journal d'activité
export const ACTIVITY = {
  'user.register': { icon: '✨', label: 'Inscription' },
  'user.role': { icon: '🛡️', label: 'Changement de rôle' },
  'user.delete': { icon: '🧹', label: 'Suppression de compte' },
  'hackathon.create': { icon: '🆕', label: 'Création de hackathon' },
  'hackathon.update': { icon: '✏️', label: 'Modification de hackathon' },
  'hackathon.delete': { icon: '❌', label: 'Suppression de hackathon' },
  'hackathon.join': { icon: '🙋', label: 'Inscription à un hackathon' },
  'hackathon.leave': { icon: '🚪', label: 'Désinscription' },
  'team.create': { icon: '🧑‍🤝‍🧑', label: "Création d'équipe" },
  'team.join': { icon: '👋', label: 'Arrivée dans une équipe' },
  'team.leave': { icon: '🚶', label: "Départ d'une équipe" },
  'team.delete': { icon: '🗑️', label: "Suppression d'équipe" },
  'evaluation.create': { icon: '⭐', label: 'Évaluation du jury' }
};

// Les 4 critères de notation du jury
export const CRITERIA = [
  { key: 'innovation', label: 'Innovation' },
  { key: 'technique', label: 'Technique' },
  { key: 'design', label: 'Design' },
  { key: 'pitch', label: 'Pitch' }
];
