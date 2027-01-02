# Phases 4A-4B: Migration Planning and APIs

## Objective

Define backend collection migration operations and implement import and replacement APIs.

## Features Implemented

- Batch import with duplicate and conflict validation.
- Idempotent import of identical existing records.
- Conflict report for matching IDs with differing values.
- Atomic workspace replacement.
- Empty replacement support.
- Serializable replacement transaction.
- Legacy ID preservation.
- Default status resolution for imported records.

## Files

- `backend/src/routes/application-import.js`
- `backend/src/routes/application-replacement.js`
- `backend/src/controllers/application-import.controller.js`
- `backend/src/controllers/application-replacement.controller.js`
- `backend/src/services/application-import.service.js`
- `backend/src/services/application-replacement.service.js`
- `backend/src/validators/application-import.js`
- `backend/tests/application-import.test.js`
- `backend/tests/application-replacement.test.js`

## Technical Decisions

- Import and replacement validate the complete batch before writes.
- Import conflicts do not overwrite existing records.
- Replacement deletes and inserts within one transaction.
- Replacement is workspace-scoped and cannot affect other workspaces.

## Verification

- Backend unit tests covered import, conflict rollback, replacement, and database failures.
- PostgreSQL integration tests covered import, replacement, workspace isolation, and atomic rollback behavior.
- Live import and replacement execution against development data was not performed.

## Dependencies

Depends on application CRUD, workspace initialization, Prisma, and settings default behavior.
