# Dashboard language, dates and times

Open **Account settings → Language & theme**. Choose a light or dark dashboard preview, then select **Browser default**, **English** or **Türkçe** under **Dashboard language**. Changes take effect immediately. The dashboard uses the browser language on first visit. Turkish language tags such as `tr-TR` select Turkish. Other languages fall back to English.

The dashboard stores an explicit choice as `en` or `tr` under `puruz_language` in local storage. Choosing the browser language removes that key. Tabs on the same origin share the preference. It applies to all accounts in that browser profile and does not sync across devices. Embedded widgets have a separate [project language setting](widget-language.md). The dashboard preference does not affect outgoing email.

## Date and time

Open **Account settings → Date & time**. The preview uses December 1 at 9:39 PM in local time. Select a date format and a clock independently. Each defaults to the browser's full language tag. For example, English (US) and English (UK) use different date orders and clocks. Switching the dashboard language leaves these choices intact.

| Date format | Example | Inbox during the same year |
| --- | --- | --- |
| Day.Month.Year | 01.12.2026 | 01.12 |
| Month/Day/Year | 12/01/2026 | 12/01 |
| Day/Month/Year | 01/12/2026 | 01/12 |
| Year-Month-Day | 2026-12-01 | 2026-12-01 |

The clock can use 12-hour time with AM/PM or 24-hour time. For example, the same report can show 9:39 PM or 21:39. Diagnostic events include seconds. The inbox includes the year for reports from other years. Report details, project creation and membership dates always include the year. These choices change only how the dashboard displays timestamps. The device time zone and stored timestamps stay unchanged.

Explicit overrides use the local storage keys `puruz_date_format` and `puruz_time_format` and apply across tabs on the same origin. Select **Browser default** to clear an individual choice. **Reset** clears both while keeping the dashboard language and theme.

Run `pnpm --filter @puruz/web test` for the date and time formatting tests.

## Translating API errors

The dashboard uses the selected language to format numbers and messages, including errors. API clients can continue to read the English `detail` and `fieldErrors` values.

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

When adding a service error, give it a stable identifier in [ErrorCode.java](https://github.com/furkanalptokac/puruz/blob/main/apps/api/src/main/java/com/puruz/api/common/ErrorCode.java). Add dashboard translations to [en.ts](https://github.com/furkanalptokac/puruz/blob/main/apps/web/src/i18n/en.ts) and [tr.ts](https://github.com/furkanalptokac/puruz/blob/main/apps/web/src/i18n/tr.ts). Keep existing identifiers stable when editing the wording.
