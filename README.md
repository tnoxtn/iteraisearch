<div align="center">

# 🛡️ iterai
### *AI-Powered Newspaper Title Verification System*

**Built for the Press Registrar General of India**

[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/Web-React_+_Vite-61DAFB?style=for-the-badge&logo=react)](https://react.dev/)
[![Flutter](https://img.shields.io/badge/Mobile-Flutter-02569B?style=for-the-badge&logo=flutter)](https://flutter.dev/)
[![Firebase](https://img.shields.io/badge/Auth-Firebase-FFCA28?style=for-the-badge&logo=firebase)](https://firebase.google.com/)
[![Supabase](https://img.shields.io/badge/DB-Supabase-3ECF8E?style=for-the-badge&logo=supabase)](https://supabase.com/)

</div>

---

## 🚀 What is iterai?

**iterai** instantly tells you whether a proposed newspaper or media title can legally be registered in India — checking against **76,500+ existing registered titles** in milliseconds.

No more waiting weeks for manual review. Type a title, get an answer.

---

## ✨ How It Works

```
User submits a title
       │
       ▼
┌─────────────────────────────────────────────┐
│              AI Verification Engine          │
│                                             │
│  1. Lexical Check    — Exact & fuzzy match  │
│  2. Phonetic Check   — Sounds-alike filter  │
│  3. Semantic AI      — Meaning-based match  │
│  4. Rule Engine      — PRGI compliance      │
└─────────────────────────────────────────────┘
       │
       ▼
   Approved ✅  or  Rejected ❌  with reasons
```

---

## 🧠 Tech Stack

| Layer | Technology |
|---|---|
| **AI / Backend** | Python · FastAPI · RapidFuzz · Sentence Transformers (HuggingFace) · Jellyfish (Metaphone) |
| **Database** | Supabase (PostgreSQL) — 76,500+ title records |
| **Web Frontend** | React 19 · Vite · Tailwind CSS |
| **Mobile App** | Flutter · Dart |
| **Auth & Realtime DB** | Firebase Auth · Firestore |
| **Deployment** | Railway (backend) · Firebase Hosting (web) |

---

## 🗂️ Monorepo Structure

```
iterai/
├── iterai/            # React Web App (Vite + Tailwind)
├── iteraiApp/         # Flutter Mobile App (Android + iOS)
└── iteraiBackend/     # Python FastAPI Backend
```

---

## ⚡ Key Features

- 🔍 **Multi-layer AI matching** — phonetic, semantic, lexical, and rule-based checks run in parallel
- 🎙️ **Voice search** — speak your title in Hindi or English via Web Speech API
- 📊 **Live analytics dashboard** — real-time rejection trends, similarity distributions, submission graphs
- 🔐 **Auth-gated verification** — Firebase Authentication with per-user search history
- 📱 **Cross-platform** — identical experience on web and native mobile
- ⚡ **Sub-second results** — vector search over 76K+ titles in milliseconds

---

## 🛠️ Running Locally

### Backend
```bash
cd iteraiBackend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### Web App
```bash
cd iterai
npm install
npm run dev
```

### Mobile App
```bash
cd iteraiApp/iterai
flutter pub get
flutter run
```

---

## 👥 Team

Built with ❤️ at a hackathon, targeting the **Digital India** initiative for modernizing media title registration at the Press Registrar General of India (PRGI).

---

<div align="center">
  <sub>2026 iterai · All Rights Reserved</sub>
</div>
