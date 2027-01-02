# Integration Tests

## PostgreSQL Integration

The integration runner is guarded by `database-target.js`. It requires `TEST_DATABASE_URL` to target `smart_job_tracker_test` in the public schema.

Run:

```bash
cd backend
npm run test:integration
```

The script deploys and verifies migrations, then runs `integration/postgres.integration.js`.

## Coverage

The PostgreSQL integration suite reported coverage for:

- Repeatable workspace initialization.
- HTTP application CRUD.
- Application validation and query behavior.
- Search, filtering, and sorting.
- Settings updates.
- Date-only values and leap-day behavior.
- Legacy ID imports and conflicts.
- Workspace-scoped import and replacement.
- Atomic replacement and workspace isolation.

The verified run reported 12 passing integration tests.

No destructive integration test is allowed to point at the development database.
