FROM node:20-alpine

WORKDIR /app
ENV NODE_ENV=production

COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile --production && yarn cache clean

COPY . .

# Defaults come from default.json.dist; secrets and per-deployment settings
# come from environment variables (see config/custom-environment-variables.json).
# A local config/default.json is excluded by .dockerignore.
RUN cp config/default.json.dist config/default.json

USER node
EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:${PORT:-5000}/ping || exit 1

CMD ["node", "index.js"]
