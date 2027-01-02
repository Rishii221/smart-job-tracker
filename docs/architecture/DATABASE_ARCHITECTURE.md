# Database Architecture

## PostgreSQL and Prisma

Prisma 7 uses the PostgreSQL datasource and `@prisma/adapter-pg`. The runtime client is created lazily from `DATABASE_URL`.

## Entities

```mermaid
erDiagram
    Workspace ||--o{ Application : contains
    Workspace ||--o| WorkspaceSettings : has

    Workspace {
        uuid id PK
        timestamptz createdAt
        timestamptz updatedAt
    }

    Application {
        text id
        uuid workspaceId PK,FK
        text company
        text title
        text location
        enum type
        text salary
        date applied
        date interviewDate
        enum status
        text description
        text url
        text notes
        text tone
        timestamptz createdAt
        timestamptz updatedAt
    }

    WorkspaceSettings {
        uuid workspaceId PK,FK
        text displayName
        text email
        enum theme
        enum defaultStatus
    }
```

## Relationships and Constraints

- `Application.workspaceId` references `Workspace.id` with cascading deletion.
- `WorkspaceSettings.workspaceId` references `Workspace.id` with cascading deletion.
- Application primary key is composite: `(workspaceId, id)`.
- Workspace settings primary key is `workspaceId`.
- Application indexes cover workspace plus applied date, status, and interview date.

## Enums

- Application statuses: Applied, Interview, Offer, Rejected.
- Job types: Full-time, Part-time, Contract, Internship.
- Themes: light, dark.
