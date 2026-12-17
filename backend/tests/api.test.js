// TESTS D'INTÉGRATION DE L'API : un vrai scénario admin + 3 membres contre le serveur lancé.
// 1. Lancer le backend (npm run dev)   2. Dans un autre terminal : npm run test:api
// Les comptes et le hackathon de test sont supprimés à la fin (bloc "after").
require('dotenv').config();
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');

const BASE = process.env.TEST_API_URL || `http://localhost:${process.env.PORT || 5000}/api`;
const RUN = Date.now(); // suffixe unique : chaque lancement crée des comptes différents
const DAY = 24 * 60 * 60 * 1000;

// Petite fonction d'appel à l'API : renvoie { status, body }
const call = async (method, path, { token, body } = {}) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, body: data, headers: res.headers };
};

// Données partagées entre les tests (le scénario se suit dans l'ordre)
const ctx = { members: [] };

describe('API HackForge — scénario complet admin + membres', () => {
  before(async () => {
    // Le serveur doit être lancé, sinon on arrête avec un message clair
    try {
      await fetch(`${BASE}/health`);
    } catch {
      throw new Error(`Serveur injoignable sur ${BASE} : lancez d'abord "npm run dev"`);
    }
    const login = await call('POST', '/auth/login', {
      body: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD }
    });
    assert.equal(login.status, 200, 'Connexion admin impossible : vérifiez ADMIN_EMAIL / ADMIN_PASSWORD dans .env');
    ctx.admin = login.body.token;
  });

  // Nettoyage : on supprime TOUT ce que le test a créé, même si un test a échoué
  after(async () => {
    if (!ctx.admin) return;
    if (ctx.hackathonId) await call('DELETE', `/hackathons/${ctx.hackathonId}`, { token: ctx.admin });
    for (const m of ctx.members) await call('DELETE', `/users/${m.id}`, { token: ctx.admin });
  });

  describe('1. Santé et authentification', () => {
    it('GET /health -> 200 et base connectée', async () => {
      const res = await call('GET', '/health');
      assert.equal(res.status, 200);
      assert.equal(res.body.database, 'connected');
    });

    it('inscription avec un mot de passe trop court -> 400', async () => {
      const res = await call('POST', '/auth/register', {
        body: { name: 'Court', email: `court.${RUN}@test.tn`, password: '123' }
      });
      assert.equal(res.status, 400);
    });

    it('inscription de 3 membres -> 201 (rôle forcé à "user" même si on envoie "admin")', async () => {
      for (const name of ['Alice', 'Bob', 'Chloe']) {
        const res = await call('POST', '/auth/register', {
          body: {
            name: `Test ${name}`,
            email: `${name.toLowerCase()}.${RUN}@test.tn`,
            password: 'Test1234',
            role: 'admin'
          }
        });
        assert.equal(res.status, 201);
        assert.equal(res.body.user.role, 'user');
        assert.ok(res.body.token);
        ctx.members.push({ id: res.body.user._id, token: res.body.token, name: `Test ${name}` });
      }
    });

    it('email déjà utilisé -> 409', async () => {
      const res = await call('POST', '/auth/register', {
        body: { name: 'Double', email: `alice.${RUN}@test.tn`, password: 'Test1234' }
      });
      assert.equal(res.status, 409);
    });

    it('mauvais mot de passe -> 401 (message identique : on ne révèle pas si l’email existe)', async () => {
      const res = await call('POST', '/auth/login', { body: { email: `alice.${RUN}@test.tn`, password: 'faux' } });
      assert.equal(res.status, 401);
      assert.equal(res.body.message, 'Identifiants invalides');
    });

    it('route protégée sans token / avec un faux token -> 401', async () => {
      assert.equal((await call('GET', '/auth/me')).status, 401);
      assert.equal((await call('GET', '/auth/me', { token: 'faux.token.jwt' })).status, 401);
    });

    it('GET /auth/me avec un token valide -> 200 sans mot de passe', async () => {
      const res = await call('GET', '/auth/me', { token: ctx.members[0].token });
      assert.equal(res.status, 200);
      assert.equal(res.body.user.password, undefined);
    });
  });

  describe('2. Un membre ne peut pas faire les actions admin (403)', () => {
    const forbidden = [
      ['POST', '/hackathons', { title: 'Pirate', theme: 'x', startDate: '2030-01-01', endDate: '2030-01-02' }],
      ['GET', '/users'],
      ['GET', '/stats'],
      ['GET', '/activities'],
      ['POST', '/ai/hackathon-description', { title: 'Test', theme: 'IA' }],
      ['POST', '/notifications/run-reminders']
    ];
    for (const [method, path, body] of forbidden) {
      it(`${method} ${path} -> 403`, async () => {
        const res = await call(method, path, { token: ctx.members[0].token, body });
        assert.equal(res.status, 403);
      });
    }
  });

  describe('3. Profil : validations', () => {
    it('téléphone invalide -> 400', async () => {
      const res = await call('PUT', '/profiles/me', { token: ctx.members[1].token, body: { phone: '123' } });
      assert.equal(res.status, 400);
    });

    it('GitHub invalide -> 400', async () => {
      const res = await call('PUT', '/profiles/me', {
        token: ctx.members[1].token,
        body: { githubUsername: 'mon nom!' }
      });
      assert.equal(res.status, 400);
    });

    it('compétences nettoyées (doublons supprimés)', async () => {
      const res = await call('PUT', '/profiles/me', {
        token: ctx.members[1].token,
        body: { skills: 'Python, python , Design', bio: 'Testeur', githubUsername: 'testbob' }
      });
      assert.equal(res.status, 200);
      assert.deepEqual(res.body.skills, ['Python', 'Design']);
    });
  });

  describe('4. Hackathon (admin) et notifications', () => {
    it('date de fin avant le début -> 400', async () => {
      const res = await call('POST', '/hackathons', {
        token: ctx.admin,
        body: { title: 'Dates fausses', theme: 'Test', startDate: '2030-01-10', endDate: '2030-01-01' }
      });
      assert.equal(res.status, 400);
    });

    it('création -> 201 (commence dans 12 h, équipes de 2 max.)', async () => {
      const res = await call('POST', '/hackathons', {
        token: ctx.admin,
        body: {
          title: `[TEST AUTO] ${RUN}`,
          theme: 'Tests automatisés',
          startDate: new Date(Date.now() + DAY / 2).toISOString(),
          endDate: new Date(Date.now() + 3 * DAY).toISOString(),
          maxTeamSize: 2
        }
      });
      assert.equal(res.status, 201);
      ctx.hackathonId = res.body._id;
    });

    it('les membres reçoivent la notification "Nouveau hackathon"', async () => {
      const res = await call('GET', '/notifications', { token: ctx.members[0].token });
      assert.equal(res.status, 200);
      assert.ok(res.body.notifications.some((n) => n.message.includes(`[TEST AUTO] ${RUN}`)));
      assert.ok(res.body.unread >= 1);
    });
  });

  describe('5. Participation et équipes', () => {
    it('créer une équipe sans être inscrit -> 403', async () => {
      const res = await call('POST', '/teams', {
        token: ctx.members[0].token,
        body: { name: 'Trop tôt', hackathonId: ctx.hackathonId }
      });
      assert.equal(res.status, 403);
    });

    it('inscription des 3 membres -> 200, et 2e inscription -> 409', async () => {
      for (const m of ctx.members) {
        const res = await call('POST', `/hackathons/${ctx.hackathonId}/join`, { token: m.token });
        assert.equal(res.status, 200);
      }
      const again = await call('POST', `/hackathons/${ctx.hackathonId}/join`, { token: ctx.members[0].token });
      assert.equal(again.status, 409);
    });

    it('Alice crée une équipe -> 201', async () => {
      const res = await call('POST', '/teams', {
        token: ctx.members[0].token,
        body: {
          name: `Team ${RUN}`,
          hackathonId: ctx.hackathonId,
          projectTitle: 'TestBot',
          projectDescription: 'Un robot qui teste automatiquement les applications web.',
          neededSkills: 'Python, Design'
        }
      });
      assert.equal(res.status, 201);
      ctx.teamId = res.body._id;
    });

    it('une 2e équipe pour la même personne -> 409', async () => {
      const res = await call('POST', '/teams', {
        token: ctx.members[0].token,
        body: { name: 'Deuxième', hackathonId: ctx.hackathonId }
      });
      assert.equal(res.status, 409);
    });

    it('matching : Bob (Python, Design) voit l’équipe à 100 %', async () => {
      const res = await call('GET', `/teams/suggestions/${ctx.hackathonId}`, { token: ctx.members[1].token });
      assert.equal(res.status, 200);
      const match = res.body.suggestions.find((s) => s.team._id === ctx.teamId);
      assert.equal(match.score, 100);
    });

    it('Bob rejoint l’équipe -> 200 et Alice est notifiée', async () => {
      const res = await call('POST', `/teams/${ctx.teamId}/join`, { token: ctx.members[1].token });
      assert.equal(res.status, 200);
      const notifs = await call('GET', '/notifications', { token: ctx.members[0].token });
      assert.ok(notifs.body.notifications.some((n) => n.message.includes('Test Bob a rejoint')));
    });

    it('équipe complète (2/2) : Chloé ne peut pas entrer -> 400', async () => {
      const res = await call('POST', `/teams/${ctx.teamId}/join`, { token: ctx.members[2].token });
      assert.equal(res.status, 400);
    });

    it('identifiant mal formé -> 400', async () => {
      assert.equal((await call('GET', '/teams/abc', { token: ctx.members[0].token })).status, 400);
    });

    it('le chef ne peut pas se désinscrire du hackathon -> 400', async () => {
      const res = await call('POST', `/hackathons/${ctx.hackathonId}/leave`, { token: ctx.members[0].token });
      assert.equal(res.status, 400);
    });

    it('Alice quitte l’équipe : Bob devient chef et il est notifié', async () => {
      const res = await call('POST', `/teams/${ctx.teamId}/leave`, { token: ctx.members[0].token });
      assert.equal(res.status, 200);
      const team = await call('GET', `/teams/${ctx.teamId}`, { token: ctx.members[1].token });
      assert.equal(team.body.leader._id, ctx.members[1].id);
      const notifs = await call('GET', '/notifications', { token: ctx.members[1].token });
      assert.ok(notifs.body.notifications.some((n) => n.message.includes('chef')));
    });
  });

  describe('6. Rappels automatiques 24 h', () => {
    it('admin : les rappels partent une seule fois (pas de doublon)', async () => {
      const first = await call('POST', '/notifications/run-reminders', { token: ctx.admin });
      assert.equal(first.status, 200);
      assert.ok(first.body.sent >= 3);
      const second = await call('POST', '/notifications/run-reminders', { token: ctx.admin });
      assert.equal(second.body.sent, 0);
    });

    it('le membre a bien reçu le rappel ⏰', async () => {
      const res = await call('GET', '/notifications', { token: ctx.members[2].token });
      assert.ok(res.body.notifications.some((n) => n.type === 'reminder'));
    });
  });

  describe('7. Évaluation, classement et badges', () => {
    it('un membre ne peut pas noter -> 403', async () => {
      const res = await call('POST', '/evaluations', {
        token: ctx.members[2].token,
        body: { teamId: ctx.teamId, scores: { innovation: 10, technique: 10, design: 10, pitch: 10 } }
      });
      assert.equal(res.status, 403);
    });

    it('note hors limites (11/10) -> 400', async () => {
      const res = await call('POST', '/evaluations', {
        token: ctx.admin,
        body: { teamId: ctx.teamId, scores: { innovation: 11, technique: 9, design: 9, pitch: 9 } }
      });
      assert.equal(res.status, 400);
    });

    it('admin note 36/40 -> 201, puis 2e note du même juge -> 409', async () => {
      const scores = { innovation: 9, technique: 9, design: 9, pitch: 9 };
      const res = await call('POST', '/evaluations', { token: ctx.admin, body: { teamId: ctx.teamId, scores } });
      assert.equal(res.status, 201);
      const again = await call('POST', '/evaluations', { token: ctx.admin, body: { teamId: ctx.teamId, scores } });
      assert.equal(again.status, 409);
    });

    it('Bob est notifié de la note', async () => {
      const res = await call('GET', '/notifications', { token: ctx.members[1].token });
      assert.ok(res.body.notifications.some((n) => n.message.includes('36/40')));
    });

    it('classement : l’équipe est 1re avec 36/40', async () => {
      const res = await call('GET', `/hackathons/${ctx.hackathonId}/leaderboard`);
      assert.equal(res.body.leaderboard[0].teamId, ctx.teamId);
      assert.equal(res.body.leaderboard[0].averageScore, 36);
    });

    it('portfolio de Bob : badges calculés, sans email (vie privée)', async () => {
      const res = await call('GET', `/profiles/portfolio/${ctx.members[1].id}`, { token: ctx.members[2].token });
      assert.equal(res.status, 200);
      const unlocked = res.body.badges.filter((b) => b.unlocked).map((b) => b.key);
      for (const key of ['first', 'leader', 'perfect', 'complete']) assert.ok(unlocked.includes(key), key);
      assert.ok(!JSON.stringify(res.body).includes('@test.tn'));
    });

    it('hackathon terminé -> Bob gagne le badge 🥇 Vainqueur', async () => {
      await call('PUT', `/hackathons/${ctx.hackathonId}`, { token: ctx.admin, body: { status: 'termine' } });
      const res = await call('GET', `/profiles/portfolio/${ctx.members[1].id}`, { token: ctx.members[1].token });
      assert.ok(res.body.badges.find((b) => b.key === 'winner').unlocked);
    });
  });

  describe('8. Calendrier et fichier .ics', () => {
    it('le calendrier contient le hackathon', async () => {
      const from = new Date().toISOString().slice(0, 10);
      const to = new Date(Date.now() + 5 * DAY).toISOString().slice(0, 10);
      const res = await call('GET', `/hackathons/calendar?from=${from}&to=${to}`);
      assert.equal(res.status, 200);
      assert.ok(res.body.some((h) => h._id === ctx.hackathonId && h.participantsCount === 3));
    });

    it('période invalide -> 400', async () => {
      assert.equal((await call('GET', '/hackathons/calendar?from=abc&to=xyz')).status, 400);
    });

    it('fichier .ics valide', async () => {
      const res = await call('GET', `/hackathons/${ctx.hackathonId}/ics`);
      assert.equal(res.status, 200);
      assert.match(res.headers.get('content-type'), /text\/calendar/);
      assert.match(res.body, /BEGIN:VEVENT/);
    });
  });

  describe('9. Notifications, historique et journal', () => {
    it('marquer la notification d’un autre -> 404', async () => {
      const mine = await call('GET', '/notifications', { token: ctx.members[0].token });
      const res = await call('PATCH', `/notifications/${mine.body.notifications[0]._id}/read`, {
        token: ctx.members[1].token
      });
      assert.equal(res.status, 404);
    });

    it('tout marquer comme lu -> 0 non lue', async () => {
      await call('PATCH', '/notifications/read-all', { token: ctx.members[0].token });
      const res = await call('GET', '/notifications', { token: ctx.members[0].token });
      assert.equal(res.body.unread, 0);
    });

    it('historique de Bob : il voit son arrivée ET la note reçue', async () => {
      const res = await call('GET', '/activities/me', { token: ctx.members[1].token });
      const actions = res.body.map((a) => a.action);
      assert.ok(actions.includes('team.join'));
      assert.ok(actions.includes('evaluation.create'));
    });

    it('journal admin filtré par action -> 200, action inconnue -> 400', async () => {
      const ok = await call('GET', '/activities?action=team.join', { token: ctx.admin });
      assert.equal(ok.status, 200);
      assert.ok(ok.body.activities.every((a) => a.action === 'team.join'));
      assert.equal((await call('GET', '/activities?action=pirate', { token: ctx.admin })).status, 400);
    });
  });

  describe('10. HackBot (validations)', () => {
    it('message vide -> 400', async () => {
      assert.equal(
        (await call('POST', '/ai/chat', { token: ctx.members[0].token, body: { message: ' ' } })).status,
        400
      );
    });

    it('message trop long -> 400', async () => {
      const res = await call('POST', '/ai/chat', { token: ctx.members[0].token, body: { message: 'a'.repeat(501) } });
      assert.equal(res.status, 400);
    });

    // Vrai appel à Gemini seulement si on le demande (pour économiser le quota) : TEST_AI=1
    it(
      'réponse de HackBot',
      { skip: process.env.TEST_AI !== '1' && 'mettre TEST_AI=1 pour appeler Gemini' },
      async () => {
        const res = await call('POST', '/ai/chat', {
          token: ctx.members[1].token,
          body: { message: 'Dans quelle équipe suis-je ?' }
        });
        assert.equal(res.status, 200);
        assert.ok(res.body.answer.length > 10);
      }
    );
  });
});
