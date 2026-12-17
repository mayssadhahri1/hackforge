// TESTS UNITAIRES : on teste des fonctions "pures", sans serveur ni base de données.
// Lancement : npm run test:unit   (test runner intégré à Node.js : node --test)
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const { cleanSkills } = require('../src/controllers/profileController');
const { escapeIcs, foldLine, slugify, buildIcs, toIcsDay } = require('../src/utils/ics');
const { computeBadges } = require('../src/utils/badges');
const handleError = require('../src/utils/handleError');

// Faux objet "res" d'Express : il garde le code et le JSON envoyés
const fakeRes = () => ({
  statusCode: null,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(data) {
    this.body = data;
    return this;
  }
});

describe('cleanSkills (compétences du profil)', () => {
  it('découpe un texte et enlève les espaces', () => {
    assert.deepEqual(cleanSkills(' React ,Node ,  MongoDB '), ['React', 'Node', 'MongoDB']);
  });

  it('supprime les doublons sans tenir compte des majuscules', () => {
    assert.deepEqual(cleanSkills('React, react, REACT, Node'), ['React', 'Node']);
  });

  it('accepte aussi un tableau et ignore les valeurs vides', () => {
    assert.deepEqual(cleanSkills(['Python', '', '  ', 'Design']), ['Python', 'Design']);
  });
});

describe('Fichier agenda .ics (RFC 5545)', () => {
  it('échappe les caractères spéciaux', () => {
    assert.equal(escapeIcs('IA, santé; data\nfin'), 'IA\\, santé\\; data\\nfin');
  });

  it('plie les lignes longues à 75 octets maximum (accents compris)', () => {
    const folded = foldLine('DESCRIPTION:' + 'é'.repeat(200));
    folded.split('\r\n').forEach((line) => assert.ok(Buffer.byteLength(line) <= 75));
    // Les lignes de suite commencent par un espace
    assert.ok(folded.split('\r\n')[1].startsWith(' '));
  });

  it('crée un nom de fichier simple', () => {
    assert.equal(slugify('Hack IA Sousse — Édition 2027 !'), 'hack-ia-sousse-edition-2027');
  });

  it("met la date de fin au lendemain (fin exclue d'un événement journée entière)", () => {
    const ics = buildIcs({
      _id: 'abc',
      title: 'Test',
      theme: 'IA',
      location: 'Sousse',
      startDate: new Date('2027-03-01'),
      endDate: new Date('2027-03-03')
    });
    assert.match(ics, /DTSTART;VALUE=DATE:20270301/);
    assert.match(ics, /DTEND;VALUE=DATE:20270304/);
    assert.match(ics, /TRIGGER:-P1D/); // alarme la veille
    assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'));
    assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
  });

  it('formate une date au format AAAAMMJJ', () => {
    assert.equal(toIcsDay('2026-12-17T10:00:00Z'), '20261217');
  });
});

describe('computeBadges (badges calculés)', () => {
  const unlocked = (stats) =>
    computeBadges(stats)
      .filter((b) => b.unlocked)
      .map((b) => b.key);

  it("un nouveau membre n'a aucun badge", () => {
    assert.deepEqual(unlocked({ hackathons: 0, ledTeams: 0, bestScore: 0, wins: 0, profileComplete: false }), []);
  });

  it('débloque chaque badge selon sa règle', () => {
    const keys = unlocked({ hackathons: 3, ledTeams: 1, bestScore: 36, wins: 1, profileComplete: true });
    assert.deepEqual(keys.sort(), ['complete', 'first', 'leader', 'perfect', 'veteran', 'winner']);
  });

  it('35.9/40 ne suffit pas pour "Note parfaite"', () => {
    assert.ok(!unlocked({ hackathons: 1, ledTeams: 0, bestScore: 35.9, wins: 0 }).includes('perfect'));
  });

  it("n'envoie pas la fonction de règle au client", () => {
    computeBadges({ hackathons: 1 }).forEach((b) => assert.equal(b.rule, undefined));
  });
});

describe('handleError (codes HTTP)', () => {
  it('CastError -> 400', () => {
    const res = fakeRes();
    handleError(res, { name: 'CastError' });
    assert.equal(res.statusCode, 400);
  });

  it('ValidationError -> 400 avec les messages', () => {
    const res = fakeRes();
    handleError(res, { name: 'ValidationError', errors: { a: { message: 'Titre obligatoire' } } });
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.message, 'Titre obligatoire');
  });

  it('doublon (code 11000) -> 409', () => {
    const res = fakeRes();
    handleError(res, { code: 11000 });
    assert.equal(res.statusCode, 409);
  });

  it('erreur inconnue -> 500', (t) => {
    t.mock.method(console, 'error', () => {}); // on cache le message dans la console du test
    const res = fakeRes();
    handleError(res, new Error('boom'));
    assert.equal(res.statusCode, 500);
  });
});
