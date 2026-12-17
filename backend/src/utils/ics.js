// ===== Fichier .ics (norme iCalendar RFC 5545), lisible par Google Agenda, Outlook, Apple =====
// Fonctions "pures" (pas de base de données) : faciles à tester avec des tests unitaires

const ONE_DAY = 24 * 60 * 60 * 1000;

// Date au format iCalendar "20270301" (journée entière)
const toIcsDay = (date) => new Date(date).toISOString().slice(0, 10).replace(/-/g, '');

// Les caractères spéciaux doivent être échappés dans un fichier .ics
const escapeIcs = (text = '') =>
  String(text).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

// La norme impose des lignes de 75 octets max : les lignes longues sont "pliées"
// (on continue sur la ligne suivante qui commence par un espace)
const foldLine = (line) => {
  const parts = [];
  let current = '';
  for (const char of line) {
    if (Buffer.byteLength(current + char) > 74) {
      parts.push(current);
      current = ' ' + char;
    } else {
      current += char;
    }
  }
  parts.push(current);
  return parts.join('\r\n');
};

// "Hack IA Sousse" -> "hack-ia-sousse" (nom du fichier téléchargé)
const slugify = (text) =>
  String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // enlève les accents
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'hackathon';

// Construit le contenu complet du fichier .ics d'un hackathon
const buildIcs = (hackathon, now = new Date()) => {
  // Dans un .ics, la date de fin d'un événement "journée entière" est EXCLUE : on ajoute 1 jour
  const endExclusive = new Date(new Date(hackathon.endDate).getTime() + ONE_DAY);
  const stamp = now.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const description = `Thème : ${hackathon.theme}\n\n${hackathon.description || ''}`.slice(0, 600);

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//HackForge//Hackathons//FR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${hackathon._id}@hackforge`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${toIcsDay(hackathon.startDate)}`,
    `DTEND;VALUE=DATE:${toIcsDay(endExclusive)}`,
    `SUMMARY:${escapeIcs(`🏁 ${hackathon.title}`)}`,
    `DESCRIPTION:${escapeIcs(description)}`,
    `LOCATION:${escapeIcs(hackathon.location)}`,
    // Alarme intégrée : l'agenda rappelle l'événement 1 jour avant
    'BEGIN:VALARM',
    'TRIGGER:-P1D',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcs(`Demain : ${hackathon.title}`)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR'
  ];

  return lines.map(foldLine).join('\r\n') + '\r\n';
};

module.exports = { toIcsDay, escapeIcs, foldLine, slugify, buildIcs };
