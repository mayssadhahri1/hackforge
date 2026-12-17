// Année calculée une seule fois, hors du rendu
const YEAR = new Date().getFullYear();

// Pied de page affiché sur toutes les pages
export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        HackForge · Projet MERN · École Polytechnique de Sousse · {YEAR}
      </div>
    </footer>
  );
}
