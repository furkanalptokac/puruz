# Contributing to Pürüz

Start with [your first report](docs/quickstart.md) to see the workflow from both sides. The [contributor guide](docs/contributing.md) lists the build, test and documentation commands.

## Before coding

Search existing issues for similar reports. For a larger change, describe the user problem and proposed behavior in a feature request first. For a security concern, follow the [private reporting instructions](SECURITY.md).

## Send a change

1. Fork the repository and create a branch from `main`. Follow [local development](docs/development.md) with disposable data.
2. Keep the change focused. Add a regression test for a fix. Exercise both English and Turkish for UI changes, including narrow screens and keyboard navigation.
3. For API changes, test project isolation and update the API reference and Postman collection. Add a new Flyway migration for schema changes. Leave applied migrations intact.
4. Update the README and guides when behavior changes. Document new settings in `.env.example` using placeholders.
5. Run the relevant checks, then open a pull request describing the change and what you tested. Use English for code, commit messages and public documentation.

Only share synthetic data. Check staged files and screenshots for real accounts, tokens, personal details and report content.
