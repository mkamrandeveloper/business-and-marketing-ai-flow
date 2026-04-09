FROM node:18-alpine

WORKDIR /app

# install build deps
COPY package.json package-lock.json tsconfig.worker.json ./
RUN npm ci --only=production || npm install --legacy-peer-deps --production

# copy source and build the worker
COPY . .
RUN npm run build:worker

ENV NODE_ENV=production

CMD ["node", "dist/workers/index.js"]
