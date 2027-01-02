# Data Flow

## Application Read Flow

```mermaid
sequenceDiagram
    participant UI
    participant Hook
    participant API
    participant Service
    participant DB

    UI->>Hook: Refresh workspace
    Hook->>API: GET /api/applications
    Hook->>API: GET /api/settings
    API->>Service: List and get operations
    Service->>DB: Prisma queries
    DB-->>Service: Rows
    Service-->>Hook: Serialized responses
    Hook-->>UI: Applications and settings state
```

## Application Mutation Flow

1. The UI calls a mutation exposed by `useWorkspaceData`.
2. The hook prevents concurrent mutations and marks stale state where an uncertain result may have occurred.
3. The API validates fields and executes a workspace-scoped Prisma operation.
4. The controller serializes dates and enum display values.
5. The hook updates only validated application state.

## Migration Flow

1. The legacy hook reads browser LocalStorage.
2. It reads the backend application and settings state.
3. It reconciles ready records, conflicts, invalid records, and settings differences.
4. After confirmation, it rechecks browser and backend snapshots.
5. It imports records and optionally applies settings.
6. It reads the backend again and writes a completion receipt when verification succeeds.
