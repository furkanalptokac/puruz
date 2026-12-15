# Report triage

All routes require a bearer token and project ownership. Requests for another owner's project return 404.

## Search

`GET /api/v1/projects/{projectId}/reports` accepts an optional `q` (up to 200 characters). All words must occur across the title and description, in any order. PostgreSQL uses its simple full-text dictionary. Blank input clears the search. Results exclude matches found only in private metadata.

Use `status` to filter by a single status. Set `severity` to `LOW`, `MEDIUM`, `HIGH` or `CRITICAL` to narrow the inbox. Repeat `severity` to match any selected level. For example, `?q=checkout&status=OPEN&severity=HIGH&severity=CRITICAL` finds open checkout reports of either severity. Results are ordered by submission time and ID, newest first. `page` starts at zero and `size` defaults to 20 (1–100). The response includes `items`, `page`, `size`, `totalElements` and `totalPages`.

## PostgreSQL integration tests

For an isolated database, set `PURUZ_TEST_POSTGRES_URL` to a disposable PostgreSQL JDBC URL and set `SPRING_DATASOURCE_USERNAME` and `SPRING_DATASOURCE_PASSWORD` for that database before running `pnpm test:api`. Flyway applies migrations at startup. Leave the test URL unset for the regular suite.

## Internal comments

- `POST /api/v1/projects/{projectId}/reports/{reportId}/comments` accepts `{"body":"Reproduced on mobile."}`, a nonblank plain-text comment up to 2,000 characters. Returns 201 and the saved entry. Invalid input returns 400.
- `GET /api/v1/projects/{projectId}/reports/{reportId}/activity` returns a page of entries with `id`, `author` (display name), `createdAt` and `kind`, newest first. A `COMMENT` includes `body`. A `STATUS_CHANGED` entry includes `fromStatus` and `toStatus`. Unused fields are null. Pagination follows the inbox limits.

Both endpoints require dashboard authentication (401 without it). A missing or mismatched report returns 404. The widget cannot read or post comments. Deleting a report removes its entries.

## History

`PATCH /api/v1/projects/{projectId}/reports/{reportId}/status` records the actor and transition in the same transaction as the report update. Setting the current status again produces no entry. The dashboard uses `createdAt` for the submission event. Status changes before migration V14 are unavailable.

## Dashboard shortcuts

Press `?` to see shortcuts, `/` to search, `J` or `K` to move between reports on the current page, and `C` to focus the internal note. Send a note with Command+Enter or Ctrl+Enter. Escape leaves the search or note field and can return to the list on small screens. Single-key shortcuts pause while editing or using dialogs and media controls.
