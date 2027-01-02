# Backend Tests

Run from `backend/`:

```bash
npm test
```

The suite uses Node's built-in test runner and covers:

- Health and root routes.
- 404 and unexpected error handling.
- Application CRUD and workspace isolation.
- Search, filtering, sorting, and validation.
- Import and conflict behavior.
- Atomic replacement and rollback behavior.
- Settings reads and updates.
- Workspace initialization.
- Graceful shutdown behavior.

Backend unit tests reported 55 passing tests in the verified Phase 4G run.
