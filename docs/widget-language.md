# Widget language

Open **Project settings → Widget → Report form language** and save your choice. This setting is shared by installations of the same project. It is independent of the [dashboard language](dashboard-language.md).

| Setting | API value | Widget behavior |
| --- | --- | --- |
| Automatic (default) | `auto` | Use Turkish for a browser language of `tr` or a tag starting with `tr-` (case insensitive). Otherwise use English. |
| English | `en` | Always display English. |
| Türkçe | `tr` | Always display Turkish. |

The widget reads the setting when initialized. Reload the host page to pick up a change. Leave **Button label** blank in the install dialog for a translated launcher and heading. A nonblank HTML `data-button-label` or React `buttonLabel` overrides both in every language. The rest of the form, validation, errors and confirmation still follow the project language. Report content and API severity values remain unchanged.

## Deployment

Deploy the API first. Flyway V4 adds `projects.widget_language` and sets existing projects to `auto`. Deploy the updated dashboard and widget bundle. Sites using the same script URL can keep their snippet. Sites hosting an older script or bundling the React adapter must update that code before they can read settings. Allow the API origin in the site's connection policy.

The widget waits up to two seconds for settings. A missing, invalid or unavailable response falls back to English. The widget still attempts to submit reports through the usual ingest endpoint.

## Owner API

All project responses include `widgetLanguage`. New projects use `auto`. To change the language, send an authenticated `PATCH /api/v1/projects/{projectId}` with the current name and allowed origins.

```json
{
  "name": "Storefront",
  "allowedOrigins": "https://shop.example.com",
  "widgetLanguage": "tr"
}
```

The response is the updated project (200). Omitting `widgetLanguage` or sending null keeps the saved language. As before, omitting `allowedOrigins` clears the origin restriction. Invalid languages return 400, missing authentication returns 401, and missing or unowned projects return 404.

## Public widget API

`GET /api/v1/widget-settings` requires the project's public key in the `X-Puruz-Key` header. No bearer token or cookies are required. The 200 response contains only the setting and uses `Cache-Control: no-store`.

```json
{ "language": "tr" }
```

A missing or invalid key returns 401. As with ingestion, an Origin header outside a configured project's allowed list returns 403. Requests without an Origin header are accepted with a valid key. This endpoint must only expose public presentation settings. The [Postman collection](postman/Puruz.postman_collection.json) includes both requests.

## Verification

Run `pnpm --filter @puruz/widget test` to check language resolution, translated validation errors and HTTP failures. Run `pnpm test:api` for access control and project update coverage.
