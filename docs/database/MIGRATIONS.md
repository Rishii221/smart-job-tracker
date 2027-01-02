# Prisma Migrations

## Configuration

- Development Prisma configuration: `backend/prisma.config.js`
- Test Prisma configuration: `backend/prisma.test.config.js`
- Schema: `backend/prisma/schema.prisma`

## Initial Migration

The migration under `backend/prisma/migrations/20270102085839_init/` creates the workspace, application, settings, enums, primary keys, foreign keys, and indexes.

## Development Commands

From `backend/`:

```bash
npx prisma validate --config prisma.config.js
npx prisma migrate dev --config prisma.config.js
npx prisma migrate status --config prisma.config.js
```

## Test Commands

The guarded integration script performs migration deploy, migration status, and integration tests against the dedicated test database:

```bash
npm run test:integration
```

The runner rejects any test URL that is not `smart_job_tracker_test` in the public schema.

## Schema Safety

Do not modify the migration or schema for documentation or Git organization. Future schema changes require a reviewed migration and explicit database execution approval.
