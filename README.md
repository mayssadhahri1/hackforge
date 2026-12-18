<div align="center">

# `</>` HackForge

**Plateforme MERN de gestion de hackathons pour un club étudiant**

Inscription aux hackathons · formation d'équipes par compétences · notation du jury · classement en direct

![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-LTS-339933?logo=nodedotjs&logoColor=white)
![Redux](https://img.shields.io/badge/Redux_Toolkit-764ABC?logo=redux&logoColor=white)
![JWT](https://img.shields.io/badge/Auth-JWT_+_bcrypt-000000?logo=jsonwebtokens&logoColor=white)

**🌐 Application :** [hackforge-zeta.vercel.app](https://hackforge-zeta.vercel.app) · **⚙️ API :** [hackforge-api.onrender.com](https://hackforge-api.onrender.com/api/health)

</div>

---

## 📸 Aperçu

| Connexion (pluie de code animée) | Accueil |
|---|---|
| ![Connexion](docs/screenshots/connexion.png) | ![Accueil](docs/screenshots/accueil.png) |

| Détail d'un hackathon (équipes, compte à rebours) | Thème clair |
|---|---|
| ![Détail](docs/screenshots/detail-hackathon.png) | ![Thème clair](docs/screenshots/theme-clair.png) |

---

## ✨ Fonctionnalités

**Membre**
- Inscription / connexion sécurisées (JWT + bcrypt), session conservée après F5
- Inscription à un hackathon, création d'une équipe ou entrée dans une équipe existante
- Profil avec compétences, GitHub, niveau
- 🧩 **Matching d'équipes** : suggestions d'équipes selon ses compétences (score de compatibilité en %)
- Compte à rebours en direct, classement du jury
- 📅 **Calendrier** des hackathons (vue mois / semaine, codé sans librairie) + bouton **« Ajouter à mon agenda »** (fichier `.ics` norme RFC 5545, avec alarme la veille)
- 🔔 **Notifications** : nouveau hackathon, membre qui rejoint l'équipe, note du jury, changement de statut, **rappel automatique 24 h avant**
- 📜 **Historique** personnel (timeline) dans le profil
- 🏅 **Portfolio public** avec **badges calculés** (Premier pas, Leader, Vétéran, Note parfaite, Vainqueur, Profil complet)

**Administrateur (jury)**
- Création, modification, suppression de hackathons (suppression en cascade des équipes et notes)
- ⭐ Notation des équipes sur 4 critères (innovation, technique, design, pitch)
- 🏆 Classement calculé automatiquement (moyenne des notes /40)
- Gestion des utilisateurs : liste, changement de rôle, suppression
- 📜 **Journal d'audit** de la plateforme (qui a fait quoi, et quand), filtrable par action

**🤖 Assistant IA Google Gemini** (pattern BFF : la clé reste côté serveur)
- Rédaction automatique de la description d'un hackathon (admin)
- 3 idées de projet adaptées au thème et aux compétences de l'équipe (sortie JSON structurée)
- Coach IA : note /10 du pitch avec points forts et axes d'amélioration
- 💬 **HackBot** : assistant de discussion qui répond avec les vraies données du site (**RAG** : le serveur récupère hackathons, équipes et compétences dans MongoDB, puis Gemini répond à partir de ce contexte)
- Prompts structurés (rôle, format, sécurité anti « prompt injection »), quota protégé par rate limit, mode démo sans clé

**Interface et outils**
- Design « Cyber Néon » original (pluie de code animée, verre, néons), thème sombre / clair, responsive
- ⌨️ Palette de commandes **Ctrl + K** pour aller sur n'importe quelle page ou hackathon
- 📊 Tableau de bord admin (membres, équipes, note moyenne, compétences les plus présentes)
- Messages de confirmation (toasts) via un second slice Redux
- ⬇️ Export du classement en CSV
- Recherche, filtres par statut et pagination

---

## 🏗️ Architecture

```
hackforge/
├── backend/                 API REST Express (Node.js)
│   └── src/
│       ├── config/          connexion MongoDB Atlas
│       ├── models/          7 modèles Mongoose
│       ├── controllers/     logique métier
│       ├── routes/          routeurs Express (SoC)
│       ├── middlewares/     protect (JWT), adminOnly (rôles), rate limit
│       ├── services/        Gemini (IA) + tâche planifiée des rappels
│       ├── utils/           erreurs, notify(), logActivity()
│       ├── scripts/         création du compte admin
│       └── server.js        point d'entrée
└── frontend/                SPA React + Vite
    └── src/
        ├── redux/           store + authSlice + uiSlice (Redux Toolkit)
        ├── context/         ThemeContext (useContext)
        ├── services/api.js  Axios + intercepteurs (token, 401)
        ├── layouts/         RootLayout (Navbar + Outlet)
        ├── components/      composants réutilisables
        └── pages/           pages + pages admin
```

```
React (Vercel)  ──Axios + Bearer JWT──▶  Express (Render)  ──Mongoose──▶  MongoDB Atlas
```

---

## 🗄️ Les 7 modèles

| # | Modèle | Rôle | Relation |
|---|---|---|---|
| 1 | **User** | compte : nom, email, mot de passe haché, rôle `user` / `admin` | — |
| 2 | **Profile** | bio, compétences, GitHub, téléphone, niveau | **1:1** avec User (`unique`) |
| 3 | **Hackathon** | titre, thème, dates, taille d'équipe, statut, `participants: [User]` | **N:N** avec User |
| 4 | **Team** | nom, projet, dépôt GitHub, compétences recherchées, membres | **1:N** avec Hackathon |
| 5 | **Evaluation** | 4 notes /10 + commentaire du jury | interaction Team ↔ juge |
| 6 | **Notification** | message, type, lien, lu / non lu, clé anti-doublon, suppression auto après 60 jours (index TTL) | **1:N** avec User |
| 7 | **Activity** | journal d'audit : auteur, action, phrase lisible, utilisateurs concernés | N:1 auteur + **N:N** `concerns` |

Les relations sont résolues avec `.populate()` (participants, membres, chef d'équipe, équipe et juge d'une évaluation).

---

## 🔌 API REST

| Méthode | Route | Accès | Description |
|---|---|---|---|
| POST | `/api/auth/register` | public | inscription (rôle forcé à `user`) |
| POST | `/api/auth/login` | public | connexion, renvoie un JWT |
| GET | `/api/auth/me` | connecté | utilisateur + profil |
| PUT | `/api/auth/update-password` | connecté | changer son mot de passe |
| GET / PUT | `/api/profiles/me` | connecté | lire / modifier son profil |
| GET | `/api/hackathons` | public | liste (recherche, filtre, pagination) |
| GET | `/api/hackathons/:id` | public | détail + participants |
| GET | `/api/hackathons/:id/leaderboard` | public | classement |
| POST | `/api/hackathons/:id/join` · `/leave` | connecté | s'inscrire / se désinscrire |
| POST / PUT / DELETE | `/api/hackathons(/:id)` | admin | gérer les hackathons |
| GET / POST | `/api/teams` | connecté | équipes d'un hackathon / créer |
| GET | `/api/teams/suggestions/:hackathonId` | connecté | matching par compétences |
| POST | `/api/teams/:id/join` · `/leave` | connecté | rejoindre / quitter |
| PUT / DELETE | `/api/teams/:id` | chef ou admin | modifier / supprimer |
| GET | `/api/evaluations` | connecté | notes (par équipe ou hackathon) |
| POST / PUT / DELETE | `/api/evaluations(/:id)` | admin | noter une équipe |
| GET / PUT / DELETE | `/api/users(/:id/role)` | admin | gérer les utilisateurs |
| GET | `/api/stats` | admin | statistiques du tableau de bord |
| POST | `/api/ai/hackathon-description` | admin | description générée par Gemini |
| POST | `/api/ai/project-ideas` | connecté | 3 idées de projet (JSON structuré) |
| POST | `/api/ai/pitch-review/:teamId` | membre de l'équipe | avis du coach IA |
| POST | `/api/ai/chat` | connecté | HackBot (RAG + Gemini) |
| GET | `/api/hackathons/calendar?from&to` | public | hackathons d'une période (calendrier) |
| GET | `/api/hackathons/:id/ics` | public | fichier agenda `.ics` |
| GET | `/api/notifications` | connecté | mes notifications + nombre de non lues |
| PATCH | `/api/notifications/:id/read` · `/read-all` | connecté | marquer comme lu |
| POST | `/api/notifications/run-reminders` | admin | lancer les rappels 24 h tout de suite |
| GET | `/api/activities/me` | connecté | mon historique |
| GET | `/api/activities?action&page` | admin | journal d'audit paginé |
| GET | `/api/profiles/portfolio/:userId` | connecté | portfolio public + badges (agrégation MongoDB) |
| GET | `/api/health` | public | état du serveur (Render) |

Codes HTTP utilisés : `200`, `201`, `400`, `401`, `403`, `404`, `409`, `429`, `500`.

---

## 🔐 Sécurité

- Mots de passe hachés avec **bcrypt** (sel, facteur 10) — jamais stockés en clair
- **JWT** signé (1 jour) envoyé dans `Authorization: Bearer <token>`
- Middleware **`protect`** (401) et **`adminOnly`** (403)
- Rôle `admin` impossible à obtenir par l'inscription publique
- Auteur, juge et créateur toujours lus depuis le token, jamais depuis le body
- Limitation des tentatives de connexion (`express-rate-limit`)
- En-têtes HTTP de sécurité avec `helmet`
- Limitation des appels à l'IA (10 / minute) pour protéger le quota Gemini
- Secrets dans `.env` (exclu de Git), CORS limité aux origines autorisées

---

## 🚀 Installation locale

**Prérequis :** Node.js LTS, un cluster MongoDB Atlas (M0 gratuit)

```bash
git clone https://github.com/mayssadhahri1/hackforge.git
cd hackforge
```

**Backend**
```bash
cd backend
npm install
cp .env.example .env      # puis remplir les valeurs
npm run seed              # crée le compte administrateur
npm run dev               # http://localhost:5000
```

**Frontend** (dans un 2e terminal)
```bash
cd frontend
npm install
cp .env.example .env
npm run dev               # http://localhost:5173
```

### Variables d'environnement

| Fichier | Variable | Exemple |
|---|---|---|
| `backend/.env` | `PORT` | `5000` |
| | `MONGODB_URI` | `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/hackforgeDB` |
| | `JWT_SECRET` | une longue chaîne aléatoire |
| | `CORS_ORIGINS` | `http://localhost:5173,https://<app>.vercel.app` |
| | `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | compte créé par `npm run seed` |
| | `GEMINI_API_KEY` | clé gratuite sur aistudio.google.com/apikey (sinon mode démo) |
| | `GEMINI_MODEL` | `gemini-3.5-flash-lite` |
| `frontend/.env` | `VITE_API_URL` | `http://localhost:5000/api` |

---

## 🧪 Tests automatisés

Tests écrits avec le **test runner intégré à Node.js** (`node:test`, aucune librairie à installer).

| Commande (dans `backend/`) | Ce qui est testé | Serveur lancé ? |
|---|---|---|
| `npm run test:unit` | 16 tests unitaires : nettoyage des compétences, fichier `.ics` (échappement, lignes de 75 octets, dates), règles des badges, codes HTTP de `handleError` | non |
| `npm run test:api` | ~45 tests d'intégration : scénario complet admin + 3 membres (inscription, 401/403/404/409, validations, équipes, matching, équipe complète, changement de chef, rappels sans doublon, notation, classement, badges, calendrier, notifications, historique, journal) | oui (`npm run dev`) |
| `npm test` | les deux | oui |

- Les comptes et le hackathon de test sont **supprimés automatiquement** à la fin.
- `TEST_AI=1 npm run test:api` ajoute un vrai appel à HackBot (désactivé par défaut pour économiser le quota Gemini).

---

## ☁️ Déploiement

| Partie | Plateforme | URL | Réglages |
|---|---|---|---|
| Base de données | MongoDB Atlas | — | cluster M0, accès réseau `0.0.0.0/0` |
| API | Render (Web Service) | https://hackforge-api.onrender.com | Root `backend` · Build `npm install` · Start `npm start` · Health check `/api/health` |
| Frontend | Vercel | https://hackforge-zeta.vercel.app | Root `frontend` · Framework Vite · `VITE_API_URL` = URL Render + `/api` |

> ℹ️ L'API est hébergée sur l'offre gratuite de Render : après 15 min d'inactivité, la première requête peut prendre ~50 s (réveil du serveur).

`frontend/vercel.json` redirige toutes les routes vers `index.html` (pas d'erreur 404 au rechargement).

---

## 👩‍💻 Auteure

**Mayssa Dhahri** — Élève ingénieure en Génie Logiciel, École Polytechnique de Sousse

Projet du cours **MERN Stack** — Dr. Abdelweheb GUEDDES — 2025-2026