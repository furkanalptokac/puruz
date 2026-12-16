# Your first report

Run Pürüz locally, report an issue from the sample website, and follow it through the dashboard. You can complete this guide without setting up email or cloud storage.

For a container-only deployment, follow [Self-host Pürüz](self-hosting.md). The steps below use a development checkout with a sample website.

## Start the project

Use Java 21, Maven 3.9+, Node.js 24, pnpm 10.29.2 and either Docker or Podman with Compose. Start your engine, then run these commands in a new checkout.

```bash
git clone https://github.com/furkanalptokac/puruz.git
cd puruz
cp .env.example .env
# For Podman, set CONTAINER_ENGINE=podman in .env.
pnpm install --frozen-lockfile
pnpm dev
```

Keep an existing `.env` when updating a checkout. The [development runner](development.md) starts PostgreSQL, the API, the dashboard and the widget demo. Check [API health](http://localhost:8080/actuator/health) if the dashboard cannot connect.

## Connect the demo

1. Open the [dashboard](http://localhost:5173/), register an account and create a project named **Checkout**.
2. Allow the demo origin `http://localhost:5174` in **Project settings → General**. Enter the origin without a path.
3. Select **Install widget**. Copy the project's public key from the generated snippet.
4. Replace `YOUR_PUBLIC_KEY` in this URL and open it in a new tab.

```text
http://localhost:5174/demo/index.html?key=YOUR_PUBLIC_KEY
```

The demo needs a project key before it can submit reports. If the demo opened automatically during startup, use the URL above to reconnect it.

## File and review a bug

Open the floating button. Try **Checkout freezes** as the title and **The spinner keeps running after I press Pay** as the description. Choose **High**, review the technical details and submit.

![The report form on the example pricing page](./assets/widget.png)

In the dashboard, refresh the inbox. Search for `checkout spinner` to match words across the title and description. Set the report to **In Progress**, add an internal note and check the timeline. The visitor cannot read your notes.

![A sample checkout report in the dashboard](./assets/dashboard.png)

## Where to go next

- [Install the widget](widget-integrations.md) on your own site.
- [Customize the launcher](widget-language.md) and choose which diagnostics to offer.
- [Review a report](triage.md) using filters and keyboard shortcuts.
- [Configure your installation](configuration.md) before using real data.
