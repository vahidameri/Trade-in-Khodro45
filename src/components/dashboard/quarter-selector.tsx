"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Select } from "@/components/ui/input";
import { QuarterDTO } from "@/lib/types";
import { toJalaliShort } from "@/lib/jalali";

export function QuarterSelector({ quarters, currentId }: { quarters: QuarterDTO[]; currentId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  function handleChange(quarterId: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("quarterId", quarterId);
    router.push(`/dashboard?${params.toString()}`);
  }

  return (
    <Select value={currentId} onChange={(e) => handleChange(e.target.value)} className="w-auto min-w-[180px]">
      {quarters.map((q) => (
        <option key={q.id} value={q.id}>
          {q.title} {q.isActive ? "(فعال)" : ""} — {toJalaliShort(q.startDate)} تا {toJalaliShort(q.endDate)}
        </option>
      ))}
    </Select>
  );
}
