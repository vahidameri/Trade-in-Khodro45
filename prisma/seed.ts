import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const SEED_PASSWORD = "ChangeMe123!";
const QUARTER_START = new Date("2026-09-23T00:00:00.000Z");
const QUARTER_END = new Date("2026-12-21T00:00:00.000Z");
const TOTAL_DAYS = Math.round((QUARTER_END.getTime() - QUARTER_START.getTime()) / (24 * 60 * 60 * 1000));

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

interface KRSeed {
  title: string;
  metricType: "PERCENT" | "NUMBER" | "BOOLEAN";
  startValue: number;
  targetValue: number;
  unit?: string;
  weight?: number;
  /** relative speed vs the linear ideal line: 1 = exactly on pace, <1 = behind, >1 = ahead */
  pace: number;
  /** override confidence declared on the final check-in, to demo "differs from computed" */
  finalConfidenceOverride?: "ON_TRACK" | "AT_RISK" | "OFF_TRACK";
  /** if true, the KR gets no check-in in the final week, to demo the Stale flag */
  skipFinalCheckIn?: boolean;
}

interface ObjectiveSeed {
  title: string;
  description: string;
  keyResults: KRSeed[];
}

interface TeamSeed {
  name: string;
  slug: string;
  color: string;
  leadUsername: string;
  leadName: string;
  objectives: ObjectiveSeed[];
}

