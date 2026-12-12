# Dashboard language

Open **Account settings → Language & theme**. Choose a light or dark dashboard preview, then select **Browser default**, **English** or **Türkçe** under **Dashboard language**. Changes take effect immediately. The dashboard uses the browser language on first visit. Turkish language tags such as `tr-TR` select Turkish. Other languages fall back to English.

The dashboard stores an explicit choice as `en` or `tr` under `puruz_language` in local storage. Choosing the browser language removes that key. Tabs on the same origin share the preference. It applies to all accounts in that browser profile and does not sync across devices. Embedded widgets have a separate [project language setting](widget-language.md). The dashboard preference does not affect outgoing email.

## Translating API errors

The dashboard uses the selected language to format dates, numbers and messages, including errors. API clients can continue to read the English `detail` and `fieldErrors` values.

The Spring exception handler adds a stable `code` to application errors. A validation failure also includes `fieldCodes`, keyed by the same request field names as `fieldErrors`. For example, an invalid registration request can return HTTP 400 with these fields.

```json
{
  "status": 400,
  "title": "Validation Error",
  "detail": "Request validation failed",
  "code": "VALIDATION_FAILED",
  "fieldErrors": { "email": "Email must be valid" },
  "fieldCodes": { "email": "Email" }
}
```

A blank value takes precedence over a length error. The client uses the field name and constraint to choose a translation. Responses outside the application exception handler or from older servers may omit the codes. The dashboard falls back to a localized message for the operation or HTTP status.

When adding a service error, give it a stable identifier in [ErrorCode.java](../apps/api/src/main/java/com/puruz/api/common/ErrorCode.java). Add dashboard translations to [en.ts](../apps/web/src/i18n/en.ts) and [tr.ts](../apps/web/src/i18n/tr.ts). Keep existing identifiers stable when editing the wording.
