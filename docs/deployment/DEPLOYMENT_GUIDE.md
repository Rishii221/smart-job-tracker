# Deployment Guide

## Frontend

The frontend is a Vite application and can be deployed as a static site. Navigation uses URL fragments and does not require server-side routes for hash navigation.

For a Vercel-style setup:

- Set the project root to `frontend`.
- Install with `npm ci`.
- Run `npm run build`.
- Publish the `frontend/dist` output.
- Set `VITE_API_BASE_URL` to the deployed backend API base.

## Backend

Deploy the Express service with:

- `DATABASE_URL` configured for the target PostgreSQL database.
- `PORT` configured by the hosting platform or explicitly where required.
- `FRONTEND_URL` set to the deployed frontend origin.
- Prisma migrations applied before or during deployment through a controlled migration step.

## Database

- Never deploy against a database until backups and migration review are complete.
- Do not reuse the test database as a runtime database.
- Preserve existing data; migration deployment should be reviewed before execution.

## Verification

Before deployment, run frontend tests/build, backend tests, integration tests against the dedicated test database, and Prisma validation.

Deployment was not performed during Phase 4G verification.
