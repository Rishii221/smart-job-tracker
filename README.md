# SmartJob Application Tracker

A responsive, browser-based workspace for tracking job applications, interviews, and outcomes.

[Live site](https://smart-job-tracker-silk.vercel.app/) · [GitHub repository](https://github.com/Rishii221/smart-job-tracker)

## Overview

Job seekers often manage application details across spreadsheets, notes, and email. SmartJob brings records, dates, and progress summaries into one local workspace.

## Features

- **Dashboard** — application counts, status distribution, searchable application list, and quick access to analytics and calendar.
- **My Applications** — add, edit, and delete records; search by company or title, filter by status and date, and sort by company, date, or status.
- **Calendar** — navigate months, filter events, inspect application and interview details, and view upcoming interviews.
- **Analytics** — Chart.js status distribution, monthly activity, cumulative application trend, and a conversion summary. Date and status filters update the figures.
- **Settings** — update the local profile, choose a light or dark theme and a default application status, export JSON or CSV, restore a validated JSON backup, or clear applications with confirmation.
- **Persistence** — applications and settings are saved in browser LocalStorage. Sample applications appear when no application list has been saved.
- **Accessibility** — labeled controls, keyboard-accessible dialogs, focus handling, and responsive layouts.

Conversion rates describe the share of matching records currently in Interview or Offer status. The app does not record status history.

## Technology

React, JavaScript, Vite, CSS Modules, Chart.js, react-chartjs-2, Vitest, React Testing Library, jsdom, and Prettier.

## Project structure

```text
src/
├── components/       # Shared UI, navigation, charts, and dialogs
├── data/             # Sample records and application validation
├── hooks/            # LocalStorage synchronization
├── pages/            # Dashboard, Applications, Calendar, Analytics, Settings
├── styles/           # Global styles and theme variables
├── test/             # Test setup and helpers
├── utils/            # Dates, filtering, analytics, and backup helpers
├── App.jsx           # Shared state and hash navigation
└── main.jsx          # React entry point
```

See [Project overview](PROJECT_OVERVIEW.md) for workflows and design decisions.

## Local development

Use Node.js 24.15 or later in the 24.x line, or Node.js 26 or later. Node.js 22.22.2 or later in the 22.x line also satisfies the installed test dependencies.

```bash
git clone https://github.com/Rishii221/smart-job-tracker.git
cd smart-job-tracker
npm ci
npm run dev
```

Open the URL printed by Vite. To preview a production build

```bash
npm run build
npm run preview
```

## Tests and formatting

```bash
npm test
npm run test:watch
npm run format:check
npm run format
```

The suite covers application workflows, filtering, navigation, date handling, analytics calculations, settings, backup validation, and LocalStorage behavior.

## Screenshots

| View      | Screenshot             |
| --------- | ---------------------- |
| Dashboard | Screenshot placeholder |
| Calendar  | Screenshot placeholder |
| Analytics | Screenshot placeholder |

## Deployment

Import the repository into Vercel, select the Vite preset, and use `npm run build` with output directory `dist`. Navigation uses URL hashes, so the current pages do not require server-side route rewrites. See [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite).

## Limitations

- Data belongs to the current browser and origin. There is no server, account, or cross-device synchronization.
- JSON backups contain application records only. Profile and preferences remain local.
- Conversion metrics use current statuses and cannot reconstruct past transitions.
- Invalid saved application data is preserved until a confirmed import or clear action replaces it.

## Future improvements

Potential extensions include optional synchronization, status history, and additional automated browser coverage. These are not implemented.
