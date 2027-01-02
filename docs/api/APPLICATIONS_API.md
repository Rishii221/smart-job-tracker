# Applications API

All application routes are workspace-scoped.

## List Applications

`GET /api/applications`

Optional query parameters:

| Parameter  | Values                                         |
| ---------- | ---------------------------------------------- |
| `search`   | Up to 200 characters; matches company or title |
| `status`   | Applied, Interview, Offer, Rejected            |
| `fromDate` | YYYY-MM-DD inclusive lower bound               |
| `toDate`   | YYYY-MM-DD inclusive upper bound               |
| `sortBy`   | company, applied, status                       |
| `order`    | asc, desc                                      |

Example:

```http
GET /api/applications?search=engineer&status=Interview&sortBy=applied&order=desc
```

Response:

```json
{
  "success": true,
  "applications": []
}
```

## Get Application

`GET /api/applications/:id`

```json
{
  "success": true,
  "application": {
    "id": "legacy-or-generated-id",
    "company": "Example Company",
    "title": "Software Engineer",
    "location": "Remote",
    "type": "Full-time",
    "salary": "",
    "applied": "2027-01-02",
    "interviewDate": "2027-01-10",
    "status": "Interview",
    "description": "",
    "url": "https://example.com/jobs/1",
    "notes": "",
    "tone": ""
  }
}
```

## Create Application

`POST /api/applications`

Required fields:

- `company`
- `title`
- `type`: Full-time, Part-time, Contract, or Internship
- `applied`: YYYY-MM-DD

Optional fields include `location`, `salary`, `description`, `url`, `notes`, `tone`, `status`, and `interviewDate`.

```json
{
  "company": "Example Company",
  "title": "Software Engineer",
  "type": "Full-time",
  "applied": "2027-01-02",
  "status": "Applied"
}
```

Response status: `201`.

```json
{
  "success": true,
  "application": {
    "id": "generated-uuid",
    "company": "Example Company",
    "title": "Software Engineer",
    "location": "",
    "type": "Full-time",
    "salary": "",
    "applied": "2027-01-02",
    "interviewDate": "",
    "status": "Applied",
    "description": "",
    "url": "",
    "notes": "",
    "tone": ""
  }
}
```

When status is omitted, the service uses the workspace default status if valid, otherwise Applied.

## Update Application

`PATCH /api/applications/:id`

Only supplied fields are updated. The body must not be empty.

```json
{
  "status": "Interview",
  "interviewDate": "2027-01-10"
}
```

## Delete Application

`DELETE /api/applications/:id`

```json
{
  "success": true,
  "message": "Application deleted"
}
```

A missing or foreign-workspace ID returns 404.

## Import Applications

`POST /api/applications/import`

```json
{
  "applications": [
    {
      "id": "legacy-id-1",
      "company": "Example Company",
      "title": "Engineer",
      "type": "Full-time",
      "applied": "2027-01-02",
      "status": "Applied"
    }
  ]
}
```

The import is atomic and idempotent for identical existing records. Identical normalized records return as unchanged. Conflicting IDs and values return 409. Duplicate IDs within a payload return 400 before database writes.

## Replace Applications

`PUT /api/applications/replace`

The request body allows an empty array.

```json
{
  "applications": []
}
```

Replacement is scoped to the active workspace and runs in a serializable transaction. It deletes the workspace collection and inserts the supplied records; a transaction failure rolls back deletions and insertions.
