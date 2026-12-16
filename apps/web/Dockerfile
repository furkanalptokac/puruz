FROM docker.io/library/node:24-alpine AS build
WORKDIR /src
RUN npm install --global pnpm@10.29.2
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/
COPY packages/widget/package.json packages/widget/
RUN pnpm install --frozen-lockfile --filter @puruz/web --filter @puruz/widget
COPY apps/web apps/web
COPY packages/widget packages/widget
COPY packages/design packages/design
RUN VITE_API_BASE_URL=/ pnpm build:web && pnpm build:widget

FROM docker.io/library/caddy:2-alpine
COPY apps/web/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /src/apps/web/dist /srv
COPY --from=build /src/packages/widget/dist/puruz-widget.iife.js /srv/puruz-widget.iife.js
USER 10001:10001
EXPOSE 8080
CMD ["caddy", "run", "--config", "/etc/caddy/Caddyfile"]