const TEAMS: TeamSeed[] = [
  {
    name: "شاد",
    slug: "shad",
    color: "#10b981",
    leadUsername: "shad.lead",
    leadName: "علی رضایی",
    objectives: [
      {
        title: "افزایش تعامل کاربران با پلتفرم موسیقی",
        description: "بهبود شاخص‌های تعامل روزانه و نگهداشت کاربران اپلیکیشن شاد.",
        keyResults: [
          { title: "افزایش میانگین زمان گوش‌دادن روزانه هر کاربر", metricType: "NUMBER", startValue: 42, targetValue: 60, unit: "دقیقه", pace: 0.95 },
          { title: "افزایش نرخ نگهداشت هفتگی کاربران (Retention)", metricType: "PERCENT", startValue: 55, targetValue: 75, unit: "%", pace: 0.7, finalConfidenceOverride: "ON_TRACK" },
          { title: "راه‌اندازی قابلیت پلی‌لیست هوشمند", metricType: "BOOLEAN", startValue: 0, targetValue: 1, pace: 1.1 },
        ],
      },
      {
        title: "بهبود کیفیت و پایداری سرویس پخش",
        description: "کاهش خطاها و افزایش رضایت کاربران از کیفیت پخش موسیقی.",
        keyResults: [
          { title: "کاهش نرخ خطای پخش (Playback Error Rate)", metricType: "NUMBER", startValue: 3.2, targetValue: 1.0, unit: "%", pace: 1.05, weight: 1.5 },
          { title: "افزایش امتیاز اپلیکیشن در کافه‌بازار", metricType: "NUMBER", startValue: 4.1, targetValue: 4.6, unit: "امتیاز", pace: 0.5, skipFinalCheckIn: true },
          { title: "کاهش زمان بارگذاری اولیه اپ", metricType: "NUMBER", startValue: 2.8, targetValue: 1.5, unit: "ثانیه", pace: 0.85 },
        ],
      },
    ],
  },
  {
    name: "تماشا",
    slug: "tamasha",
    color: "#3b82f6",
    leadUsername: "tamasha.lead",
    leadName: "مریم احمدی",
    objectives: [
      {
        title: "رشد پایگاه کاربران فعال تماشا",
        description: "افزایش کاربران فعال ماهانه و نرخ تبدیل به اشتراک ویژه.",
        keyResults: [
          { title: "افزایش کاربران فعال ماهانه (MAU)", metricType: "NUMBER", startValue: 850000, targetValue: 1200000, unit: "کاربر", pace: 0.9 },
          { title: "افزایش نرخ تبدیل کاربر رایگان به اشتراک ویژه", metricType: "PERCENT", startValue: 8, targetValue: 15, unit: "%", pace: 0.4, finalConfidenceOverride: "AT_RISK" },
          { title: "افزایش تعداد محتوای اورجینال منتشرشده", metricType: "NUMBER", startValue: 4, targetValue: 12, unit: "عنوان", pace: 1.0 },
        ],
      },
      {
        title: "ارتقای تجربه پخش زنده و آنلاین",
        description: "بهبود کیفیت پخش زنده و افزودن قابلیت‌های جدید تماشا.",
        keyResults: [
          { title: "کاهش میانگین بافرینگ در پخش زنده", metricType: "NUMBER", startValue: 6.5, targetValue: 2, unit: "%", pace: 0.6 },
          { title: "پشتیبانی از پخش هم‌زمان چندصفحه‌ای (Multi-view)", metricType: "BOOLEAN", startValue: 0, targetValue: 1, pace: 0.3, skipFinalCheckIn: true },
          { title: "افزایش رضایت کاربران از کیفیت تصویر (CSAT)", metricType: "PERCENT", startValue: 62, targetValue: 85, unit: "%", pace: 1.1 },
        ],
      },
    ],
  },
  {
    name: "کلاسا",
    slug: "kelasa",
    color: "#f59e0b",
    leadUsername: "kelasa.lead",
    leadName: "حسین کریمی",
    objectives: [
      {
        title: "افزایش تکمیل دوره‌های آموزشی",
        description: "بهبود نرخ تکمیل دوره‌ها و گسترش کاتالوگ آموزشی کلاسا.",
        keyResults: [
          { title: "افزایش نرخ تکمیل دوره‌ها (Course Completion Rate)", metricType: "PERCENT", startValue: 28, targetValue: 50, unit: "%", pace: 1.0 },
          { title: "افزایش تعداد دوره‌های جدید منتشرشده", metricType: "NUMBER", startValue: 15, targetValue: 40, unit: "دوره", pace: 0.75 },
          { title: "افزایش تعداد کاربران دارای گواهی‌نامه", metricType: "NUMBER", startValue: 1200, targetValue: 5000, unit: "کاربر", pace: 0.55, finalConfidenceOverride: "ON_TRACK" },
        ],
      },
      {
        title: "توسعه زیرساخت یادگیری تطبیقی",
        description: "بهبود پنل اساتید و راه‌اندازی موتور پیشنهاد دوره هوشمند.",
        keyResults: [
          { title: "راه‌اندازی موتور پیشنهاد دوره هوشمند", metricType: "BOOLEAN", startValue: 0, targetValue: 1, pace: 0.8 },
          { title: "کاهش نرخ ریزش کاربران در میانه دوره (Drop-off)", metricType: "NUMBER", startValue: 45, targetValue: 25, unit: "%", pace: 0.45 },
          { title: "افزایش امتیاز رضایت اساتید از پنل مدیریت", metricType: "PERCENT", startValue: 60, targetValue: 85, unit: "%", pace: 0.9, skipFinalCheckIn: true },
        ],
      },
    ],
  },
  {
    name: "تحلیل داده",
    slug: "data-analytics",
    color: "#8b5cf6",
    leadUsername: "data.lead",
    leadName: "نگار حسینی",
    objectives: [
      {
        title: "ارتقای زیرساخت داده دپارتمان محصول",
        description: "مهاجرت داشبوردها و کاهش تأخیر پردازش داده رویدادها.",
        keyResults: [
          { title: "مهاجرت کامل داشبوردهای گزارش‌گیری به پلتفرم جدید", metricType: "PERCENT", startValue: 20, targetValue: 100, unit: "%", pace: 0.85 },
          { title: "کاهش تأخیر پردازش داده رویدادها (Event Pipeline Latency)", metricType: "NUMBER", startValue: 45, targetValue: 10, unit: "دقیقه", pace: 1.1 },
          { title: "افزایش پوشش تست کیفیت داده (Data Quality Coverage)", metricType: "PERCENT", startValue: 40, targetValue: 90, unit: "%", pace: 0.65, finalConfidenceOverride: "ON_TRACK" },
        ],
      },
      {
        title: "توانمندسازی تیم‌های محصول با تحلیل داده",
        description: "ارائه ابزار و گزارش‌های خودکار برای تصمیم‌گیری داده‌محور تیم‌ها.",
        keyResults: [
          { title: "راه‌اندازی داشبورد OKR یکپارچه دپارتمان", metricType: "BOOLEAN", startValue: 0, targetValue: 1, pace: 1.3 },
          { title: "افزایش تعداد گزارش‌های خودکار ماهانه تحویل‌شده به تیم‌ها", metricType: "NUMBER", startValue: 3, targetValue: 15, unit: "گزارش", pace: 0.7 },
          { title: "افزایش دقت مدل پیش‌بینی ریزش کاربر (Churn Model)", metricType: "PERCENT", startValue: 71, targetValue: 88, unit: "%", pace: 0.5, skipFinalCheckIn: true },
        ],
      },
    ],
  },
];

