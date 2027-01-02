# Database Schema

## Models

### Workspace

- `id`: UUID primary key.
- `createdAt`: timestamp with timezone.
- `updatedAt`: timestamp with timezone.
- Relations: applications and optional settings.

### Application

- `id`: text; legacy-compatible string or API-generated UUID.
- `workspaceId`: workspace UUID foreign key.
- Composite primary key: `workspaceId + id`.
- Cascading deletion with the workspace.

Fields include company, title, location, job type, salary, applied date, interview date, status, description, URL, notes, and tone.

Indexes:

- `(workspaceId, applied)`
- `(workspaceId, status)`
- `(workspaceId, interviewDate)`

### WorkspaceSettings

- `workspaceId`: UUID primary key and foreign key.
- `displayName`: defaults to `Jordan Lee`.
- `email`: nullable string.
- `theme`: light or dark; defaults to light.
- `defaultStatus`: application status; defaults to Applied.

## Enums

### Application Status

Database values map to display values:

- `APPLIED` → `Applied`
- `INTERVIEW` → `Interview`
- `OFFER` → `Offer`
- `REJECTED` → `Rejected`

### Job Type

- `FULL_TIME` → `Full-time`
- `PART_TIME` → `Part-time`
- `CONTRACT` → `Contract`
- `INTERNSHIP` → `Internship`

### Theme

- `LIGHT` → `light`
- `DARK` → `dark`
