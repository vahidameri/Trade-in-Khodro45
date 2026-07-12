#!/bin/sh
# پشتیبان‌گیری شبانه از پایگاه داده SQLite.
# استفاده: ./scripts/backup.sh [مسیر دیتابیس] [پوشه بک‌آپ]
# پیش‌فرض‌ها با متغیرهای محیطی DB_PATH و BACKUP_DIR نیز قابل تنظیم است.

set -e

DB_PATH="${1:-${DB_PATH:-./data/okr.db}}"
BACKUP_DIR="${2:-${BACKUP_DIR:-./backups}}"
TIMESTAMP=$(date +%Y%m%d-%H%M%S)
RETENTION_DAYS="${RETENTION_DAYS:-30}"

if [ ! -f "$DB_PATH" ]; then
  echo "فایل پایگاه داده در مسیر $DB_PATH یافت نشد." >&2
  exit 1
fi

mkdir -p "$BACKUP_DIR"

OUT_FILE="$BACKUP_DIR/okr-$TIMESTAMP.db.gz"

# استفاده از دستور آنلاین بک‌آپ SQLite برای جلوگیری از خرابی فایل هنگام نوشتن هم‌زمان.
if command -v sqlite3 >/dev/null 2>&1; then
  sqlite3 "$DB_PATH" ".backup '$BACKUP_DIR/okr-$TIMESTAMP.db'"
  gzip "$BACKUP_DIR/okr-$TIMESTAMP.db"
else
  # در صورت نبود sqlite3 CLI، کپی مستقیم فایل (باید هنگام کم‌ترین نوشتار انجام شود).
  cp "$DB_PATH" "$BACKUP_DIR/okr-$TIMESTAMP.db"
  gzip "$BACKUP_DIR/okr-$TIMESTAMP.db"
fi

echo "پشتیبان با موفقیت در $OUT_FILE ذخیره شد."

# حذف بک‌آپ‌های قدیمی‌تر از RETENTION_DAYS روز
find "$BACKUP_DIR" -name "okr-*.db.gz" -mtime "+$RETENTION_DAYS" -delete

echo "پشتیبان‌های قدیمی‌تر از $RETENTION_DAYS روز حذف شدند."
