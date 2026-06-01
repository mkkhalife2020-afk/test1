FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm install
COPY frontend/ ./
RUN npm run build

FROM node:20-alpine AS production
WORKDIR /app
COPY backend/package*.json backend/
RUN cd backend && npm install --production
COPY backend/ backend/
COPY --from=frontend-builder /app/frontend/dist frontend/dist
RUN mkdir -p backend/data backend/uploads
ENV NODE_ENV=production
EXPOSE 5000
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://localhost:5000/api/health || exit 1
CMD ["node", "backend/server.js"]
