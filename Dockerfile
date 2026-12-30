# Production Dockerfile for Google Cloud Run (Web Panel + Telegram Bot + Neon DB)
FROM node:22-slim

WORKDIR /app

# Install dependencies (including tsx runtime)
COPY package.json package-lock.json* ./
RUN npm ci

# Copy application source and build Vite frontend bundle
COPY . .
RUN npm run build

# Ensure runtime data folder exists (primary state persists in Neon PostgreSQL)
RUN mkdir -p /app/data

ENV NODE_ENV=production
ENV PORT=8080

EXPOSE 8080

CMD ["npm", "start"]
