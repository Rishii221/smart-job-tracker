# Frontend Architecture

## Package

The frontend is an independent Vite package under [frontend](../../frontend).

## Core Areas

- `src/App.jsx`: application shell and hash navigation.
- `src/pages/`: Dashboard, Applications, Calendar, Analytics, and Settings views.
- `src/components/`: reusable layout, dashboard, calendar, migration, settings, and UI components.
- `src/hooks/useWorkspaceData.js`: backend-backed workspace state and mutations.
- `src/hooks/useLegacyMigration.js`: legacy LocalStorage migration lifecycle.
- `src/api/`: fetch client and application/settings API modules.
- `src/utils/`: filtering, analytics, dates, settings, and legacy-storage helpers.

## State Ownership

`useWorkspaceData` owns applications, settings, loading, mutation, and stale/error state. Mutations update state only after an API response shape is validated.

The hook serializes mutation operations with a lock and prevents a stale workspace from retrying mutations until refresh.

## API Communication

The shared client derives `VITE_API_BASE_URL` from the environment and otherwise uses `http://localhost:5001/api`. It serializes JSON bodies and converts transport failures or non-success responses into `ApiError`.

## Legacy Migration

`useLegacyMigration` reads browser LocalStorage, reconciles it with backend applications and settings, and presents a preview. Import confirmation rechecks the browser snapshot and backend state before writing. A receipt prevents repeated migration of a verified historical snapshot.

## Styling

CSS Modules scope component styles. Global theme variables support light and dark appearance.

## Testing

Frontend tests use Vitest, React Testing Library, and jsdom. API calls are mocked in unit and integration tests; the browser QA report separately establishes live navigation and read-only/live CRUD evidence.
