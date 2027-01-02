# Testing Strategy

## Test Levels

- Frontend unit/component tests verify UI and utilities.
- Frontend integration tests use mocked workspace API modules.
- Backend unit tests cover routes, services, validation, and failure behavior.
- PostgreSQL integration tests exercise HTTP operations and Prisma against `smart_job_tracker_test` only.
- Live browser and API verification is performed separately from the automated suite.

## Commands

Frontend:

```bash
cd frontend
npm test
npm run build
npm run format:check
```

Backend:

```bash
cd backend
npm test
npm run test:integration
npx prisma validate --config prisma.config.js
```

JavaScript syntax and Git whitespace checks:

```bash
node --check <file.js>
git diff --check
```

## Verified Results

A prior Phase 4G verification run reported:

- 18 frontend test files with 101 tests passing.
- 55 backend unit tests passing.
- 12 PostgreSQL integration tests passing.
- Frontend production build passing.
- Prisma schema validation passing.
- Prettier formatting and JavaScript syntax checks passing.
- `git diff --check` passing.

These counts describe automated verification and are not assumptions about future runs.

## Verification Boundaries

The frontend automated suite mocks API behavior. Live browser verification established navigation and API-backed read behavior in a previous Phase 4F run. Backend-unavailable UI behavior and live import/replacement/Clear All execution were not performed against the development database.
