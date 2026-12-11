FROM node:20-alpine AS build

WORKDIR /app/client

ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL

COPY client/package*.json ./
RUN npm ci

COPY shared /app/shared
COPY client ./
RUN npm run build

FROM nginx:1.27-alpine

COPY --from=build /app/client/dist /usr/share/nginx/html
COPY client/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
