# Environment Variables

## Backend

| Variable            | Purpose                                           |
| ------------------- | ------------------------------------------------- |
| `PORT`              | Backend listening port.                           |
| `NODE_ENV`          | Environment label such as development or test.    |
| `FRONTEND_URL`      | Comma-capable frontend CORS origin allowlist.     |
| `DATABASE_URL`      | PostgreSQL development or runtime connection URL. |
| `TEST_DATABASE_URL` | Dedicated test database connection URL.           |

## Frontend

| Variable            | Purpose                              |
| ------------------- | ------------------------------------ |
| `VITE_API_BASE_URL` | Full API base URL, including `/api`. |

## Security

- `.env` files are ignored by Git.
- Environment examples contain placeholders or local URLs only.
- Never commit live passwords or database connection strings.
- The test integration script requires `smart_job_tracker_test` and public schema configuration.
