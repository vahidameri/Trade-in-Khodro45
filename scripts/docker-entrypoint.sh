#!/bin/sh
set -e

echo "در حال اجرای Migration های پایگاه داده..."
npx prisma migrate deploy

USER_COUNT=$(node -e "
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
prisma.user.count().then((c) => { console.log(c); process.exit(0); }).catch(() => { console.log(0); process.exit(0); });
")

if [ "$USER_COUNT" = "0" ]; then
  echo "پایگاه داده خالی است؛ در حال بارگذاری داده‌های اولیه (seed)..."
  npx tsx prisma/seed.ts
else
  echo "داده‌های موجود یافت شد؛ از seed صرف‌نظر می‌شود."
fi

echo "در حال اجرای سرور Next.js..."
exec node server.js
