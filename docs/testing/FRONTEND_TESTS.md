# Frontend Tests

Run from `frontend/`:

```bash
npm test
npm run build
npm run format:check
```

Test coverage includes:

- Dashboard and application workflows.
- Search and filtering.
- Analytics calculations.
- Calendar behavior.
- Settings UI.
- LocalStorage hooks.
- Legacy migration reconciliation.
- Mocked workspace API integration.
- Navigation and component behavior.

The verified Phase 4G run reported 18 test files and 101 passing tests.

Frontend tests use mocked API modules for workspace operations. They demonstrate frontend behavior but do not by themselves prove live PostgreSQL connectivity.
