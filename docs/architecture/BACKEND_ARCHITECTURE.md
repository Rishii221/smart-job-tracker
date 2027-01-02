# Backend Architecture

## Request Lifecycle

```mermaid
sequenceDiagram
    participant Client
    participant Express
    participant Router
    participant Validator
    participant Controller
    participant Service
    participant Prisma
    participant PostgreSQL

    Client->>Express: HTTP JSON request
    Express->>Router: CORS, JSON parsing, route matching
    Router->>Validator: Validate body or query
    Validator->>Controller: Validated data
    Controller->>Service: Execute operation
    Service->>Prisma: Prisma query or transaction
    Prisma->>PostgreSQL: SQL
    PostgreSQL-->>Prisma: Result
    Prisma-->>Service: Model data
    Service-->>Controller: Domain result
    Controller-->>Client: JSON response
```

## Source Responsibilities

- `src/app.js`: Express configuration, CORS, route registration, and error middleware.
- `src/server.js`: workspace initialization and HTTP listener startup.
- `src/config/environment.js`: environment parsing.
- `src/config/prisma.js`: Prisma client lifecycle.
- `src/routes/`: route definitions and query guards.
- `src/controllers/`: HTTP status and response serialization.
- `src/services/`: workspace-scoped database behavior.
- `src/validators/`: payload and query validation.
- `src/middleware/errors.js`: structured API errors.
- `src/utils/`: enums, logging, and graceful shutdown.

## Workspace Initialization

Startup reads all workspaces with at most two records under an application advisory lock. It rejects more than one workspace. If no workspace exists, it creates one and its settings row. If a workspace exists without settings, it creates default settings.

## Error Handling

Known `ApiError` instances preserve their status and message. JSON parsing and payload-size errors become 400 responses. Unexpected errors become generic 500 responses and are logged without raw credentials or database connection strings.
