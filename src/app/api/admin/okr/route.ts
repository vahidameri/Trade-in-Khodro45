import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, handleApiError, ApiError } from "@/lib/rbac";

export async function GET(req: NextRequest) {
  try {
    await requireRole("ADMIN");
    const quarterId = req.nextUrl.searchParams.get("quarterId");
    if (!quarterId) throw new ApiError(400, "شناسه فصل الزامی است.");

    const teams = await prisma.team.findMany({
      orderBy: { name: "asc" },
      include: {
        objectives: {
          where: { quarterId, archived: false },
          orderBy: { order: "asc" },
          include: {
            keyResults: { where: { archived: false }, orderBy: { createdAt: "asc" } },
          },
        },
      },
    });

    return NextResponse.json(teams);
  } catch (err) {
    return handleApiError(err);
  }
}
