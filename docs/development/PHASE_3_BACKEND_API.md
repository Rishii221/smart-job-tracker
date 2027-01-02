# Phase 3: Backend API

## Objective

Implement workspace initialization, application CRUD, settings persistence, validation, filtering, and sorting.

## Features Implemented

- Workspace initialization and settings repair.
- Application create, read, update, and delete operations.
- Workspace-scoped application queries.
- Search across company and title.
- Status and inclusive date filters.
- Sort by company, applied date, or status.
- Settings read and partial update.
- Default status resolution during application creation.

## Files

- `backend/src/services/workspace.service.js`
- `backend/src/services/application.service.js`
- `backend/src/services/settings.service.js`
- `backend/src/controllers/application.controller.js`
- `backend/src/controllers/settings.controller.js`
- `backend/src/routes/applications.js`
- `backend/src/routes/settings.js`
- `backend/src/validators/application.js`
- `backend/src/validators/applicationQuery.js`
- `backend/src/validators/settings.js`
- Backend test suite under `backend/tests/`

## Technical Decisions

- Application mutations use a composite workspace and application ID lookup.
- Search escapes PostgreSQL pattern characters so percent and underscore are literal.
- Date-only values are validated and serialized consistently.
- Settings changes are partial and preserve omitted fields.

## Verification

- 55 backend unit tests passed in the verified Phase 4G run.
- Backend CRUD operations passed PostgreSQL integration testing.
- API response envelopes were verified by live health and application/settings requests.

## Known Limitations

- Live browser create/update/delete UI execution was not completed in the documented verification; live API CRUD was completed with a temporary record.

## Dependencies

Depends on Phase 1 runtime setup and Phase 2 Prisma models and migrations.
