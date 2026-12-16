# Widget settings

See [Install the Pürüz widget](widget-integrations.md) for the standalone script and framework examples.

Open **Project settings → Widget** or **Install widget → Customize widget**. Changes appear in a local preview. You can open and close the sample form without sending a report. On small screens, switch between **Preview** and **Edit** to try your changes.

Choose **Icon and text** or **Icon only**. Select the bottom corner, pick an accent color from the swatches or enter a hex code, and choose the form theme and language. **Restore defaults** resets the draft. **Discard** returns to the last saved settings. Choose **Save** to apply your changes.

The widget loads settings on initialization. Reload the host page to pick up saved changes. The project's widget settings are independent of the [dashboard language](dashboard-language.md) and theme.

Configure optional console and network error capture in **Project settings → Diagnostics**. See [Report diagnostics](report-diagnostics.md) for visitor controls, privacy limits and the ingestion contract.

## Site access

In **Project settings → General**, choose **All sites** or **Specific sites**. Enter each allowed origin in its own row, including the scheme and any non-default port, such as `https://app.example.com` or `http://localhost:5173`. You can paste a comma-separated list. Choose **Save settings** to apply the list. Switch to **All sites** to remove the restriction. The API still accepts a comma-separated `allowedOrigins` string.

## Widget settings fields

| Field | Values | Default |
| --- | --- | --- |
| `language` | `auto`, `en`, `tr` | `auto` |
| `theme` | `light`, `dark` | `light` |
| `accentColor` | Six hexadecimal digits starting with `#` | `#17191d` |
| `position` | `bottom-left`, `bottom-right` | `bottom-right` |
| `buttonLabel` | Single line, at most 80 characters, trimmed on save | Empty string |
| `iconOnly` | Hide the visible launcher text and keep the form title and accessible button name | `false` |
| `captureConsoleErrors` | Offer recent console errors for optional review and sharing | `false` |
| `captureNetworkErrors` | Offer recent failed request summaries for optional review and sharing | `false` |

Automatic mode uses Turkish for browser languages of `tr` or tags starting with `tr-` (case insensitive). Other visitors see English. The preview uses the browser running the dashboard. Setting a specific language applies it to all visitors. Report content and API severity values remain unchanged.

Choose **Icon only** to show a round icon without visible text. Clearing the label alone restores the translated default. The launcher’s accessible name and the form heading use the first nonblank label in this order.

1. The installation's HTML `data-button-label` or component `buttonLabel` override.
2. The saved project label.
3. The translated default for the visitor.

Leave both labels blank for automatic translation. The form, validation, errors and confirmation always follow the widget language. The launcher and submit button choose black or white text for contrast against the accent color.

## Deployment

Deploy the API first. Flyway V4 sets existing projects to automatic language detection. V5 adds appearance defaults and preserves the saved language. V6 keeps existing launchers labeled until icon-only mode is enabled. V7 disables both kinds of error capture by default and preserves older reports. Deploy the updated dashboard and widget bundle. Sites loading the updated script from the same URL can keep their snippets. Sites hosting an older copy or using a framework adapter must update their local files and rebuild. Allow the API origin in the site's connection policy.

The widget waits up to two seconds for settings. An unavailable endpoint falls back to English and the default appearance. Older language-only responses still work. The widget still attempts to submit reports through the usual ingest endpoint.

## Owner API

Send an authenticated `PUT /api/v1/projects/{projectId}/widget-settings` with the settings below. Omitting `iconOnly`, `captureConsoleErrors` or `captureNetworkErrors` preserves the respective saved value. Use an empty label to clear it.

```json
{
  "language": "auto",
  "theme": "dark",
  "accentColor": "#355d9e",
  "position": "bottom-left",
  "buttonLabel": "",
  "iconOnly": false,
  "captureConsoleErrors": false,
  "captureNetworkErrors": false
}
```

The endpoint returns the updated project (200), including `widgetSettings`. It preserves the project name, allowed origins and key. Invalid or incomplete settings return 400, missing authentication returns 401, and missing or unowned projects return 404.

Project responses also retain the top-level `widgetLanguage` for older clients. The existing authenticated `PATCH /api/v1/projects/{projectId}` still accepts this field with the project name and allowed origins. Omitting `widgetLanguage` or sending null keeps the saved language. As before, omitting `allowedOrigins` on that route clears the origin restriction.

## Public widget API

`GET /api/v1/widget-settings` requires the project's public key in the `X-Puruz-Key` header. No bearer token or cookies are required. A 200 response contains only the eight public settings shown above and uses `Cache-Control: no-store`. Keep sensitive data out of button labels.

A missing or invalid key returns 401. As with ingestion, an Origin header outside a configured project's allowed list returns 403. Requests without an Origin header are accepted with a valid key. The [Postman collection](https://github.com/furkanalptokac/puruz/blob/main/docs/postman/Puruz.postman_collection.json) includes both widget endpoints.

## Host styling

The script includes the widget CSS inside its Shadow DOM. For page-specific spacing, stacking and corner radius, set CSS custom properties on the host. No additional stylesheet or Tailwind installation is needed. The example shows the default values.

```css
#puruz-widget-host {
  --puruz-offset-x: 16px;
  --puruz-offset-y: 16px;
  --puruz-panel-radius: 14px;
  --puruz-z-index: 2147483647;
}
```

Use nonnegative lengths for offsets and radius, and an integer for the stacking order. Safe-area insets can increase the offsets on mobile devices.

## Verification

Run `pnpm --filter @puruz/widget test` for language selection, error translations, settings parsing and accent contrast. Run `pnpm test:api` for access control and project updates.
