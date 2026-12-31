# SmartJob Application Tracker

A responsive React-based job application tracker with CRUD operations, LocalStorage persistence, search, filtering, and automated tests. Its dashboard organizes applications through the Applied, Interview, Offer, and Rejected stages and summarizes activity and status distribution.

## Features

- Responsive SaaS dashboard with sidebar navigation, activity cards, status chart, and application table.
- Add, edit, and delete applications with accessible dialogs and required-field validation.
- Search by company or job title and filter by application status.
- Automatically save applications in browser LocalStorage under the versioned `smartjob.applications.v1` key.
- Seed sample applications only when no saved list exists. Corrupted saved data falls back to an empty list and remains untouched until the user makes a change.
- Vitest and React Testing Library coverage for CRUD, validation, search, filters, empty states, accessibility, and persistence.

## Technology stack

- React 19 and JavaScript (ES modules)
- Vite 8
- CSS Modules
- React Hooks and browser LocalStorage
- Vitest, jsdom, and React Testing Library

## Installation

```bash
npm install
```

## Development commands

```bash
npm run dev       # Start the Vite development server
npm run build     # Create a production build in dist/
npm run preview   # Preview the production build locally
npm test          # Run the test suite once
npm run test:watch # Run tests in watch mode
```

## Project structure

```text
src/
├── components/
│   ├── dashboard/       # Application form, delete confirmation, table, stats, chart
│   ├── layout/          # Sidebar and workspace layout
│   └── ui/              # Shared SVG icon component
├── data/                # Initial application records and status metadata
├── hooks/               # Reusable React hooks, including useLocalStorage
├── pages/               # Dashboard page and integration tests
├── styles/              # Global styles
└── test/                # Testing setup and shared render helpers
```

Component and page styles live in adjacent CSS Module files. No TypeScript or Tailwind is used.
