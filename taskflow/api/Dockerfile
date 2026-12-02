# ---------- Etapa 1: dependencias ----------
FROM node:22-alpine AS deps
WORKDIR /app

# Copiamos solo los manifiestos para aprovechar la caché
COPY package*.json ./

# Instalamos todas las dependencias (incluyendo las de desarrollo si las hubiera)
RUN npm ci


# ---------- Etapa 2: imagen final ----------
FROM node:22-alpine

# Definimos el entorno
ENV NODE_ENV=production
WORKDIR /app

# Copiamos los manifiestos a la imagen final
COPY package*.json ./

# Instalamos solo las dependencias de producción
RUN npm ci --omit=dev && npm cache clean --force

# Copiamos TODO el contenido de src/ (routes, models, server.js, etc.)
COPY src/ ./src/

# Cambiamos los permisos para que el usuario node pueda leer los archivos
RUN chown -R node:node /app/src

# Usamos el usuario no root (opcional, pero recomendado)
USER node

EXPOSE 3000
CMD ["node", "src/server.js"]