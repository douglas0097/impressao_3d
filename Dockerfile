# Estágio 1: build do frontend (React + Vite)
FROM node:20-alpine AS frontend-builder

WORKDIR /app/frontend

COPY frontend/package*.json ./
RUN npm ci

COPY frontend/ ./
RUN npm run build

# Estágio 2: imagem final com backend Node.js servindo a API e o frontend compilado
FROM node:20-alpine AS runtime

WORKDIR /app/backend

ENV NODE_ENV=production

COPY backend/package*.json ./
RUN npm ci --omit=dev

COPY backend/ ./
COPY --from=frontend-builder /app/frontend/dist /app/frontend/dist

USER node

EXPOSE 5000

CMD ["npm", "start"]
