"use client";

import { FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { toRelativeJalali } from "@/lib/jalali";
import { ROLE_LABELS_FA, type Role } from "@/lib/constants";
import { MessageSquare } from "lucide-react";

interface CommentDTO {
  id: string;
  body: string;
  createdAt: string;
  userName: string;
  userRole: string;
}

export function CommentThread({ objectiveId, initialComments, canComment }: { objectiveId: string; initialComments: CommentDTO[]; canComment: boolean }) {
  const [comments, setComments] = useState(initialComments);
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(initialComments.length > 0);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setSubmitting(true);
    setError(null);

    const res = await fetch("/api/comments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ objectiveId, body }),
    });
    const data = await res.json();
    setSubmitting(false);

    if (!res.ok) {
      setError(data.error ?? "خطا در ثبت کامنت.");
      return;
    }

    setComments((prev) => [...prev, data]);
    setBody("");
  }

  return (
    <div className="mt-3 border-t border-slate-100 pt-3">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-indigo-600"
      >
        <MessageSquare className="h-3.5 w-3.5" />
        کامنت‌ها ({comments.length})
      </button>

      {open && (
        <div className="mt-2 space-y-2">
          {comments.map((c) => (
            <div key={c.id} className="rounded-lg bg-slate-50 px-3 py-2 text-sm">
              <div className="mb-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                <span className="font-medium text-slate-700">{c.userName}</span>
                <span>({ROLE_LABELS_FA[c.userRole as Role]})</span>
                <span>•</span>
                <span>{toRelativeJalali(c.createdAt)}</span>
              </div>
              <p className="text-slate-700">{c.body}</p>
            </div>
          ))}

          {canComment && (
            <form onSubmit={handleSubmit} className="flex items-start gap-2">
              <Textarea
                rows={2}
                placeholder="نظر خود را بنویسید..."
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="text-sm"
              />
              <Button type="submit" size="sm" disabled={submitting || !body.trim()}>
                ارسال
              </Button>
            </form>
          )}
          {error && <p className="text-xs text-red-600">{error}</p>}
        </div>
      )}
    </div>
  );
}
