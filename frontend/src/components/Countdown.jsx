import { useEffect, useState } from 'react';

// Calcule le temps restant (jours, heures, minutes, secondes) jusqu'à une date
const getRemaining = (target) => {
  const diff = Math.max(new Date(target).getTime() - Date.now(), 0);
  return {
    total: diff,
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff / 3600000) % 24),
    minutes: Math.floor((diff / 60000) % 60),
    seconds: Math.floor((diff / 1000) % 60)
  };
};

// Compte à rebours en direct : useEffect + setInterval + NETTOYAGE (S5, AutoTimer)
export default function Countdown({ target, label }) {
  const [remaining, setRemaining] = useState(() => getRemaining(target));

  useEffect(() => {
    const intervalId = setInterval(() => {
      setRemaining(getRemaining(target));
    }, 1000);

    // Nettoyage : on arrête le timer quand le composant disparaît (évite les fuites mémoire)
    return () => clearInterval(intervalId);
  }, [target]);

  if (remaining.total === 0) return null;

  const units = [
    { value: remaining.days, unit: 'jours' },
    { value: remaining.hours, unit: 'h' },
    { value: remaining.minutes, unit: 'min' },
    { value: remaining.seconds, unit: 's' }
  ];

  return (
    <div className="countdown">
      <span className="countdown-label">{label}</span>
      <div className="countdown-units">
        {units.map((u) => (
          <div key={u.unit} className="countdown-unit">
            <strong>{String(u.value).padStart(2, '0')}</strong>
            <span>{u.unit}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
