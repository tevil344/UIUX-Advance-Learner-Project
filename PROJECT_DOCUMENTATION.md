# MindEase — Complete Project Documentation

## 📋 Table of Contents

1. [Project Overview](#-project-overview)
2. [Problem Statement](#-problem-statement)
3. [How MindEase Helps Daily](#-how-mindease-helps-in-daily-life)
4. [Feature Breakdown](#-feature-breakdown)
5. [AI Integration — Deep Dive](#-ai-integration--deep-dive)
6. [Tech Stack & Architecture](#-tech-stack--architecture)
7. [Database Schema](#-database-schema)
8. [Safety & Ethics](#-safety--ethics)
9. [How to Run](#-how-to-run)
10. [Future Roadmap](#-future-roadmap)

---

## 🧠 Project Overview

**MindEase** is an AI-powered mental wellness web application that combines **journaling**, **mood tracking**, **Cognitive Behavioural Therapy (CBT) exercises**, and **guided meditation** into a single, private, and anonymous platform.

Unlike generic wellness apps that offer one-size-fits-all advice, MindEase uses **AI-driven emotional analysis** to understand your unique emotional patterns and provide **personalised, evidence-based support** adapted to how you're actually feeling — not how someone assumes you feel.

### Key Principles

| Principle | How MindEase Implements It |
|-----------|---------------------------|
| **Privacy-first** | Anonymous aliases instead of real names. No account email required. |
| **Evidence-based** | All CBT exercises follow clinical CBT protocols (thought records, cognitive reframing, behavioural activation, 4-7-8 breathing). |
| **Personalised** | AI adapts responses based on your mood trends, emotional vocabulary, and drift levels. |
| **Non-judgmental** | The tone is warm, validating, and never prescriptive. MindEase is a companion, not a therapist. |
| **Accessible** | Supports 7 languages (English, Hindi, Bengali, Kannada, Marathi, Tamil, Telugu). |

---

## 🎯 Problem Statement

Mental health support has three major gaps:

1. **Accessibility** — Therapy is expensive and waitlists are long. Many people in India and South Asia don't have access to professional mental health support.
2. **Stigma** — People avoid seeking help because they fear judgement. Anonymous tools lower this barrier.
3. **Self-awareness** — Most people don't notice their emotional patterns until they're in crisis. By the time they realise they've been spiralling, it's already severe.

**MindEase bridges these gaps** by providing:
- A **free, anonymous** tool that requires zero personal information
- **AI-powered pattern detection** that spots emotional drift before the user notices it
- **Structured CBT exercises** that are clinically validated but delivered in a friendly, non-clinical way

---

## 🌟 How MindEase Helps in Daily Life

### Morning Routine — Set Your Intention
When you open MindEase each day, the **Daily Intention Card** on the dashboard lets you set a focus for the day. Research shows that setting a specific intention (e.g., "I will take three slow breaths when I feel overwhelmed") increases the likelihood of follow-through by **2-3×**.

**Example daily intentions:**
- "I will be kind to myself today"
- "I will notice one good thing"
- "I will reach out to one person I trust"

### Throughout the Day — Journal & Track
Whenever you feel something worth noting, open the **Journal** and write freely. MindEase doesn't judge — it listens. Behind the scenes, it's analysing your emotional vocabulary to detect patterns you might not notice yourself.

**What it tracks:**
- **Mood score** (1-10) — how you're feeling right now
- **Emotional clusters** — is your writing leaning toward overwhelm, isolation, self-criticism, fear, grief, or positive anchoring?
- **Word frequency** — which emotional words appear most often in your writing?
- **Drift detection** — has your emotional baseline shifted significantly this week?

### When You're Struggling — CBT Exercises
When difficult emotions arise, MindEase offers four evidence-based CBT exercises, each with a dedicated interactive experience:

| Exercise | When to Use It | What It Does |
|----------|---------------|-------------|
| **Thought Record** | When you're stuck in a negative thought loop | Guides you through a 6-step process: identify the thought → examine evidence for and against → create a balanced alternative |
| **Cognitive Reframing** | When you notice distorted thinking | Helps you identify which cognitive distortion you're experiencing (all-or-nothing, catastrophizing, mind-reading, etc.) and rewrite the thought more fairly |
| **Behavioural Activation** | When you lack motivation or energy | Assesses your energy level, suggests appropriate activities, helps you schedule them, and creates a barrier/coping plan |
| **4-7-8 Breathing** | When you feel physically tense or anxious | Guides you through 3 rounds of timed breathing with a visual pulsing animation and tension tracking |

### Wind-Down — Meditation
The **Guided Meditation** feature offers timed sessions (3-15 minutes) with ambient soundscapes (rain, ocean, forest, fireplace, white noise). You can enable a breathing overlay for additional guidance. After each session, MindEase suggests a follow-up action.

### Weekly — Review Your Insights
Every week, MindEase generates a **Weekly Insight** based on your journal entries. It shows:
- Your **dominant emotional theme** (e.g., "Overwhelm was your primary theme this week")
- Your **most-used emotional words** (e.g., "stuck" appeared 4 times)
- A **theme breakdown** showing the percentage of each emotional cluster
- A **suggested CBT exercise** based on your dominant cluster

### Over Time — Mood Timeline & Heatmap
The **Mood Timeline** shows your emotional trajectory over time as both a bar chart and a GitHub-style heatmap calendar. You can spot patterns like:
- "My mood dips every Monday"
- "I've had 3 drift flags this month — something needs attention"
- "My streak is 12 days — I'm showing up consistently"

---

## 🔧 Feature Breakdown

### 1. Dashboard
- Personalised greeting with anonymous alias
- **Daily Intention Card** — set and track a daily focus (persists in localStorage, resets daily)
- Today's mood with emoji indicator
- Streak counter (consecutive journaling days)
- Emotional drift indicator (Stable / Mild / Moderate / Elevated)
- Weekly insight notification
- Quick action links to all features
- Safety check-in link when drift is elevated

### 2. Journaling
- Free-form text journaling
- Mood slider (1-10)
- Multiple entries per day
- Entry history with emotional scores
- Voice journaling placeholder (coming soon)

### 3. CBT Companion
- **4 exercise types**, each with a dedicated interactive UI
- **AI-powered chat** for contextual guidance
- **Mood tracking** before and after each session
- **Session history** with mood deltas
- **Session summary card** with motivational quote and next-action suggestions
- **Progress badges** on exercises page
- **"Recommended for you"** tag based on dominant emotional cluster

### 4. Meditation
- **Circular SVG timer** with smooth progress ring
- **6 ambient soundscapes** generated via Web Audio API (no external files)
- **4 duration options** (3, 5, 10, 15 minutes)
- **Optional breathing guide overlay** during meditation
- **Session complete screen** with next-action suggestions
- **Dark ambient gradient background** during active sessions

### 5. Mood Timeline
- **Bar chart view** — visual mood bars with drift highlighting
- **Calendar heatmap view** — GitHub-style 91-day grid
- Click-to-navigate to journal entries
- Tooltips showing date and mood score

### 6. Weekly Insights
- Dominant emotional cluster identification
- Top emotional words analysis
- Cluster breakdown percentages
- Actionable insight copy
- Link to relevant CBT exercise

### 7. Settings
- Language selection (7 languages)
- Alias regeneration
- Data export (JSON)
- Data deletion
- Privacy notice

---

## 🤖 AI Integration — Deep Dive

MindEase uses AI at **three distinct layers**, each serving a different purpose:

### Layer 1: On-Device Text Analysis (No AI API needed)

**Location:** `src/lib/mindeaseService.ts` → `getTopEmotionalWords()` and `src/lib/constants.ts` → `WORD_TO_CLUSTER`

When you submit a journal entry, MindEase runs **on-device emotional word analysis** before anything is sent to the server:

1. Your journal text is **tokenised** (split into words)
2. Each word is matched against a **curated emotional lexicon** of 100+ words mapped to 6 emotional clusters:
   - **Overwhelm** — stuck, drowning, too much, pressure, chaos, crushed, suffocating...
   - **Isolation** — alone, lonely, invisible, ignored, abandoned, disconnected...
   - **Self-criticism** — failure, stupid, worthless, pathetic, disappointed, ugly...
   - **Fear** — afraid, scared, panic, terrified, worried, anxious, dread...
   - **Grief** — loss, missing, gone, heartbreak, mourning, empty...
   - **Positive anchor** — grateful, hopeful, calm, proud, loved, safe, strong...
3. The **top 5 most frequent emotional words** are stored
4. The **dominant cluster** is determined by word frequency
5. This data feeds into the **Drift Detection** and **Weekly Insights** systems

**Why on-device?** Privacy. Your raw journal text never needs to leave the device for emotional pattern detection. The AI API only receives derived signals (cluster names, word frequencies), not your actual words.

### Layer 2: Supabase Edge Functions (Drift & Baseline)

**Location:** `supabase/functions/score-entry/`, `update-baseline/`, `weekly-drift/`

These serverless functions run on Supabase Edge and perform:

1. **Entry Scoring** — When a journal entry is submitted, it's scored on 5 axes:
   - **Valence** (positive/negative emotional tone)
   - **Arousal** (emotional intensity/activation)
   - **Coping** (evidence of healthy coping strategies)
   - **Social** (social connection/isolation indicators)
   - **Risk** (self-harm/crisis language detection)

2. **Baseline Tracking** — Over time, MindEase builds a personalised **emotional baseline** for each user. This is the "normal range" of their emotional scores.

3. **Drift Detection** — The system compares recent entries against the baseline. When scores deviate significantly, a **drift flag** is raised:
   - **Level 0** — Stable (within normal range)
   - **Level 1** — Mild shift (slightly outside normal)
   - **Level 2** — Moderate shift (noticeably different)
   - **Level 3** — Elevated (triggers safety check-in prompt)

### Layer 3: OpenAI GPT-4o-mini — CBT Companion Chat

**Location:** `supabase/functions/cbt-companion/index.ts`

This is the most sophisticated AI integration. When a user chats with the CBT companion, every message is processed through a **context-rich AI pipeline**:

#### What the AI Receives (System Prompt Context):
```
- Current mood score (1-10)
- 7-day mood trend (improving / stable / dipping)
- Drift level (0-3)
- Dominant emotional cluster this week
- Top 3 vocabulary words from recent journaling
- Last exercise completed and how many days ago
- Current exercise type
- Up to 8 recent chat messages for conversational continuity
```

#### How the AI Behaves:
The system prompt enforces strict **clinical-grade guardrails**:

| Rule | Purpose |
|------|---------|
| Ask one question at a time | Prevents overwhelming the user |
| 70-140 word responses | Keeps responses focused and digestible |
| Socratic questioning only | Guides the user to their own insights rather than prescribing answers |
| End with a concrete action | Ensures every session produces something actionable |
| Adjust pacing for drift level ≥ 2 | Slower, gentler approach when the user is emotionally vulnerable |
| Validate before questioning | For self-criticism cluster, acknowledge the pain before challenging the thought |
| Suggest low-pressure connection | For isolation cluster, nudge toward social contact without pressure |

#### Safety Escalation:
If the AI detects **risk language** (suicidal ideation, self-harm keywords), it automatically appends crisis helpline information:
- **iCall:** 9152987821
- **Vandrevala Foundation:** 1860-2662-345

This detection happens at **three levels**:
1. **Client-side regex** — immediate pattern matching before the API call
2. **Edge function regex** — server-side check on all messages + history
3. **AI response** — the system prompt instructs the AI to include helplines if risk is detected

#### Fallback System:
If the OpenAI API fails (timeout, rate limit, network error), MindEase doesn't break. It has a **multi-layered fallback system**:

1. **Context-aware fallback** — Analyses the user's message locally and generates a relevant response based on detected emotions and exercise type
2. **Emotion-specific validation** — Different opening lines for anxiety, exhaustion, self-criticism, and isolation
3. **Exercise-specific guidance** — Provides the correct next step for whichever exercise the user is doing
4. **Retry with timeout** — 7-second timeout with 1 retry before falling back

---

## 🏗️ Tech Stack & Architecture

```
┌─────────────────────────────────────────────┐
│                 FRONTEND                     │
│  React 19 + Vite + TypeScript               │
│  Tailwind CSS v4 + Framer Motion            │
│  Zustand (state) + i18next (7 languages)    │
│  Web Audio API (meditation sounds)          │
└──────────────────┬──────────────────────────┘
                   │ Supabase Client SDK
┌──────────────────▼──────────────────────────┐
│               SUPABASE                       │
│  ┌─────────────────────────────────────┐    │
│  │  Auth (Anonymous sign-in)           │    │
│  ├─────────────────────────────────────┤    │
│  │  PostgreSQL Database                │    │
│  │  - users, journal_entries           │    │
│  │  - weekly_insights, word_freq       │    │
│  │  - cbt_sessions, drift_flags       │    │
│  │  - user_baselines                   │    │
│  ├─────────────────────────────────────┤    │
│  │  Edge Functions (Deno)              │    │
│  │  - score-entry (5-axis scoring)     │    │
│  │  - update-baseline (drift calc)     │    │
│  │  - weekly-drift (insight gen)       │    │
│  │  - cbt-companion (AI chat)  ───────────> OpenAI GPT-4o-mini
│  └─────────────────────────────────────┘    │
└─────────────────────────────────────────────┘
```

### Key Dependencies

| Package | Purpose |
|---------|---------|
| `react` 19 | UI framework |
| `vite` 8 | Build tool |
| `@supabase/supabase-js` | Database + Auth + Edge Functions |
| `framer-motion` | Smooth page transitions and animations |
| `zustand` | Lightweight state management |
| `i18next` + `react-i18next` | Internationalisation (7 languages) |
| `lucide-react` | Icon library |
| `react-router-dom` | Client-side routing |

---

## 🗄️ Database Schema

| Table | Purpose |
|-------|---------|
| `users` | Anonymous user profiles (alias, language, created_at) |
| `journal_entries` | Journal text + 5-axis emotional scores + drift flags |
| `weekly_insights` | AI-generated weekly analysis (dominant cluster, top words, insight copy) |
| `word_freq` | Emotional word frequency tracking per user per week |
| `cbt_sessions` | CBT exercise history (type, mood before/after, messages, completion) |
| `drift_flags` | Historical record of emotional drift events |
| `user_baselines` | Personalised emotional baseline scores per user |

---

## 🛡️ Safety & Ethics

### Crisis Detection
MindEase monitors for crisis-related language at three levels (client-side, edge function, AI prompt). When detected:
- Crisis helpline numbers are displayed immediately
- The safety check-in page is surfaced
- The AI companion adjusts its tone to be supportive and resource-focused

### Privacy
- **No email or real name required** — users are identified by anonymous aliases (e.g., "GladWave508")
- **On-device text analysis** — emotional patterns are detected locally before any data reaches the server
- **Data export** — users can export all their data as JSON at any time
- **Data deletion** — one-click permanent deletion of all user data
- **No third-party tracking** — no analytics SDKs, no ad networks

### Ethical AI Usage
- MindEase **explicitly states it is not a therapist**
- The AI uses **Socratic questioning** rather than giving direct advice
- The system prompt **never diagnoses** or uses clinical labels
- Drift detection and safety nudges are designed to **complement, not replace** professional support

---

## 🚀 How to Run

### Prerequisites
- Node.js 18+
- npm or pnpm

### Setup
```bash
# Clone the repository
git clone https://github.com/tevil344/UIUX-Advance-Learner-Project.git
cd UIUX-Advance-Learner-Project

# Install dependencies
npm install

# Create environment file
cp .env.example .env
# Edit .env with your Supabase URL and anon key

# Start development server
npm run dev
```

### Environment Variables
```
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

> **Note:** The app works in **demo mode** without Supabase credentials, using mock data for all features.

---

## 🔮 Future Roadmap

- **Voice Journaling** — Speech-to-text journaling with emotion detection from voice tone
- **Mood Goal Setting** — Set weekly mood targets and track progress
- **Community Challenges** — Anonymous group wellness challenges (e.g., "7-day gratitude challenge")
- **Therapist Integration** — Optional sharing of insights with a therapist
- **Wearable Integration** — Import heart rate and sleep data for richer emotional context
- **Progressive Web App** — Offline support and installability
- **Dark Mode Toggle** — Manual dark/light mode switching

---

*Built with ❤️ for mental wellness accessibility.*
