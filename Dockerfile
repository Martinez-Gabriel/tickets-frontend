# Stage 1: Build (Vite)
FROM node:20-alpine AS builder
WORKDIR /app

# Actualizar paquetes del sistema para parches de seguridad
RUN apk update && apk upgrade --no-cache

# Dependencias
COPY package*.json ./
RUN npm ci --ignore-scripts

# Código fuente
COPY . .

# Inyectar var de entorno (opcional, override de .env.production)
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL

# Build producción
RUN npm run build

# Stage 2: Nginx (servir estáticos) - Unprivileged para mayor seguridad
FROM nginxinc/nginx-unprivileged:1.27-alpine

# Copiar config de nginx (SPA fallback y headers)
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copiar build al directorio público
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]