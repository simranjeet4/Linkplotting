# ==========================================
# LinkPilot Backend Production Dockerfile
# Multi-stage lightweight Node 20 build
# ==========================================

FROM node:20-alpine AS builder

WORKDIR /app

# Install build dependencies
RUN apk add --no-cache python3 make g++

# Copy package manifests and prisma schema
COPY package*.json ./
COPY prisma ./prisma/

# Install dependencies and generate Prisma client
RUN npm ci
RUN npx prisma generate

# Copy source code and build
COPY tsconfig.json ./
COPY src ./src/
RUN npm run build

# ==========================================
# Production Runtime Image
# ==========================================
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3001

# Add non-root user for security
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 linkpilot

# Install curl for docker healthcheck
RUN apk add --no-cache curl

# Copy production dependencies only
COPY package*.json ./
COPY prisma ./prisma/
RUN npm ci --only=production && npx prisma generate

# Copy compiled artifacts from builder
COPY --from=builder /app/dist ./dist

# Create and grant permissions for persistent data directory
RUN mkdir -p /app/data && chown -R linkpilot:nodejs /app

USER linkpilot

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:3001/api/v1/health || exit 1

CMD ["node", "dist/index.js"]
