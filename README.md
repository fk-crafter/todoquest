# ⚔️ TodoQuest

> Transforme tes tâches quotidiennes en une véritable aventure RPG.

[![Live Demo](https://img.shields.io/badge/Live-to--doquest.vercel.app-2563EB?style=for-the-badge&logo=vercel&logoColor=white)](https://to-doquest.vercel.app)
[![TanStack Start](https://img.shields.io/badge/TanStack_Start-React_19-00B4D8?style=for-the-badge&logo=react&logoColor=white)](https://tanstack.com/start)
[![NestJS](https://img.shields.io/badge/NestJS-11-E0234E?style=for-the-badge&logo=nestjs&logoColor=white)](https://nestjs.com)
[![Prisma](https://img.shields.io/badge/Prisma-PostgreSQL-2D3748?style=for-the-badge&logo=prisma&logoColor=white)](https://www.prisma.io)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)

---

## ✨ Fonctionnalités

- **Système de Quêtes & Difficultés** : crée, organise (drag & drop), édite et valide tes tâches (`EASY`, `MEDIUM`, `HARD`, `EPIC`) avec suivi du temps passé.
- **Progression RPG** : gagne de l'XP et de l'or, monte de niveau et débloque ta classe au niveau 20 (**Archer**, **Mage**, **Swordsman**).
- **Boutique & Personnalisation** : achète des cadres d'avatar, titres, thèmes visuels (`Magma`, `Forest`, `Cyber`), potions **Double XP** et **Streak Freezes** (paiements via **Polar**).
- **Invasions & Amis** : ajoute tes amis via leur `#userTag`, consulte leur profil et envoie des monstres envahir leur camp.
- **Streaks, Récompenses Quotidiennes & Succès** : maintiens ta série active et débloque des trophées partageables en image.
- **Multilingue & Ambiance Rétro** : interface **FR / EN**, style pixel-art (`Press Start 2P`), effets sonores, musique d'ambiance et support **PWA**.
- **Authentification complète** : Email/Mot de passe (avec vérification par mail **Resend**), **Google OAuth** et **GitHub OAuth**.

---

## 🛠️ Stack Technique

| Couche | Technologies |
| :--- | :--- |
| **Frontend** | TanStack Start, React 19, Vite 8, Nitro, Tailwind CSS v4, TanStack Query, GSAP, Motion, `@dnd-kit`, React Hook Form + Zod |
| **Backend** | NestJS 11, Prisma, PostgreSQL, Passport + JWT, bcrypt, `class-validator` |
| **Services** | Resend (emails), Polar (paiements & webhooks), Vercel (frontend), Railway (backend & DB) |

---

## 📁 Architecture du projet

```text
todoquest/
├── frontend/          # Application TanStack Start (React 19 + Vite 8 + Tailwind v4)
│   ├── public/        # Sprites pixel-art, sons, manifest PWA
│   └── src/
│       ├── components/
│       ├── context/
│       ├── lib/       # Auth, i18n, utils
│       ├── messages/  # Dictionnaires FR / EN
│       └── routes/    # Routes localisées ($locale/*) + API OAuth (/api/auth/$)
└── backend/           # API REST NestJS + Prisma
    ├── prisma/        # Schéma & migrations PostgreSQL
    └── src/           # Modules auth, users, tasks, friends, mail, prisma
```

---

## 🚀 Lancer en local

### Prérequis
- **Node.js** 20+
- **pnpm**
- Une base **PostgreSQL**

### 1. Backend
```bash
cd backend
pnpm install
pnpm prisma generate
pnpm prisma migrate dev
pnpm run start:dev
```

Variables d'environnement principales (`backend/.env`) :
```env
DATABASE_URL="postgresql://..."
JWT_SECRET="..."
PORT=5001
FRONTEND_URL="http://localhost:3000"
RESEND_API_KEY="re_..."
POLAR_ACCESS_TOKEN="polar_oat_..."
POLAR_WEBHOOK_SECRET="polar_whs_..."
```

### 2. Frontend
```bash
cd frontend
pnpm install
pnpm dev
```

Variables d'environnement principales (`frontend/.env`) :
```env
VITE_BACKEND_URL="http://localhost:5001"
BACKEND_URL="http://localhost:5001"
NEXTAUTH_SECRET="..."
GITHUB_CLIENT_ID="..."
GITHUB_CLIENT_SECRET="..."
GOOGLE_CLIENT_ID="..."
GOOGLE_CLIENT_SECRET="..."
```

L'application est ensuite accessible sur `http://localhost:3000`.
