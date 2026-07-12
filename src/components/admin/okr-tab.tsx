"use client";

import { FormEvent, useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { LoadingBlock } from "@/components/ui/empty-state";
import { METRIC_TYPE_LABELS_FA, METRIC_TYPES, type MetricType } from "@/lib/constants";
import { toPersianDigits } from "@/lib/jalali";
import { Plus } from "lucide-react";

interface Team {
  id: string;
  name: string;
  slug: string;
  color: string;
}

interface Quarter {
  id: string;
  title: string;
  isActive: boolean;
}

interface KeyResultData {
  id: string;
  title: string;
  metricType: MetricType;
  startValue: number;
  targetValue: number;
  currentValue: number;
  unit: string | null;
  weight: number;
}

interface ObjectiveData {
  id: string;
  title: string;
  description: string | null;
  keyResults: KeyResultData[];
}

interface TeamWithObjectives extends Team {
  objectives: ObjectiveData[];
}

export function OkrTab({ teams, quarters }: { teams: Team[]; quarters: Quarter[] }) {
  const [quarterId, setQuarterId] = useState(quarters.find((q) => q.isActive)?.id ?? quarters[0]?.id ?? "");
  const [data, setData] = useState<TeamWithObjectives[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [newObjectiveTeam, setNewObjectiveTeam] = useState<string | null>(null);
  const [newObjTitle, setNewObjTitle] = useState("");
  const [newKrObjective, setNewKrObjective] = useState<string | null>(null);
  const [newKr, setNewKr] = useState({ title: "", metricType: "PERCENT" as MetricType, startValue: "0", targetValue: "100", unit: "", weight: "1" });

  async function load() {
    if (!quarterId) return;
    setLoading(true);
    const res = await fetch(`/api/admin/okr?quarterId=${quarterId}`);
    const json = await res.json();
    setData(json);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quarterId]);

  async function createObjective(e: FormEvent) {
    e.preventDefault();
    if (!newObjectiveTeam) return;
    await fetch("/api/admin/objectives", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teamId: newObjectiveTeam, quarterId, title: newObjTitle }),
    });
    setNewObjTitle("");
    setNewObjectiveTeam(null);
    load();
  }

  async function createKeyResult(e: FormEvent) {
    e.preventDefault();
    if (!newKrObjective) return;
    await fetch("/api/admin/keyresults", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        objectiveId: newKrObjective,
        title: newKr.title,
        metricType: newKr.metricType,
        startValue: Number(newKr.startValue),
        targetValue: Number(newKr.targetValue),
        unit: newKr.unit || null,
        weight: Number(newKr.weight) || 1,
      }),
    });
    setNewKr({ title: "", metricType: "PERCENT", startValue: "0", targetValue: "100", unit: "", weight: "1" });
    setNewKrObjective(null);
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Label className="mb-0 shrink-0">فصل:</Label>
        <Select value={quarterId} onChange={(e) => setQuarterId(e.target.value)} className="w-auto min-w-[220px]">
          {quarters.map((q) => (
            <option key={q.id} value={q.id}>
              {q.title} {q.isActive ? "(فعال)" : ""}
            </option>
          ))}
        </Select>
      </div>

      {loading || !data ? (
        <LoadingBlock />
      ) : (
        <div className="space-y-5">
          {data.map((team) => (
            <Card key={team.id}>
              <CardHeader className="flex flex-row items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: team.color }} />
                  <CardTitle>{team.name}</CardTitle>
                </div>
                <Button size="sm" variant="secondary" onClick={() => setNewObjectiveTeam(team.id)}>
                  <Plus className="h-3.5 w-3.5" />
                  Objective جدید
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                {newObjectiveTeam === team.id && (
                  <form onSubmit={createObjective} className="flex items-end gap-2 rounded-lg bg-slate-50 p-3">
                    <div className="flex-1">
                      <Label>عنوان Objective</Label>
                      <Input value={newObjTitle} onChange={(e) => setNewObjTitle(e.target.value)} required autoFocus />
                    </div>
                    <Button type="submit" size="sm">
                      ثبت
                    </Button>
                    <Button type="button" size="sm" variant="ghost" onClick={() => setNewObjectiveTeam(null)}>
                      انصراف
                    </Button>
                  </form>
                )}

                {team.objectives.length === 0 && <p className="text-sm text-slate-400">هنوز Objective تعریف نشده است.</p>}

                {team.objectives.map((obj) => (
                  <div key={obj.id} className="rounded-lg border border-slate-100 p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <p className="text-sm font-semibold text-slate-800">{obj.title}</p>
                      <Button size="sm" variant="ghost" onClick={() => setNewKrObjective(obj.id)}>
                        <Plus className="h-3.5 w-3.5" />
                        KR جدید
                      </Button>
                    </div>

                    <div className="space-y-1.5">
                      {obj.keyResults.map((kr) => (
                        <div key={kr.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-slate-50 px-3 py-1.5 text-xs text-slate-600">
                          <span className="font-medium text-slate-700">{kr.title}</span>
                          <span>
                            {METRIC_TYPE_LABELS_FA[kr.metricType]} · شروع: {toPersianDigits(kr.startValue)} · هدف: {toPersianDigits(kr.targetValue)}
                            {kr.unit ? ` ${kr.unit}` : ""} · وزن: {toPersianDigits(kr.weight)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {newKrObjective === obj.id && (
                      <form onSubmit={createKeyResult} className="mt-2 grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-3 sm:grid-cols-6">
                        <div className="col-span-2 sm:col-span-2">
                          <Label>عنوان</Label>
                          <Input value={newKr.title} onChange={(e) => setNewKr((s) => ({ ...s, title: e.target.value }))} required />
                        </div>
                        <div>
                          <Label>نوع</Label>
                          <Select value={newKr.metricType} onChange={(e) => setNewKr((s) => ({ ...s, metricType: e.target.value as MetricType }))}>
                            {METRIC_TYPES.map((m) => (
                              <option key={m} value={m}>
                                {METRIC_TYPE_LABELS_FA[m]}
                              </option>
                            ))}
                          </Select>
                        </div>
                        <div>
                          <Label>شروع</Label>
                          <Input type="number" step="any" value={newKr.startValue} onChange={(e) => setNewKr((s) => ({ ...s, startValue: e.target.value }))} />
                        </div>
                        <div>
                          <Label>هدف</Label>
                          <Input type="number" step="any" value={newKr.targetValue} onChange={(e) => setNewKr((s) => ({ ...s, targetValue: e.target.value }))} />
                        </div>
                        <div>
                          <Label>واحد</Label>
                          <Input value={newKr.unit} onChange={(e) => setNewKr((s) => ({ ...s, unit: e.target.value }))} />
                        </div>
                        <div>
                          <Label>وزن</Label>
                          <Input type="number" step="any" value={newKr.weight} onChange={(e) => setNewKr((s) => ({ ...s, weight: e.target.value }))} />
                        </div>
                        <div className="col-span-2 flex items-end gap-2 sm:col-span-6">
                          <Button type="submit" size="sm">
                            ثبت
                          </Button>
                          <Button type="button" size="sm" variant="ghost" onClick={() => setNewKrObjective(null)}>
                            انصراف
                          </Button>
                        </div>
                      </form>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
