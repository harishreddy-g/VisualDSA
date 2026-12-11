FROM node:20-alpine

WORKDIR /app/server

COPY server/package*.json ./
RUN npm ci --omit=dev

COPY shared /app/shared
COPY server ./

EXPOSE 5000

CMD ["npm", "start"]