const CHECKIN_NOTES = [
  "پیشرفت طبق برنامه هفتگی بوده و مانع خاصی وجود نداشت.",
  "با تأخیر جزئی به دلیل وابستگی به تیم زیرساخت مواجه بودیم.",
  "نتایج تست A/B این هفته مثبت بود و روی داده اثر گذاشت.",
  "به دلیل تعطیلات و کاهش نیروی تیم، پیشرفت کندتر از حد انتظار بود.",
  "تغییر اولویت محصول باعث تخصیص منابع کمتر به این KR شد.",
  "همکاری خوبی با تیم دیتا برای رفع مشکل داشتیم.",
];

const BLOCKERS = [
  "در انتظار تحویل API از تیم پلتفرم.",
  "نیاز به تخصیص یک نیروی توسعه‌دهنده بیشتر داریم.",
  "مصوبه بودجه برای زیرساخت جدید هنوز نهایی نشده است.",
];

function computeConfidenceFromPace(pace: number): "ON_TRACK" | "AT_RISK" | "OFF_TRACK" {
  if (pace >= 0.85) return "ON_TRACK";
  if (pace >= 0.6) return "AT_RISK";
  return "OFF_TRACK";
}

function weeklyValue(kr: KRSeed, week: number): number {
  const elapsedFraction = (7 * week) / TOTAL_DAYS;
  const raw = Math.min(1, elapsedFraction * kr.pace);

  if (kr.metricType === "BOOLEAN") {
    return raw >= 0.95 ? 1 : 0;
  }

  const value = kr.startValue + (kr.targetValue - kr.startValue) * raw;
  return kr.metricType === "PERCENT" ? Math.round(value * 10) / 10 : Math.round(value * 100) / 100;
}

