# System Architecture

## Components

```mermaid
flowchart TB
    subgraph Frontend[React Frontend]
        App[App and Navigation]
        Hooks[Workspace and Legacy Hooks]
        Pages[Dashboard Applications Calendar Analytics Settings]
        API[API Client]
    end

    subgraph Backend[Express Backend]
        Server[Server and App]
        Routes[Routes]
        Controllers[Controllers]
        Services[Services]
        Validators[Validators]
    end

    subgraph Data[PostgreSQL]
        Prisma[Prisma Client]
        Workspace[(Workspace)]
        Applications[(Applications)]
        Settings[(Workspace Settings)]
    end

    App --> Hooks
    Hooks --> API
    Pages --> Hooks
    API --> Routes
    Routes --> Validators
    Routes --> Controllers
    Controllers --> Services
    Services --> Prisma
    Prisma --> Workspace
    Prisma --> Applications
    Prisma --> Settings
```

## Frontend Responsibilities

- Render application pages and hash navigation.
- Maintain workspace state through `useWorkspaceData`.
- Detect and reconcile legacy browser data.
- Call the backend API.
- Validate API response shapes.
- Render loading and error states.

## Backend Responsibilities

- Accept JSON HTTP requests.
- Configure CORS for the frontend origin.
- Validate request bodies and query parameters.
- Execute workspace-scoped services.
- Translate service operations to HTTP responses.
- Return structured errors and generic unexpected-error responses.

## Data Responsibilities

- PostgreSQL stores workspaces, applications, and settings.
- Prisma models enums, relationships, indexes, and cascading deletes.
- Workspace-scoped composite application IDs prevent collisions across workspaces.
