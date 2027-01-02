# Project Overview

## Problem and Audience

Smart Job Tracker helps job seekers organize application records, dates, interview events, outcomes, and workspace preferences.

## Implemented Workflows

1. Review workspace totals and status distribution on the dashboard.
2. Create, read, update, and delete applications.
3. Search company or title; filter status and date bounds; sort and order records.
4. Browse application and interview events in the calendar.
5. Explore status, monthly activity, cumulative trend, and conversion analytics.
6. Persist profile, theme, and default-status settings.
7. Export JSON/CSV, import a validated collection, and replace or clear application data through confirmation workflows.
8. Reconcile legacy browser LocalStorage data with backend workspace data.

## Technical Architecture

The React frontend owns page navigation and workspace UI state. API calls are centralized in the frontend API client and modules. `useWorkspaceData` coordinates backend-backed application/settings state and mutations. `useLegacyMigration` reconciles historical browser data.

The Express backend validates HTTP requests, executes workspace-scoped services, and uses Prisma for PostgreSQL access. Prisma models workspaces, applications, settings, enums, relationships, indexes, and cascading deletion.

## Data and Persistence

Applications and settings are stored in PostgreSQL through the backend. Legacy browser data is treated as migration input rather than the primary workspace source. Migration reconciliation is repeated and verified before a completion receipt is stored.

## Verification Status

- Frontend unit/component tests use mocked API modules.
- Backend unit tests cover routes, services, validation, and failure behavior.
- PostgreSQL integration tests run only against the dedicated test database.
- A prior live verification established frontend/backend connectivity, browser page loading, settings display, API envelopes, and temporary CRUD cleanup.
- Live import/replacement/Clear All behavior was not executed against development data.

## Current Limitations

- Authentication and authorization are not implemented.
- The runtime initialization model supports one active workspace.
- Analytics use current status values and do not record status history.
- Deployment has not been performed as part of the implementation verification.

## Documentation

See the [documentation index](docs/README.md) for architecture, API, database, testing, deployment, Git workflow, and phase histories.
