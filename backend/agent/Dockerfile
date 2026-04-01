### BUILDER STAGE ###
FROM node:20-slim AS builder

WORKDIR /app

# Install pnpm
RUN npm install -g pnpm@latest

# Install build dependencies
RUN apt-get update && apt-get install -y python3 make g++ libglib2.0-dev \
    && rm -rf /var/lib/apt/lists/*

# Copy package files
COPY package.json pnpm-lock.yaml* ./

# Install dependencies
RUN pnpm install --frozen-lockfile --prod=false

# Copy source code
COPY . .

# Build TypeScript
RUN pnpm build

# Download model files at build time
RUN pnpm download-files

### PRODUCTION STAGE ###
FROM node:20-slim

WORKDIR /app

# Install pnpm
RUN npm install -g pnpm@latest

# Install runtime dependencies only
RUN apt-get update && apt-get install -y wget curl libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

# Copy package files
COPY package.json pnpm-lock.yaml* ./

# Install production dependencies only
RUN pnpm install --frozen-lockfile --prod

# Copy built application from builder
COPY --from=builder /app/dist ./dist

# Copy model files from builder (if downloaded to specific directory)
# Adjust path based on where LiveKit stores model files
COPY --from=builder /root/.cache /root/.cache

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Change ownership
RUN chown -R nodejs:nodejs /app

# Switch to non-root user
USER nodejs

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD pnpm healthcheck || exit 1

# Start agent in production mode
CMD ["pnpm", "start"]
