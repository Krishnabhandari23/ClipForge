FROM node:22-bookworm-slim

ENV NODE_ENV=production
ENV TEMP_ROOT=/tmp/clipforge

RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg python3 python3-pip ca-certificates \
    && python3 -m pip install --break-system-packages --no-cache-dir yt-dlp \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json package-lock.json ./
COPY client/package.json ./client/package.json
COPY server/package.json ./server/package.json
COPY shared/package.json ./shared/package.json

RUN npm ci --include=dev

COPY shared ./shared
COPY server ./server

RUN npm run build -w shared && npm run build -w server && mkdir -p /tmp/clipforge

EXPOSE 8787

CMD ["npm", "run", "start", "-w", "server"]
