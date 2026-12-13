# 🎒 Edura Kids — A Gamified Digital Learning Platform

A fun, emoji-powered learning app for kids with a parent dashboard — built in pure **HTML, CSS & JavaScript** (no backend, no build step). All progress is saved in the browser via `localStorage`, so it works **fully offline**.

## 🚀 How to Run

**With the AI chatbot (Groq-powered Kido 🤖):**

```bash
cd edura-kids/backend
pip install -r requirements.txt
# paste your Groq API key into GROQ_API_KEY in server.py (POC only!)
python3 server.py
# open http://127.0.0.1:8080
```

**Without AI (fully offline):** just open `index.html` in any browser — Kido falls back to its built-in rule-based replies.

## ✨ Features

### 🧒 For Kids
- 🎮 **Game Zone** — Math Pop (arithmetic), Memory Match (emoji pairs), Word Builder (unscramble)
- 📺 **Story Lessons** — Counting, Animals, Space, Water Cycle (slide-based, offline)
- 📝 **Quizzes** — English, Maths, Science & GK with instant feedback
- 🪙 **Coins & Rewards** — earn coins for every correct answer, game and lesson
- 🔥 **Daily Streaks** — with missed-streak alerts
- 🏆 **Achievements & Avatars** — subject badges and overall rank (🐣 → 🦸)
- 🗺️ **Personalized Road Map** — rule-based "AI" path generated from quiz averages
- 🤖 **Ask Kido** — friendly chatbot with facts, jokes and score reports

### 👨‍👩‍👧 For Parents
- 📊 **Dashboard** — overall average, total quizzes, strongest subject, needs-practice subject
- 🟣 **Subject-wise score rings** (pure CSS conic-gradient charts)
- 🗺️ **Learning road map** in parent-friendly language
- 🕒 **Recent activity feed** of everything the child did

## 📁 Structure

```
edura-kids/
├── index.html        # all screens (SPA)
├── css/style.css     # playful pastel theme
└── js/
    ├── data.js       # quizzes, lessons, words, chatbot replies
    └── app.js        # navigation, games, streaks, dashboard logic
```

Inspired by the Edura project (IIIT Kota, Group 5).
