# Report diagnostics

## Project settings

Open **Project settings → Diagnostics**. The sample report uses illustrative data and never monitors the dashboard. Enable **Console errors** or **Failed requests** independently. Both are off for new and existing projects. Save, then reload the page running the widget.

Deploy the API with Flyway V7 first, then update the dashboard, widget script and any [framework integrations](widget-integrations.md). Existing script embeds can keep their URLs if those URLs serve the new bundle. Older widgets continue to work without the new controls. Older APIs cannot enforce the new sharing preference and may save the browser user agent from the request.

## What a visitor shares

An optional [screenshot](screenshots.md) or [screen recording](screen-recordings.md) is attached separately. Turning off technical details leaves an explicitly attached image in the report. Select **Remove image** to exclude it.

The form starts with **Share technical details** selected. **Review** shows the sanitized page address, browser identifier and available device information. Clear the checkbox to omit all of these, including optional logs. This does not affect the title, description, severity or optional contact email.

When a project enables logging, the widget keeps a rolling history in the current page's memory. It takes a snapshot when the form opens and shows only categories with available events. Both log checkboxes start unchecked. Visitors can attach either category, both or neither. Closing and reopening the form refreshes the snapshot and clears the log choices. Events after opening are never silently appended. Successful submission and widget teardown clear the history.

| Category | Limits | Contents |
| --- | --- | --- |
| Environment | One snapshot | Browser and version, operating system, screen and viewport sizes in CSS pixels, browser language |
| Console errors | Last 10 within five minutes | First message line from console.error, uncaught errors and unhandled promise rejections, with kind and time |
| Failed requests | Last 10 within five minutes | Failed fetch and XMLHttpRequest calls with method, sanitized path, HTTP error status or failure type, duration and time |

Capture starts after settings load. Browser restrictions and other instrumentation can limit what is available. Disabled capture leaves the corresponding host functions untouched. Destroying the widget removes listeners and restores functions it still owns. No history is written to browser storage.

The widget skips its settings and submission traffic. Network summaries exclude the origin, query, fragment, headers, cookies and request and response bodies. Page URLs retain the HTTP or HTTPS origin. Credentials and query strings are removed. Sensitive path segments are replaced with underscores. The widget ignores extra console arguments, object fields and stack traces. Filters mask common credential patterns, email addresses, links and long identifiers before buffering. The API repeats the filtering before storage.

These filters cannot identify every private value in arbitrary text or paths. Review each entry and leave a category unchecked when in doubt. Avoid logging personal information in the host application. The browser still sends standard HTTP metadata to the API. Opting out prevents the application from saving it in the report.

## API

The two optional booleans `captureConsoleErrors` and `captureNetworkErrors` are part of the [widget settings API](widget-language.md#owner-api). Missing values preserve the saved flags on an owner update. The widget only enables a category when the public settings response contains a literal true value. The API discards entries for categories currently disabled on the project, including submissions from stale pages.

### Submit

Send `POST /api/v1/ingest` with JSON and the public `X-Puruz-Key` header. This example assumes the visitor selected both categories.

```json
{
  "title": "Checkout is stuck",
  "description": "Clicking Pay leaves the spinner running.",
  "severity": "HIGH",
  "includeDiagnostics": true,
  "pageUrl": "https://example.org/checkout",
  "userAgent": "Mozilla/5.0 (Macintosh) Chrome/136.0.0.0 Safari/537.36",
  "diagnostics": {
    "device": {
      "browser": "Chrome",
      "browserVersion": "136.0.0.0",
      "os": "macOS",
      "screenWidth": 1920,
      "screenHeight": 1080,
      "viewportWidth": 1280,
      "viewportHeight": 800,
      "language": "en-US"
    },
    "consoleErrors": [
      { "kind": "EXCEPTION", "message": "Cart is undefined", "timestamp": 1767355200000 }
    ],
    "networkErrors": [
      { "method": "POST", "path": "/api/checkout", "status": 503, "durationMs": 308, "timestamp": 1767355199900 }
    ]
  }
}
```

All diagnostic fields are optional. Set `includeDiagnostics` to false to suppress the page URL, user agent and diagnostic object even if supplied. With true, only explicitly supplied metadata is used. Omitting the flag preserves the legacy User-Agent header fallback. The page URL limit is 2,048 characters and the user agent limit is 512.

- Device dimensions are integers from 1 through 100,000. Browser names are Chrome, Firefox, Safari, Edge, Opera or Samsung Internet. Versions have one to five numeric parts. Supported operating systems are Windows, macOS, Linux, Android, iOS and ChromeOS. The language tag is at most 35 characters.
- A console entry requires a kind of `CONSOLE`, `EXCEPTION` or `REJECTION` and a nonblank message of up to 240 characters.
- A network entry requires a method of GET, HEAD, POST, PUT, DELETE, PATCH, OPTIONS or OTHER, a path starting with a slash of up to 256 characters and a duration of 0 to 86,400,000 milliseconds. Supply exactly one of `status` (400–599) or `failure` (NETWORK, TIMEOUT or ABORT).
- Every entry requires a positive Unix timestamp in milliseconds through year 9999. Each array accepts up to 10 entries.

The public response (201) contains only the report ID, status and creation time. Invalid fields return 400, an invalid key returns 401, a disallowed origin returns 403, report JSON larger than 96 KiB return 413 and rate-limited submissions return 429.

### Read and delete

Project report routes require the owner's bearer token. The list at `GET /api/v1/projects/{projectId}/reports` includes `hasDiagnostics` without event arrays. The dashboard requests the details for the selected report when needed. Existing records without a snapshot still display browser information inferred from the saved user agent when recognizable.

Both `GET /api/v1/projects/{projectId}/reports/{reportId}` and `PATCH /api/v1/projects/{projectId}/reports/{reportId}/status` include the optional `diagnostics` object when available. Disabling a category affects future submissions. Existing snapshots stay with their report until deletion via `DELETE /api/v1/projects/{projectId}/reports/{reportId}` or project deletion. V7 stores each snapshot in a nullable JSONB column limited to 24 KiB.

## Verification

Run `pnpm --filter @puruz/widget test` and `pnpm test:api`. For an end-to-end check, enable both categories in a test project and reload the host page. Trigger a console error and a failed request with sample data. Review the form, choose one category and verify that only that category appears in the report. Repeat with all technical details unchecked. Older reports should still open normally.
