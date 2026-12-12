# Screenshots and image storage

A report can include one screenshot or one [short screen recording](screen-recordings.md).

## Reporting a bug

Choose **Screenshot** and approve a source in the browser. The widget asks the browser to [include the current tab](https://developer.chrome.com/docs/web-platform/screen-sharing-controls) and show it first. Select **This Tab** or the tab with the page you are reporting. The available choices depend on the browser.

Screen capture needs a secure context and [browser support and permission](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getDisplayMedia). Choose **Attach image** to select a PNG, JPEG or WebP file up to 10 MiB, even when capture is unsupported or canceled.

The widget hides while the browser shares a frame. It stops the media tracks as soon as it has the frame and does not request audio. It prepares a local PNG or JPEG with a maximum side length of 2560 pixels. Preview the image and check for private information. Select **Replace**, capture again or use **Remove image** to change the attachment. Canceling a replacement keeps the previous image.

One image is sent only when you submit the report. [Technical details](report-diagnostics.md) have their own sharing controls. Screenshots can contain sensitive data even if you turn off every diagnostic category. A failed submission keeps the attachment available for retry. Remove it to submit without an image. Successful submission and widget teardown release the preview.

## Reviewing a report

Open the report as its project owner. Select the thumbnail to view the screenshot, switch between **Actual size** and **Fit to window**, or press Escape to return. The dashboard uses the authenticated API to fetch the selected image. Switching reports cancels any pending fetch and releases the previous object URL.

## API

The original JSON contract for `POST /api/v1/ingest` remains available. To include one screenshot, send `multipart/form-data` with the same `X-Puruz-Key` header and allowed site origin. Let the HTTP client add the multipart boundary.

| Part | Content type | Limits |
| --- | --- | --- |
| `report` | `application/json` | The [existing report body](report-diagnostics.md), up to 96 KiB |
| `screenshot` | `image/png` or `image/jpeg` | A single file, up to 3 MiB and 2560 pixels per side |

```sh
curl https://api.example.org/api/v1/ingest \
  -H 'X-Puruz-Key: YOUR_PUBLIC_KEY' \
  -H 'Origin: https://app.example.org' \
  -F 'report={"title":"Checkout failed","description":"Payment did not complete."};type=application/json' \
  -F 'screenshot=@screen.png;type=image/png'
```

The API checks the decoded image format and dimensions and re-encodes pixels without the original metadata or filename. The stored image must fit within 3 MiB. The API writes and verifies the image before committing the report and its file reference together. A storage failure returns `503` and rolls back the report. The public `201` response contains only the report ID, status and creation timestamp.

Invalid or duplicate images return `400`. Oversized data returns `413`. An invalid project key, disallowed origin or exhausted rate limit returns `401`, `403` or `429` respectively. The whole multipart request is limited to 10400 KiB, including boundaries and part headers. Configure any reverse proxy to accept this size.

Owner report list, detail and status responses include `hasScreenshot`. To read the image, call `GET /api/v1/projects/{projectId}/reports/{reportId}/screenshot` with the owner's bearer token. A successful response contains raw PNG or JPEG bytes, `Cache-Control: no-store` and `X-Content-Type-Options: nosniff`. Missing authentication returns `401`. Missing or unowned projects, mismatched reports and absent attachments return `404`. The public project key cannot read images.

## Deployment and backups

Deploy the API first so Flyway can apply V8 through V10. Rebuild the [widget and any framework integrations](widget-integrations.md) and update the dashboard. Sites using a content security policy should permit `blob:` in `img-src` for local previews.

The API stores screenshots and profile photos in a private directory by default. A private S3-compatible bucket is optional. Back up PostgreSQL and the files together. See [Private file storage](storage.md) for the migration, volume configuration, integrity checks, access rules and deletion policy.
