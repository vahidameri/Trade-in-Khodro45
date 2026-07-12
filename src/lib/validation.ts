import { z } from "zod";

export const checkInItemSchema = z
  .object({
    keyResultId: z.string().min(1),
    value: z.number().finite(),
    confidence: z.enum(["ON_TRACK", "AT_RISK", "OFF_TRACK"]),
    note: z.string().trim().max(2000).optional().nullable(),
    blockers: z.string().trim().max(2000).optional().nullable(),
    previousValue: z.number().finite(),
  })
  .superRefine((data, ctx) => {
    if (data.value < data.previousValue && !(data.note && data.note.trim().length > 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "هنگام کاهش مقدار، ثبت توضیح الزامی است.",
        path: ["note"],
      });
    }
  });

export const checkInBatchSchema = z.object({
  items: z.array(checkInItemSchema).min(1, "حداقل یک نتیجه کلیدی باید ثبت شود."),
});

export const commentSchema = z.object({
  objectiveId: z.string().min(1),
  body: z.string().trim().min(1, "متن کامنت نمی‌تواند خالی باشد.").max(4000),
});

export const quarterSchema = z.object({
  title: z.string().trim().min(1, "عنوان فصل الزامی است."),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  isActive: z.boolean().optional(),
});

export const teamSchema = z.object({
  name: z.string().trim().min(1, "نام تیم الزامی است."),
  slug: z
    .string()
    .trim()
    .min(1, "شناسه تیم الزامی است.")
    .regex(/^[a-z0-9-]+$/, "شناسه تیم فقط می‌تواند شامل حروف انگلیسی کوچک، عدد و خط تیره باشد."),
  color: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "رنگ باید به‌صورت کد هگز باشد."),
});

export const userCreateSchema = z.object({
  name: z.string().trim().min(1, "نام الزامی است."),
  username: z
    .string()
    .trim()
    .min(3, "نام کاربری باید حداقل ۳ کاراکتر باشد.")
    .regex(/^[a-zA-Z0-9_.]+$/, "نام کاربری فقط می‌تواند شامل حروف، عدد، نقطه و آندرلاین باشد."),
  password: z.string().min(8, "رمز عبور باید حداقل ۸ کاراکتر باشد."),
  role: z.enum(["ADMIN", "EXECUTIVE", "TEAM_LEAD"]),
  teamId: z.string().optional().nullable(),
});

export const userUpdateSchema = z.object({
  name: z.string().trim().min(1).optional(),
  role: z.enum(["ADMIN", "EXECUTIVE", "TEAM_LEAD"]).optional(),
  teamId: z.string().optional().nullable(),
  isActive: z.boolean().optional(),
});

export const resetPasswordSchema = z.object({
  password: z.string().min(8, "رمز عبور باید حداقل ۸ کاراکتر باشد."),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, "رمز عبور باید حداقل ۸ کاراکتر باشد."),
});

export const objectiveSchema = z.object({
  teamId: z.string().min(1),
  quarterId: z.string().min(1),
  title: z.string().trim().min(1, "عنوان هدف الزامی است."),
  description: z.string().trim().max(4000).optional().nullable(),
  order: z.number().int().optional(),
});

export const keyResultSchema = z.object({
  objectiveId: z.string().min(1),
  title: z.string().trim().min(1, "عنوان نتیجه کلیدی الزامی است."),
  metricType: z.enum(["PERCENT", "NUMBER", "BOOLEAN"]),
  startValue: z.number().finite(),
  targetValue: z.number().finite(),
  unit: z.string().trim().max(50).optional().nullable(),
  weight: z.number().positive().default(1),
});
