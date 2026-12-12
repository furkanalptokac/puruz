# Email address changes

Configure outgoing mail in the API's environment (or the root development `.env`).
These settings belong to the installation administrator and are shared across accounts.

| Setting | Purpose |
| --- | --- |
| SMTP_HOST, SMTP_PORT | SMTP server name and port (default 465). |
| SMTP_USERNAME, SMTP_PASSWORD | Credentials for the sending mailbox. |
| SMTP_FROM | Sender address authorized by the provider for those credentials. |
| SMTP_IMPLICIT_TLS | Use implicit TLS when true. For port 587, set false to require STARTTLS. |
| PUBLIC_WEB_URL | Public dashboard URL used in confirmation links. Use HTTPS in production. |

Restart the API after changing the environment. Missing mail credentials disable verification delivery without preventing normal sign-in.

Open **Account settings → Email**, enter your new address and current password, then choose **Send verification link**. You can also open this form by selecting your sign-in email in **Profile**. The old address remains active until the recipient opens the link and presses Confirm. Links expire after 30 minutes. A replacement link invalidates the previous one. Password changes cancel pending email changes.

- `POST /api/v1/users/me/email-changes` requires a bearer token and a JSON body with `email` and `currentPassword`. Returns 204 after SMTP accepts the message, 429 for requests within a minute of the previous send, or 503 if delivery is unavailable.
- `POST /api/v1/email-changes/confirm` accepts a JSON body with the emailed `token`. Returns 204 on success, 400 for invalid or expired tokens, or 409 if the address is no longer available.
