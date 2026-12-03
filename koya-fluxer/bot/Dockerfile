FROM node:20-alpine
RUN apk add --no-cache openssl libc6-compat
WORKDIR /app

COPY prisma ./prisma
COPY bot/package.json ./
RUN npm install

COPY bot/tsconfig.json ./
COPY bot/src ./src

RUN npx prisma generate
RUN npm run build

CMD ["sh", "-c", "npx prisma db push && npm start"]
