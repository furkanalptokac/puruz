# Security policy

## Report a vulnerability privately

Use [Report a vulnerability](https://github.com/furkanalptokac/puruz/security/advisories/new) in the repository's **Security** tab. If the form is unavailable, open an issue asking the maintainer to enable private reporting. Keep the details private until a fix is available.

Include the affected commit or package version, the component, the impact and the smallest steps to reproduce with a disposable account and synthetic reports. Remove credentials, personal data, request headers and private attachments. Never post a working exploit or production data in an issue or pull request.

Pürüz is a community project. Fixes target the current main branch. Include the version you run so the maintainer can identify affected builds.

## Operate an installation

- Use HTTPS, restrict registration at your proxy after onboarding, and keep the database and storage private.
- Generate unique database and signing secrets. Keep environment files and backups out of the web root and Git.
- Restrict widget origins. A project key belongs in browser code and cannot authorize dashboard access.
- If a credential leaks, revoke or rotate it immediately. Removing the file from a later commit leaves earlier copies in history.

See [configuration](docs/configuration.md) and [storage](docs/storage.md) for deployment settings.
