FROM node:20-bookworm-slim AS builder
WORKDIR /app/dashboard
COPY dashboard/package*.json ./
RUN npm install --legacy-peer-deps
COPY dashboard ./
RUN npm run build

FROM nginx:1.27-alpine AS runner
COPY infra/docker/nginx-dashboard.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dashboard/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
