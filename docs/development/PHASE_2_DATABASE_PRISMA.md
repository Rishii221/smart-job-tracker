# Phase 2: Database and Prisma

## Objective

Define the PostgreSQL data model and migration workflow for workspaces, applications, and settings.

## Features Implemented

- Prisma schema and client configuration.
- PostgreSQL development and test configurations.
- Workspace, application, and workspace settings models.
- Application status, job type, and theme enums.
- Composite application identity.
- Foreign keys and cascading deletion.
- Applied, status, and interview-date indexes.
- Initial migration.
- Test database target guard.

## Files

- `backend/prisma/schema.prisma`
- `backend/prisma/migrations/20270102085839_init/`
- `backend/prisma.config.js`
- `backend/prisma.test.config.js`
- `backend/src/config/prisma.js`
- `backend/scripts/database-target.js`
- `backend/scripts/run-integration.js`

## Technical Decisions

- A workspace owns applications and settings.
- Application IDs are composite with workspace IDs for workspace isolation.
- Legacy IDs remain text-compatible for migration.
- The test runner refuses databases other than `smart_job_tracker_test` in the public schema.

## Verification

- Prisma schema validation passed in the verified Phase 4G run.
- Migration deploy and migration status passed against the test database.
- Twelve PostgreSQL integration tests passed against `smart_job_tracker_test`.

## Known Limitations

- No authentication or cross-user workspace identity model is implemented.
- The runtime currently initializes one active workspace.

## Dependencies

Requires PostgreSQL connectivity and the Express foundation for server startup.
