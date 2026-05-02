FROM caddy:2-alpine

COPY Caddyfile /etc/caddy/Caddyfile

RUN addgroup -S caddy && adduser -S -G caddy -u 1000 caddy     && chown -R caddy:caddy /data /config

USER caddy
