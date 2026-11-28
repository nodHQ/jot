"use client";
import { useEffect, useRef, useState } from "react";
import { api, send } from "@/lib/api";
import { useSession } from "@/components/providers";
/** Counts one view per page load once the session is known; the author's own visits are skipped. */
export function ViewBeacon({ postId, authorId }: { postId: string; authorId: string }) {
  const { user, loading } = useSession();
  const sent = useRef(false);
  const [resume, setResume] = useState(0);
  useEffect(() => {
    let active = true;
    setResume(0);
    if (user && user.id !== authorId)
      void api<{ progress: number }>(`/me/history?postId=${postId}`)
        .then((value) => {
          if (active) setResume(value.progress);
        })
        .catch(() => {});
    return () => {
      active = false;
    };
  }, [user?.id, postId, authorId]);
  useEffect(() => {
    if (loading || sent.current) return;
    sent.current = true;
    if (user?.id !== authorId)
      void api(`/posts/${postId}/view`, { method: "POST" }).catch(() => {});
  }, [loading, user, postId, authorId]);
  useEffect(() => {
    if (!user || user.id === authorId) return;
    const record = () => {
      if (document.visibilityState !== "visible") return;
      const max = document.documentElement.scrollHeight - innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 1;
      void api("/me/history", { method: "PUT", body: send({ postId, progress }) }).catch(() => {});
    };
    const timer = setInterval(record, 15000);
    return () => clearInterval(timer);
  }, [user?.id, postId, authorId]);
  useEffect(() => {
    if (loading || user?.id === authorId) return;
    let active = 0,
      last = Date.now(),
      sentRead = false;
    const touch = () => {
      last = Date.now();
    };
    window.addEventListener("scroll", touch, { passive: true });
    window.addEventListener("pointerdown", touch);
    window.addEventListener("keydown", touch);
    const timer = setInterval(() => {
      if (sentRead || document.visibilityState !== "visible" || Date.now() - last > 60000) return;
      active++;
      if (active >= 30) {
        sentRead = true;
        void api(`/posts/${postId}/read`, {
          method: "POST",
          body: send({ activeSeconds: active, referrer: document.referrer }),
        }).catch(() => {
          sentRead = false;
        });
      }
    }, 1000);
    return () => {
      clearInterval(timer);
      window.removeEventListener("scroll", touch);
      window.removeEventListener("pointerdown", touch);
      window.removeEventListener("keydown", touch);
    };
  }, [loading, user?.id, postId, authorId]);
  return resume > 0.02 && resume < 0.98 ? (
    <button
      type="button"
      className="fixed bottom-4 right-4 z-30 rounded-full border border-border bg-card px-5 py-3 text-sm text-foreground shadow-md focus-visible:outline-2 focus-visible:outline-primary"
      onClick={() => {
        window.scrollTo({
          top: resume * Math.max(0, document.documentElement.scrollHeight - innerHeight),
          behavior: "instant",
        });
        setResume(0);
      }}
    >
      resume at {Math.round(resume * 100)}%
    </button>
  ) : null;
}
