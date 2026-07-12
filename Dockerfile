# --------- مرحله ۱: نصب وابستگی‌ها و ساخت پروژه ---------
FROM node:20-alpine AS builder

WORKDIR /app

# ابزارهای لازم برای build نیتیو (bcrypt, sqlite)
RUN apk add --no-cache libc6-compat openssl

COPY package.json package-lock.json* ./
RUN npm install

COPY . .

# NEXTAUTH_SECRET صرفاً برای عبور از مرحله build لازم است؛ مقدار واقعی در runtime از .env می‌آید.
ENV NEXTAUTH_SECRET="build-time-placeholder"
ENV DATABASE_URL="file:../data/okr.db"

RUN npx prisma generate
RUN npm run build

# --------- مرحله ۲: ایمیج نهایی اجرا ---------
FROM node:20-alpine AS runner

WORKDIR /app
RUN apk add --no-cache openssl

ENV NODE_ENV=production
ENV PORT=3000

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/scripts ./scripts
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/next.config.js ./next.config.js

RUN mkdir -p /app/data /app/backups && chmod +x ./scripts/docker-entrypoint.sh

EXPOSE 3000

ENTRYPOINT ["./scripts/docker-entrypoint.sh"]
