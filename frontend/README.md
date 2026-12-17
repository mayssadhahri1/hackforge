# HackForge — Frontend

Application React (Vite) de la plateforme HackForge.

- **React Router** : routes publiques (`/login`, `/register`) et routes protégées
- **Redux Toolkit** : `authSlice` (session JWT persistée dans `localStorage`)
- **Context API** : `ThemeContext` (thème sombre / clair)
- **Axios** : client centralisé avec intercepteurs (ajout du token, déconnexion sur 401)

```bash
npm install
cp .env.example .env   # VITE_API_URL=http://localhost:5000/api
npm run dev
```

Voir le [README principal](../README.md) pour l'architecture complète et le déploiement.
