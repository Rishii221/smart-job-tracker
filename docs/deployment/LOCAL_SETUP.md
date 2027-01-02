# Local Setup

## Prerequisites

- Node.js compatible with the package manifests and local test dependencies.
- PostgreSQL.
- npm.

## Install

```bash
cd frontend
npm ci

cd ../backend
npm ci
```

## Environment

Configure `backend/.env` and optionally `frontend/.env` or Vite environment variables. See [Environment Variables](ENVIRONMENT_VARIABLES.md).

## Start Backend

```bash
cd backend
npm run dev
```

The backend default port is 5001 when configured with `PORT=5001`; the environment example uses 5000 and must match the frontend API base URL if changed.

## Start Frontend

```bash
cd frontend
npm run dev
```

The frontend uses `http://localhost:5173` by default and calls `http://localhost:5001/api` unless `VITE_API_BASE_URL` is set.

## Verify

```text
GET http://localhost:5001/api/health
GET http://localhost:5001/api/applications
GET http://localhost:5001/api/settings
```
