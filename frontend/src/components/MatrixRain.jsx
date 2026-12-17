import { useEffect, useRef } from 'react';

// Caractères qui "tombent" façon Matrix
const CHARS = '01<>/{}[]$#=+*HACKFORGE';
const FONT_SIZE = 16;

// Pluie de code animée dessinée dans un <canvas> (fond de la page de connexion)
export default function MatrixRain() {
  // useRef donne accès à l'élément <canvas> réel du DOM
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let columns = [];
    let frameId;
    let lastTime = 0;

    // Adapte le canvas à la taille de son conteneur (et à chaque redimensionnement)
    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      const count = Math.floor(canvas.width / FONT_SIZE);
      columns = Array.from({ length: count }, () => Math.random() * -40);
    };

    // Dessine une image de l'animation (environ 16 images par seconde)
    const draw = (time) => {
      frameId = requestAnimationFrame(draw);
      if (time - lastTime < 60) return;
      lastTime = time;

      // Voile sombre semi-transparent : crée la traînée derrière chaque caractère
      ctx.fillStyle = 'rgba(7, 5, 18, 0.14)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.font = `${FONT_SIZE}px "JetBrains Mono", monospace`;

      columns.forEach((y, i) => {
        const char = CHARS[Math.floor(Math.random() * CHARS.length)];
        ctx.fillStyle = i % 3 === 0 ? '#22d3ee' : '#8b5cf6';
        ctx.fillText(char, i * FONT_SIZE, y * FONT_SIZE);
        // Arrivée en bas : la colonne repart du haut de façon aléatoire
        columns[i] = y * FONT_SIZE > canvas.height && Math.random() > 0.975 ? 0 : y + 1;
      });
    };

    resize();
    window.addEventListener('resize', resize);

    // Respecte le réglage "réduire les animations" du système
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduceMotion) frameId = requestAnimationFrame(draw);

    // Nettoyage (S5) : on arrête l'animation et l'écouteur quand la page change
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="matrix-rain" aria-hidden="true" />;
}
