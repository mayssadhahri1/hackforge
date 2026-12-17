// Fonctions utilitaires partagées par plusieurs composants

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

// Les 4 critères de notation du jury
export const CRITERIA = [
  { key: 'innovation', label: 'Innovation' },
  { key: 'technique', label: 'Technique' },
  { key: 'design', label: 'Design' },
  { key: 'pitch', label: 'Pitch' }
];
