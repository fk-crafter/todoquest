# ⚔️ TodoQuest

> Turn your daily tasks into a full-fledged RPG adventure.

[![Live Demo](https://img.shields.io/badge/Live-to--doquest.vercel.app-2563EB?style=for-the-badge&logo=vercel&logoColor=white)](https://to-doquest.vercel.app)
[![TanStack Start](https://img.shields.io/badge/TanStack_Start-React_19-00B4D8?style=for-the-badge&logo=react&logoColor=white)](https://tanstack.com/start)
[![NestJS](https://img.shields.io/badge/NestJS-11-E0234E?style=for-the-badge&logo=nestjs&logoColor=white)](https://nestjs.com)
[![Prisma](https://img.shields.io/badge/Prisma-PostgreSQL-2D3748?style=for-the-badge&logo=prisma&logoColor=white)](https://www.prisma.io)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)

---

## ✨ Features

- **Quests & Difficulty System**: create, reorder (drag & drop), edit, and complete tasks (`EASY`, `MEDIUM`, `HARD`, `EPIC`) with time-spent tracking.
- **RPG Progression**: earn XP and gold, level up, and unlock your class at level 20 (**Archer**, **Mage**, **Swordsman**).
- **Shop & Customization**: purchase avatar frames, titles, visual themes (`Magma`, `Forest`, `Cyber`), **Double XP** potions, and **Streak Freezes** (payments powered by **Polar**).
- **Friends & Monster Invasions**: add friends via their `#userTag`, inspect their profiles, and send monsters to invade their camp.
- **Streaks, Daily Rewards & Achievements**: keep your daily streak alive and unlock shareable achievement cards.
- **Multilingual & Retro Atmosphere**: **EN / FR** interface, pixel-art aesthetic (`Press Start 2P`), sound effects, background music, and **PWA** support.
- **Full Authentication**: Email/Password (with **Resend** email verification), **Google OAuth**, and **GitHub OAuth**.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | TanStack Start, React 19, Vite 8, Nitro, Tailwind CSS v4, TanStack Query, GSAP, Motion, `@dnd-kit`, React Hook Form + Zod |
| **Backend** | NestJS 11, Prisma, PostgreSQL, Passport + JWT, bcrypt, `class-validator` |
| **Services** | Resend (emails), Polar (payments & webhooks), Vercel (frontend), Railway (backend & database) |

---

## 📁 Project Structure

```text
todoquest/
├── frontend/          # TanStack Start app (React 19 + Vite 8 + Tailwind v4)
│   ├── public/        # Pixel-art sprites, audio assets, PWA manifest
│   └── src/
│       ├── components/
│       ├── context/
│       ├── lib/       # Auth, i18n, utilities
│       ├── messages/  # EN / FR translation dictionaries
│       └── routes/    # Localized routes ($locale/*) + OAuth API (/api/auth/$)
└── backend/           # NestJS + Prisma REST API
    ├── prisma/        # PostgreSQL schema & migrations
    └── src/           # auth, users, tasks, friends, mail, prisma modules
```

---

## 🚀 Run Locally

### Prerequisites
- **Node.js** 20+
- **pnpm**
- A **PostgreSQL** database

### 1. Backend
```bash
cd backend
pnpm install
pnpm prisma generate
pnpm prisma migrate dev
pnpm run start:dev
```

Key environment variables (`backend/.env`):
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

Key environment variables (`frontend/.env`):
```env
VITE_BACKEND_URL="http://localhost:5001"
BACKEND_URL="http://localhost:5001"
NEXTAUTH_SECRET="..."
GITHUB_CLIENT_ID="..."
GITHUB_CLIENT_SECRET="..."
GOOGLE_CLIENT_ID="..."
GOOGLE_CLIENT_SECRET="..."
```

The app will be available at `http://localhost:3000`.
