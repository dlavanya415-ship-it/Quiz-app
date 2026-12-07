# QuizPulse — Interactive Engineering Quiz Application

QuizPulse is a responsive, tactile editorial-meets-gamified quiz web application built with React, TypeScript, Tailwind CSS, Lucide Icons, and `canvas-confetti`. It runs completely client-side with a curated 50-question JSON dataset across five technical tracks and zero external backend dependencies.

## Features

- **Quick Play (60s Blitz)**: 1-click instant sprint shuffling all 50 questions against a global 60-second clock.
- **Daily 5-Question Challenge**: Deterministic daily curated 5-question sprint (1 question per category, seeded by date) with persistent daily streak tracking.
- **Custom Quiz Builder**: Configure Topic (`All Topics` or any single track), Difficulty (`Mixed`, `Easy`, `Medium`, `Hard`), and Length (`5`, `10`, or `15` questions).
- **Five Subject Tracks (50 Questions Total)**:
  - **Web Development** (10 questions)
  - **Python & DSA** (10 questions)
  - **Artificial Intelligence** (10 questions)
  - **Java & Full-Stack** (10 questions)
  - **General Tech Trivia** (10 questions)
- **In-Quiz Lifelines (1 Use Each Per Quiz)**:
  - `50:50 Split` (`F`): Eliminates two incorrect options.
  - `+10s Freeze` (`T`): Adds 10 extra seconds to the active timer.
  - `Hint Peek` (`H`): Reveals a conceptual clue without spoiling the answer.
- **Streak Multipliers & Speed Bonuses**:
  - Consecutive correct answers activate Fire Streak multipliers (`×1.5` at 3+ streak, `×2.0` at 5+ streak).
  - Answering correctly within 5 seconds awards a `+50 Speed Bonus` popup.
- **Results Analytics & Review**:
  - Celebratory `canvas-confetti` burst on scores `>= 80%`.
  - XP breakdown (`Base XP` + `Speed Bonus` + `Streak Bonus`), category accuracy bars, and rank progression (`Novice` → `Scholar` → `Master`).
  - Filterable question review (`All`, `Incorrect Only`, `Bookmarked`) and one-click emoji scorecard copy.

## UI/UX Highlights

- **Palette**: Warm Alabaster (`#FAF8F5`) dot-grid canvas, crisp White (`#FFFFFF`) elevated cards with `1px solid #E7E5E4` borders, Deep Forest Teal (`#0F766E`) primary accent, Vibrant Amber (`#F59E0B`) streak/XP highlights, and Emerald/Coral Rose semantic feedback.
- **Typography**: `Plus Jakarta Sans` for prose/headings and `JetBrains Mono` (`tabular-nums`) for countdown rings, XP counters, keycaps, and dark-themed code snippet blocks.
- **Synthesized Web Audio Micro-Sounds**: Zero-dependency Web Audio API tones (click, ascending correct chime, wrong thud, and final 3-second tick-tock) with a navbar Mute/Unmute toggle.
- **Keyboard-First Speed Navigation**: `1`–`4` or `A`–`D` to answer, `F` for 50:50, `T` for +10s Freeze, `H` for Hint, `B` to bookmark, and `Enter`/`Space` to advance.
- **Mobile-First Ergonomics**: Thumb-friendly docked bottom action bar on mobile viewports.

## Tech Stack

- **UI & State**: React 19, TypeScript
- **Build & Tooling**: Vite 8, Tailwind CSS v4
- **Icons, Motion & Effects**: `lucide-react`, `motion`, `canvas-confetti`
- **Persistence & Audio**: `localStorage` + Web Audio API

## Folder Structure

```text
├── index.html                         # Fonts & QuizPulse metadata
├── package.json                       # Dependencies and npm scripts
├── README.md                          # Project documentation
└── src/
    ├── App.tsx                        # Application state & screen routing
    ├── index.css                      # Tailwind v4 theme, dot-grid & shake animation
    ├── main.tsx                       # Entry mount
    ├── types/
    │   └── quiz.ts                    # Quiz, lifeline, XP & storage interfaces
    ├── data/
    │   ├── categories.ts              # 5 category metadata definitions
    │   └── questions.json             # 50-question dataset with hints & code snippets
    ├── utils/
    │   ├── quizBuilder.ts             # Blitz, Daily 5, Custom & Category builders
    │   ├── sound.ts                   # Web Audio API sound synthesizer
    │   └── storage.ts                 # localStorage XP, rank, streak & bookmark engine
    └── components/
        ├── Header.tsx                 # Top bar: XP rank, daily streak, mute & scores button
        ├── HomeScreen.tsx             # Hero quick-launch, stats, custom builder & bento grid
        ├── QuizScreen.tsx             # Active arena: timer ring, lifelines & code blocks
        ├── ResultsScreen.tsx          # Score gauge, XP breakdown, review & scorecard copy
        ├── RecentScoresDrawer.tsx     # Slide-over recent sessions drawer
        └── Toast.tsx                  # Notification toast
```

## Setup Instructions

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Run TypeScript checks and production build:
   ```bash
   npm run lint
   npm run build
   ```
