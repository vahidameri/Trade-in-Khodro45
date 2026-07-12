import { describe, it, expect, vi, beforeAll } from "vitest";
import { NextRequest } from "next/server";

const mockGetSession = vi.fn();
vi.mock("@/lib/auth", () => ({
  getSession: () => mockGetSession(),
}));

// Imported after the mock so the route handlers pick up the mocked auth module.
const { POST: checkinsPost } = await import("@/app/api/checkins/route");
const { POST: teamsPost } = await import("@/app/api/admin/teams/route");
const { prisma } = await import("@/lib/prisma");

function makeRequest(url: string, body: unknown) {
  return new NextRequest(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

interface Fixtures {
  shadLeadId: string;
  shadTeamId: string;
  shadKrId: string;
  tamashaKrId: string;
  adminId: string;
}

let fx: Fixtures;

beforeAll(async () => {
  const shadTeam = await prisma.team.findUniqueOrThrow({ where: { slug: "shad" } });
  const tamashaTeam = await prisma.team.findUniqueOrThrow({ where: { slug: "tamasha" } });
  const shadLead = await prisma.user.findFirstOrThrow({ where: { teamId: shadTeam.id, role: "TEAM_LEAD" } });
  const admin = await prisma.user.findFirstOrThrow({ where: { role: "ADMIN" } });
  const shadKr = await prisma.keyResult.findFirstOrThrow({ where: { objective: { teamId: shadTeam.id } } });
  const tamashaKr = await prisma.keyResult.findFirstOrThrow({ where: { objective: { teamId: tamashaTeam.id } } });

  fx = {
    shadLeadId: shadLead.id,
    shadTeamId: shadTeam.id,
    shadKrId: shadKr.id,
    tamashaKrId: tamashaKr.id,
    adminId: admin.id,
  };
});

describe("RBAC: check-in submission", () => {
  it("rejects unauthenticated requests with 401", async () => {
    mockGetSession.mockResolvedValue(null);

    const res = await checkinsPost(
      makeRequest("http://localhost/api/checkins", {
        items: [{ keyResultId: fx.shadKrId, value: 10, confidence: "ON_TRACK", previousValue: 0 }],
      })
    );

    expect(res.status).toBe(401);
  });

  it("returns 403 when a team lead tries to check in for another team's key result", async () => {
    mockGetSession.mockResolvedValue({
      user: { id: fx.shadLeadId, name: "علی رضایی", role: "TEAM_LEAD", teamId: fx.shadTeamId },
    });

    const res = await checkinsPost(
      makeRequest("http://localhost/api/checkins", {
        items: [{ keyResultId: fx.tamashaKrId, value: 10, confidence: "ON_TRACK", previousValue: 0 }],
      })
    );

    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.error).toBeTruthy();
  });

  it("allows a team lead to check in for their own team's key result", async () => {
    mockGetSession.mockResolvedValue({
      user: { id: fx.shadLeadId, name: "علی رضایی", role: "TEAM_LEAD", teamId: fx.shadTeamId },
    });

    const kr = await prisma.keyResult.findUniqueOrThrow({ where: { id: fx.shadKrId } });

    const res = await checkinsPost(
      makeRequest("http://localhost/api/checkins", {
        items: [
          {
            keyResultId: fx.shadKrId,
            value: kr.currentValue + 1,
            confidence: "ON_TRACK",
            note: "پیشرفت هفتگی",
            previousValue: kr.currentValue,
          },
        ],
      })
    );

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
  });

  it("requires a note when the submitted value decreases", async () => {
    mockGetSession.mockResolvedValue({
      user: { id: fx.shadLeadId, name: "علی رضایی", role: "TEAM_LEAD", teamId: fx.shadTeamId },
    });

    const kr = await prisma.keyResult.findUniqueOrThrow({ where: { id: fx.shadKrId } });

    const res = await checkinsPost(
      makeRequest("http://localhost/api/checkins", {
        items: [
          {
            keyResultId: fx.shadKrId,
            value: Math.max(0, kr.currentValue - 1),
            confidence: "AT_RISK",
            previousValue: kr.currentValue,
          },
        ],
      })
    );

    expect(res.status).toBe(400);
  });
});

describe("RBAC: admin-only routes", () => {
  it("rejects a team lead trying to create a team with 403", async () => {
    mockGetSession.mockResolvedValue({
      user: { id: fx.shadLeadId, name: "علی رضایی", role: "TEAM_LEAD", teamId: fx.shadTeamId },
    });

    const res = await teamsPost(makeRequest("http://localhost/api/admin/teams", { name: "تست", slug: "test-team-x", color: "#123456" }));

    expect(res.status).toBe(403);
  });

  it("allows an admin to create a team", async () => {
    mockGetSession.mockResolvedValue({ user: { id: fx.adminId, name: "وحید عامری", role: "ADMIN", teamId: null } });

    const res = await teamsPost(makeRequest("http://localhost/api/admin/teams", { name: "تست", slug: "test-team-y", color: "#123456" }));

    expect(res.status).toBe(201);
  });
});
