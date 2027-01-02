# Feature Catalog

## Dashboard

- Total application, interview, offer, and rejection counts.
- Status distribution.
- Recent application presentation.
- Dashboard search entry point.

## Applications

- Create, edit, read, and delete applications.
- Search company or title text.
- Filter by status and inclusive application date bounds.
- Sort by company, applied date, or status.
- Ascending or descending ordering.

## Calendar

- Monthly calendar navigation.
- Status filtering.
- Application-date and interview-date events.
- Selected-day event details.
- Upcoming interview information.

## Analytics

- Status distribution chart.
- Monthly application activity.
- Cumulative application trend.
- Conversion summary based on current status.
- Date and status filters.

## Settings

- Profile display name and email.
- Light or dark theme.
- Default application status.
- JSON export and import workflows.
- CSV export.
- Clear All confirmation workflow.

## Data Integration

- Frontend API client with structured `ApiError` responses.
- Backend application and settings APIs.
- Legacy LocalStorage discovery and reconciliation.
- Migration preview and completion receipt.
- Atomic application import and replacement APIs.

## Verification Status

- Frontend, backend, and dedicated PostgreSQL integration suites are automated and have been run.
- Live browser navigation, settings display, and API persistence were verified during Phase 4G.
- Live CRUD was verified with a temporary application that was deleted afterward.
- Backend-unavailable UI testing and live import/replace/Clear All execution were not performed against the development database.
