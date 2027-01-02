# Project Overview

## Purpose

Smart Job Tracker is a full-stack application for organizing job-search activity. It tracks applications, status, application and interview dates, notes, and workspace settings across a React frontend and an Express API backed by PostgreSQL.

## Objectives

- Provide dashboard totals and status summaries.
- Search, filter, and sort job applications.
- Present application activity in calendar and analytics views.
- Persist applications and preferences in PostgreSQL.
- Support migration from browser LocalStorage data.
- Provide atomic import and replacement operations for application collections.

## Technology

| Area             | Technology                                |
| ---------------- | ----------------------------------------- |
| Frontend         | React 19, JavaScript, Vite 8, CSS Modules |
| Visualization    | Chart.js, react-chartjs-2                 |
| Frontend testing | Vitest, React Testing Library, jsdom      |
| Backend          | Node.js, Express 5                        |
| Database         | PostgreSQL with Prisma 7                  |
| Database driver  | pg, Prisma PostgreSQL adapter             |
| Backend testing  | Node.js `node:test`                       |

Versions are the major/minor versions recorded in the frontend and backend package manifests.

## Architecture Summary

```mermaid
flowchart LR
    Browser[Browser React UI] --> API[Express API]
    API --> Service[Application and Settings Services]
    Service --> Prisma[Prisma Client]
    Prisma --> PostgreSQL[(PostgreSQL)]
```

## Repository Structure

```text
smart-job-tracker/
├── frontend/         React application and browser tests
├── backend/          Express API, Prisma schema, and server tests
├── docs/             Technical documentation
├── README.md
└── PROJECT_OVERVIEW.md
```

See [System Architecture](../architecture/SYSTEM_ARCHITECTURE.md) for detailed component boundaries.
