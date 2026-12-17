import { useEffect, useState } from 'react';
import { useTheme } from '../context/ThemeContext';
import MatrixRain from './MatrixRain';

// Lignes affichées une par une dans le faux terminal
const LINES = [
  '$ hackforge init --club polytech-sousse',
  '✔ équipes formées ........ 4/4',
  '✔ jury connecté .......... JWT ok',
  '✔ base de données ........ MongoDB Atlas',
  '$ git push origin victoire',
  '🏆 Prêt·e à coder ? Connectez-vous.'
];

// Coquille des pages Connexion / Inscription :
// à gauche la pluie de code + le terminal animé, à droite le formulaire (children)
export default function AuthShell({ children }) {
  const { theme, toggleTheme } = useTheme();
  const [visibleLines, setVisibleLines] = useState(1);

  // Affiche une nouvelle ligne toutes les 900 ms, puis recommence
  useEffect(() => {
    const intervalId = setInterval(() => {
      setVisibleLines((count) => (count >= LINES.length + 2 ? 1 : count + 1));
    }, 900);
    return () => clearInterval(intervalId); // nettoyage du timer (S5)
  }, []);

  return (
    <div className="auth-shell">
      <section className="auth-side">
        <MatrixRain />
        <div className="auth-side-content">
          <div className="brand brand-lg">
            <span className="brand-logo">&lt;/&gt;</span>
            <span className="glitch" data-text="HackForge">
              HackForge
            </span>
          </div>

          <span className="live-pill">
            <span className="live-dot" /> SAISON 2026 — 2027
          </span>

          <h1 className="auth-title">
            Code. Collabore.
            <br />
            <span className="gradient-text">Remporte le hackathon.</span>
          </h1>

          <div className="terminal">
            <div className="terminal-bar">
              <span className="dot dot-red" />
              <span className="dot dot-yellow" />
              <span className="dot dot-green" />
              <span className="terminal-name">~/hackforge — zsh</span>
            </div>
            <div className="terminal-body">
              {LINES.slice(0, visibleLines).map((line) => (
                <p key={line} className={line.startsWith('$') ? 'cmd' : 'out'}>
                  {line}
                </p>
              ))}
              <span className="cursor">▋</span>
            </div>
          </div>

          <ul className="auth-features">
            <li>
              <span>01</span> Matching d'équipes par compétences
            </li>
            <li>
              <span>02</span> Notation du jury sur 4 critères
            </li>
            <li>
              <span>03</span> Classement en temps réel
            </li>
          </ul>
        </div>
      </section>

      <section className="auth-main">
        <button type="button" className="theme-toggle auth-theme" onClick={toggleTheme} aria-label="Changer de thème">
          {theme === 'light' ? '🌙' : '☀️'}
        </button>
        <div className="glass auth-panel">{children}</div>
      </section>
    </div>
  );
}
