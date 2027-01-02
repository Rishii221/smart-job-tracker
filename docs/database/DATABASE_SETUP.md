# Database Setup

## Prerequisites

- PostgreSQL available locally.
- Node.js compatible with the installed package dependencies.
- Backend packages installed with `npm ci` or `npm install`.

## Development Database

Configure `DATABASE_URL` in `backend/.env`.

Use a development database for normal application execution. Do not point test scripts at it.

## Test Database

Configure `TEST_DATABASE_URL` only for `smart_job_tracker_test` in the public schema. The integration runner verifies this target before migration or tests run.

## Migration

Development migration commands and test migration commands are described in [Migrations](MIGRATIONS.md).

## Secrets

Database credentials belong in ignored `.env` files. Never document live passwords or connection strings in source or documentation.
