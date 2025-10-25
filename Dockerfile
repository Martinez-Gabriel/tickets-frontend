# Stage 1: Build (Vite)
FROM node:20-alpine AS builder
WORKDIR /app

# Dependencias
COPY package*.json ./
RUN npm ci --ignore-scripts

# Código fuente
COPY . .

# Inyectar API al build (override de .env.production si viene por ARG)
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL

# Build producción
RUN npm run build

# Stage 2: Servir estáticos (no root)
FROM nginxinc/nginx-unprivileged:1.27-alpine

# Config SPA + cache + gzip
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copiar el build
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 8080
# El entrypoint del image ya corre nginx unprivileged en 8080