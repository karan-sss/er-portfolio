# Portfolio: built with Vite, served by nginx as non-root (uid 101, port 8080).
# Built for linux/arm64 in CI by project-infra's reusable-deploy-app workflow.

# --- build: static files only; nothing from this stage ships except dist/ ---
FROM node:22.23.3-alpine3.24@sha256:0a7108bf6c7bf5de370ffb1a3ed6be93d405b43ff159f681a8d18c0e2bc2e402 AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-fund --no-audit
COPY tsconfig.json vite.config.ts index.html ./
COPY src/ src/
COPY public/ public/
RUN npm run build

# --- runtime ---
# Official nginx image, made unprivileged here (the same edits
# nginxinc/nginx-unprivileged applies). The official image gets rebuilt for
# security fixes much sooner than the unprivileged variant.
FROM nginx:stable-alpine3.24-slim@sha256:e9eaa7298465eab06d618c51556fdcf3fb5061f9ff40bd28ee898fbd7ee7f900

LABEL org.opencontainers.image.title="er-portfolio" \
      org.opencontainers.image.description="Karan's engineering portfolio" \
      org.opencontainers.image.source="https://github.com/karan-sss/er-portfolio" \
      org.opencontainers.image.licenses="MIT"

# Run as nginx (uid 101) on a read-only root fs: drop the `user` directive,
# and keep the pid file and temp dirs in /tmp (the only tmpfs in production).
RUN sed -i -e '/^user /d' -e 's,^pid .*,pid /tmp/nginx.pid;,' \
      -e '/^http {/a\    client_body_temp_path /tmp/client_temp;\n    proxy_temp_path /tmp/proxy_temp;\n    fastcgi_temp_path /tmp/fastcgi_temp;\n    uwsgi_temp_path /tmp/uwsgi_temp;\n    scgi_temp_path /tmp/scgi_temp;' \
      /etc/nginx/nginx.conf

# Pull Alpine security fixes the pinned base has not shipped yet (zlib
# CVE-2026-4738 at the time of writing). A no-op once upstream rebuilds.
RUN apk upgrade --no-cache zlib

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build --chown=101:101 /app/dist/ /usr/share/nginx/html/

USER 101

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/healthz >/dev/null || exit 1