async function main() {
  console.log("در حال پاک‌سازی داده‌های قبلی...");
  await prisma.auditLog.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.checkIn.deleteMany();
  await prisma.keyResult.deleteMany();
  await prisma.objective.deleteMany();
  await prisma.quarter.deleteMany();
  await prisma.user.deleteMany();
  await prisma.team.deleteMany();

  const passwordHash = await bcrypt.hash(SEED_PASSWORD, 10);

  console.log("در حال ساخت کاربر Admin...");
  const admin = await prisma.user.create({
    data: {
      name: "وحید عامری",
      username: "vahid",
      passwordHash,
      role: "ADMIN",
      mustChangePassword: true,
    },
  });

  console.log("در حال ساخت کاربر Executive...");
  const executive = await prisma.user.create({
    data: {
      name: "سارا محمدی",
      username: "sara.exec",
      passwordHash,
      role: "EXECUTIVE",
      mustChangePassword: true,
    },
  });

  console.log("در حال ساخت فصل فعال...");
  const quarter = await prisma.quarter.create({
    data: {
      title: "پاییز ۱۴۰۵",
      startDate: QUARTER_START,
      endDate: QUARTER_END,
      isActive: true,
    },
  });

  for (const teamSeed of TEAMS) {
    console.log(`در حال ساخت تیم ${teamSeed.name}...`);
    const team = await prisma.team.create({
      data: {
        name: teamSeed.name,
        slug: teamSeed.slug,
        color: teamSeed.color,
      },
    });

    const lead = await prisma.user.create({
      data: {
        name: teamSeed.leadName,
        username: teamSeed.leadUsername,
        passwordHash,
        role: "TEAM_LEAD",
        teamId: team.id,
        mustChangePassword: true,
      },
    });

    for (const [objIndex, objSeed] of teamSeed.objectives.entries()) {
      const objective = await prisma.objective.create({
        data: {
          teamId: team.id,
          quarterId: quarter.id,
          title: objSeed.title,
          description: objSeed.description,
          order: objIndex,
        },
      });

      for (const [krIndex, krSeed] of objSeed.keyResults.entries()) {
        const keyResult = await prisma.keyResult.create({
          data: {
            objectiveId: objective.id,
            title: krSeed.title,
            metricType: krSeed.metricType,
            startValue: krSeed.startValue,
            targetValue: krSeed.targetValue,
            currentValue: krSeed.startValue,
            unit: krSeed.unit,
            weight: krSeed.weight ?? 1,
          },
        });

        const weeks = krSeed.skipFinalCheckIn ? [1, 2, 3] : [1, 2, 3, 4];
        let lastValue = krSeed.startValue;

        for (const week of weeks) {
          const value = weeklyValue(krSeed, week);
          const isFinalWeek = week === Math.max(...weeks);
          const confidence =
            isFinalWeek && krSeed.finalConfidenceOverride
              ? krSeed.finalConfidenceOverride
              : computeConfidenceFromPace(krSeed.pace);

          const decreased = value < lastValue;
          const noteIndex = (krIndex + objIndex + week) % CHECKIN_NOTES.length;
          const note = decreased
            ? `کاهش موقتی به دلیل شرایط این هفته. ${CHECKIN_NOTES[noteIndex]}`
            : CHECKIN_NOTES[noteIndex];

          await prisma.checkIn.create({
            data: {
              keyResultId: keyResult.id,
              userId: lead.id,
              value,
              confidence,
              note,
              blockers: confidence !== "ON_TRACK" && week % 2 === 0 ? BLOCKERS[week % BLOCKERS.length] : null,
              createdAt: addDays(QUARTER_START, 7 * week),
            },
          });

          lastValue = value;
        }

        await prisma.keyResult.update({
          where: { id: keyResult.id },
          data: { currentValue: lastValue },
        });
      }

      await prisma.comment.create({
        data: {
          objectiveId: objective.id,
          userId: executive.id,
          body: "لطفاً روی ریسک‌های شناسایی‌شده در این هدف در جلسه هفته آینده مانور بدهیم.",
          createdAt: addDays(QUARTER_START, 20),
        },
      });
    }
  }

  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: "SEED",
      entity: "System",
      entityId: "seed",
      payload: JSON.stringify({ note: "داده‌های اولیه سیستم ایجاد شد." }),
    },
  });

  console.log("داده‌های اولیه با موفقیت ایجاد شدند.");
  console.log("کاربران ساخته‌شده (رمز عبور همه: ChangeMe123!):");
  console.log("  - vahid (ADMIN)");
  console.log("  - sara.exec (EXECUTIVE)");
  for (const t of TEAMS) console.log(`  - ${t.leadUsername} (TEAM_LEAD - ${t.name})`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
