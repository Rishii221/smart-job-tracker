# Settings API

## Read Settings

`GET /api/settings`

Example response:

```json
{
  "profile": {
    "name": "Jordan Lee",
    "email": ""
  },
  "theme": "light",
  "defaultStatus": "Applied"
}
```

## Update Settings

`PATCH /api/settings`

The request accepts a partial body.

```json
{
  "profile": {
    "name": "Alex Morgan"
  },
  "theme": "dark",
  "defaultStatus": "Interview"
}
```

Supported settings:

- `profile.name`: non-empty string, with implementation-specific maximum length enforced by the validator.
- `profile.email`: string or null.
- `theme`: `light` or `dark`.
- `defaultStatus`: Applied, Interview, Offer, or Rejected.

Nested profile updates preserve omitted fields. Unknown fields and invalid values return 400.
