# Stage 1: Build the React application
FROM node:22-alpine AS build

WORKDIR /app

# Copy dependency files
COPY src/package*.json ./

# Install dependencies
RUN npm ci

# Copy application source
COPY src/ ./
COPY public/ ./public

# Build the React application
RUN npm run build

# Stage 2: Serve compiled assets with Nginx
FROM nginx:alpine

# Remove default Nginx assets
RUN rm -rf /usr/share/nginx/html/*

# Copy the React build output
COPY --from=build /app/dist /usr/share/nginx/html

# Copy custom Nginx configuration
COPY src/default.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
