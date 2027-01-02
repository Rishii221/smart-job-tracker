# API Reference

## Base URL

Development: `http://localhost:5001/api`

The frontend defaults to this value unless `VITE_API_BASE_URL` is set.

## Response Conventions

Successful application operations use a `success: true` envelope. Some settings responses return the settings object directly.

```json
{
  "success": true,
  "applications": []
}
```

Error responses use:

```json
{
  "success": false,
  "message": "Application not found"
}
```

## Endpoints

| Method | Path                        | Purpose                                     |
| ------ | --------------------------- | ------------------------------------------- |
| GET    | `/api/health`               | Health and environment status               |
| GET    | `/api/applications`         | List and filter applications                |
| GET    | `/api/applications/:id`     | Get one application                         |
| POST   | `/api/applications`         | Create an application                       |
| PATCH  | `/api/applications/:id`     | Partially update an application             |
| DELETE | `/api/applications/:id`     | Delete an application                       |
| POST   | `/api/applications/import`  | Idempotently import records                 |
| PUT    | `/api/applications/replace` | Atomically replace the workspace collection |
| GET    | `/api/settings`             | Read workspace settings                     |
| PATCH  | `/api/settings`             | Partially update settings                   |

## Validation and Errors

- Unknown fields are rejected.
- JSON parse failures return 400.
- Missing or unknown application records return 404.
- Import conflicts return 409 with conflict details.
- Unexpected database failures return generic 500 responses.

See [Applications API](APPLICATIONS_API.md) and [Settings API](SETTINGS_API.md).
