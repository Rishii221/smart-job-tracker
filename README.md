# Smart Job Tracker

A full-stack job application tracker built with React, Express, Prisma, and PostgreSQL.

[Live site](https://smart-job-tracker-silk.vercel.app/) · [GitHub repository](https://github.com/Rishii221/smart-job-tracker)

## Overview

Smart Job Tracker organizes applications, interview dates, analytics, calendar activity, profile preferences, and workspace data. The React frontend communicates with an Express API, with application and settings persistence in PostgreSQL.

## Key Features

- Dashboard totals and status distribution.
- Application CRUD with search, status/date filters, and sorting.
- Calendar application and interview events.
- Analytics charts and conversion summaries.
- Profile, theme, and default-status settings.
- JSON/CSV export and validated JSON import workflows.
- Legacy LocalStorage migration reconciliation.
- Import and atomic replacement APIs.

## Technology Stack

| Area           | Technology                                |
| -------------- | ----------------------------------------- |
| Frontend       | React 19, JavaScript, Vite 8, CSS Modules |
| Charts         | Chart.js, react-chartjs-2                 |
| Backend        | Node.js, Express 5                        |
| Database       | PostgreSQL, Prisma 7                      |
| Frontend tests | Vitest, React Testing Library, jsdom      |
| Backend tests  | Node.js `node:test`                       |

## Architecture

```mermaid
flowchart LR
    Browser[React Frontend] --> API[Express API]
    API --> Services[Backend Services]
    Services --> Prisma[Prisma Client]
    Prisma --> PostgreSQL[(PostgreSQL)]
```

The React application is in `frontend/`; the Express/Prisma backend is in `backend/`. Detailed documentation is maintained in [`docs/`](docs/README.md).

## Project Structure

```text
smart-job-tracker/
├── frontend/
│   ├── src/
│   ├── index.html
│   └── package.json
├── backend/
│   ├── src/
│   ├── prisma/
│   ├── tests/
│   └── package.json
├── docs/
├── README.md
└── PROJECT_OVERVIEW.md
```

## Local Setup

### Frontend

```bash
cd frontend
npm ci
npm run dev
```

### Backend

```bash
cd backend
npm ci
npm run dev
```

Configure environment variables before starting the backend or frontend. Never commit `.env` credentials.

See [Local Setup](docs/deployment/LOCAL_SETUP.md) and [Environment Variables](docs/deployment/ENVIRONMENT_VARIABLES.md).

### Database

Create a development PostgreSQL database and configure `DATABASE_URL` in `backend/.env`. Create a separate `smart_job_tracker_test` database for integration testing and configure `TEST_DATABASE_URL`.

```bash
cd backend
npx prisma migrate deploy --config prisma.config.js
```

Full database instructions are in [Database Setup](docs/database/DATABASE_SETUP.md).

## Testing

```bash
cd frontend
npm test
npm run build
npm run format:check

cd ../backend
npm test
npm run test:integration
npx prisma validate --config prisma.config.js
```

Integration tests are guarded to target `smart_job_tracker_test` only. See [Testing Strategy](docs/testing/TESTING_STRATEGY.md).

## Documentation

- [Documentation index](docs/README.md)
- [Project overview](PROJECT_OVERVIEW.md)
- [Architecture](docs/architecture/SYSTEM_ARCHITECTURE.md)
- [API reference](docs/api/API_REFERENCE.md)
- [Database schema](docs/database/DATABASE_SCHEMA.md)
- [Final verification](docs/development/PHASE_4G_FINAL_VERIFICATION.md)
- [Git workflow](docs/git/GIT_WORKFLOW.md)

## Screenshots

No actual screenshots are included in the repository audit. This section is intentionally left without invented placeholders.

## Known Verification Boundaries

Automated frontend tests mock API calls. PostgreSQL integration tests run only in the dedicated test database. A prior live verification confirmed frontend/backend connectivity, browser page loading, settings display, API envelopes, and temporary CRUD cleanup. Live destructive workflows and backend-unavailable UI behavior were not executed against development data.
