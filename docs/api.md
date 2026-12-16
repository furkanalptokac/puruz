# API reference

Use the API origin followed by `/api/v1` and a path below. Requests and responses use JSON unless noted. An authenticated call sends `Authorization: Bearer YOUR_ACCESS_TOKEN`. Import the [Postman collection](https://github.com/furkanalptokac/puruz/blob/main/docs/postman/Puruz.postman_collection.json) to try the routes locally.

## Submit a report

Use a project's public key in the browser. It can retrieve public widget settings and submit reports. Keep account tokens on the dashboard side.

```bash
curl -i http://localhost:8080/api/v1/ingest \
  -H 'Content-Type: application/json' \
  -H 'X-Puruz-Key: YOUR_PUBLIC_KEY' \
  -H 'Origin: http://localhost:5174' \
  --data '{"title":"Checkout freezes","description":"The spinner never stops.","severity":"HIGH","includeDiagnostics":false}'
```

A successful submission returns 201 with `id`, `status` and `createdAt`. Use that ID in the report routes below.

| Method | Path | Access and result |
| --- | --- | --- |
| GET | `/health` | Public service identity. Use `/actuator/health` at the server root to check the database. |
| GET | `/widget-settings` | Public project key. Returns [widget settings](widget-language.md#public-widget-api). |
| POST | `/ingest` | Public project key. Send [JSON](report-diagnostics.md) or a multipart report with one [screenshot](screenshots.md) or [recording](screen-recordings.md). |

## Accounts

| Method | Path | Access and result |
| --- | --- | --- |
| POST | `/auth/register` | Public. Send `email`, `password` and `displayName` to create an account and receive a token (201). |
| POST | `/auth/login` | Public. Send `email` and `password` for a token and user profile. |
| GET | `/auth/me` | Bearer. Read your profile. |
| PATCH | `/users/me` | Bearer. Update `displayName` and `avatarUrl`. Use `keepAvatar: true` for name-only updates. |
| PUT | `/users/me/password` | Bearer. Send `currentPassword` and `newPassword` (204). |
| POST | `/users/me/email-changes` | Bearer. [Request a verification link](email-verification.md) (204). |
| POST | `/email-changes/confirm` | Send the emailed `token` to confirm the address (204). |

## Projects

All project and report routes require the project owner's bearer token. Replace `{projectId}` and `{reportId}` with UUIDs.

| Method | Path | Result |
| --- | --- | --- |
| POST | `/projects` | Create a project with `name` and optional `allowedOrigins`. Returns the public key (201). |
| GET | `/projects` | List your projects. |
| GET | `/projects/{projectId}` | Read one project. |
| PATCH | `/projects/{projectId}` | Update name and site access. Omitting `allowedOrigins` clears the restriction. |
| PUT | `/projects/{projectId}/widget-settings` | Save [appearance and diagnostics](widget-language.md#owner-api). |
| POST | `/projects/{projectId}/rotate-key` | Replace the public key. Update every installed widget. |
| DELETE | `/projects/{projectId}` | Remove the project and its reports (204). |

## Reports

Append the paths below to `/projects/{projectId}/reports`. For example, `GET /api/v1/projects/{projectId}/reports?status=OPEN&severity=HIGH` returns a page of matching reports.

| Method | Suffix | Result |
| --- | --- | --- |
| GET | No suffix | [Search, filter and paginate](triage.md#search) reports. |
| GET | `/{reportId}` | Read the report and available diagnostics. |
| GET | `/{reportId}/screenshot` | Download image bytes. |
| GET | `/{reportId}/recording` | Download silent WebM video. |
| GET | `/{reportId}/activity` | Read status changes and comments, newest first. |
| POST | `/{reportId}/comments` | Add an [internal comment](triage.md#internal-comments) (201). |
| PATCH | `/{reportId}/status` | Send `{"status":"IN_PROGRESS"}`. Values are `OPEN`, `IN_PROGRESS`, `RESOLVED` and `CLOSED`. |
| DELETE | `/{reportId}` | Delete a report, its activity and attachment references (204). |

## Errors

Check the HTTP status first. Application errors can include a stable `code` and validation details in `fieldCodes`. Invalid input returns 400, missing credentials 401, a disallowed widget origin 403 and missing or unowned resources 404. For 413, check the upload limits. For 429, wait for the `Retry-After` interval before retrying.
