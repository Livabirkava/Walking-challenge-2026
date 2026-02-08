# Walking Challenge 2026 – v2

A team-based step-tracking challenge application with phase-based progress tracking, individual rankings, and admin controls. Built with React + Vite + Tailwind CSS.

## Features

- **3 Phases** (Jan, Feb, Mar 2026) with daily challenge tracking
- **Team & Individual Rankings** with filterable phase-based views
- **Top 3 Winners** display for teams and individuals per phase
- **Admin Mode** with password-protected editing capabilities
- **Persistent Storage** using localStorage (data survives page refresh)
- **Responsive Design** optimized for mobile and desktop

## Phases

| Phase | Dates      | Workdays |
|-------|-----------|----------|
| 1     | Jan 12–30 | 15       |
| 2     | Feb 2–27  | 18       |
| 3     | Mar 2–31  | 19       |

## Getting Started

### Prerequisites
- Node.js 16+ and npm

### Installation & Running

```bash
git clone https://github.com/Livabirkava/Walking-challenge-2026.git
cd Walking-challenge-2026
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Production Build

```bash
npm run build
npm run preview
```

## Usage

### Admin Mode

1. Click the **Admin** button in the top-right corner
2. Enter the admin code: `walkingadmin`
3. Edit participant progress numbers directly in tables

### Views

- **Phase Tabs**: Switch between Phase 1, 2, 3 to track specific phase progress
- **TOP 3 Winners**: See top teams and individuals per phase with medal icons
- **Individual Ranking**: 
  - Click **All Phases** to see total scores
  - Click **Phase 1/2/3** to see individual phase winners
- **Team Views**: Click team cards to expand detailed member tables

## Data Storage

All data is stored in **browser localStorage** using the key `walking_challenge_2026_teams`. Data persists across page reloads.

## Architecture

```
src/
  ├── main.jsx              # React entry point
  ├── App.jsx               # Main wrapper
  ├── HabitTracker.jsx      # Core component (all functionality)
  └── index.css             # Global styles
```

## Deployment

Ready to deploy to Vercel, Netlify, or any static host.

```bash
npm run build
# Deploy the `dist/` folder
```

## Technologies

- **React 18** — UI framework
- **Vite 5** — Build tool & dev server
- **Tailwind CSS 3** — Styling
- **Lucide React** — Icons

## License

Private project. 2026 © Walking Challenge Team.
