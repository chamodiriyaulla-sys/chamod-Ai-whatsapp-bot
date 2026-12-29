FROM node:22-bookworm-slim
ENV NODE_ENV=production \
    PUPPETEER_SKIP_DOWNLOAD=true \
    CHROMIUM_PATH=/usr/bin/chromium \
    CHROMIUM_NO_SANDBOX=1 \
    CONTAINER_MODE=1 \
    BOT_DATA_DIR=/data \
    PRIVATE_QR=1
RUN apt-get update && apt-get install -y --no-install-recommends \
    chromium ca-certificates fonts-noto-core tini gosu \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY index.js bot.js gemini.js config.js ./
COPY docker-entrypoint.sh /usr/local/bin/chamod-entrypoint
RUN chmod 755 /usr/local/bin/chamod-entrypoint && mkdir -p /data && chown node:node /data
ENTRYPOINT ["/usr/bin/tini", "--", "/usr/local/bin/chamod-entrypoint"]
CMD ["node", "index.js"]
