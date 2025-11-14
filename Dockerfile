# Build stage
FROM node:25-alpine3.21 AS builder

WORKDIR /app

# Copy package files
COPY package.json yarn.lock ./

# Install dependencies using Yarn (correct command)
RUN yarn install --frozen-lockfile

# Copy source code
COPY . .

# Build the application
RUN yarn build

# Production stage
FROM node:25-alpine3.21 AS production

WORKDIR /app

# Copy package files
COPY package.json yarn.lock ./

# Install only production dependencies using Yarn
RUN yarn install --frozen-lockfile --production

# Copy built application from builder stage
COPY --from=builder /app/dist ./dist

# Expose the port your NestJS app runs on (default is 3000)
EXPOSE 3000

# Set Node environment to production
ENV NODE_ENV=production

# Start the application
CMD ["node", "dist/main"]