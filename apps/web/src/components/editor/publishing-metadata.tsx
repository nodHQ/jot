"use client";
import { useEditorController } from "./editor-controller";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
export function PublishingMetadata() {
  const { snapshot, updateDraft, busy } = useEditorController();
  return (
    <details className="space-y-3 rounded-xl border border-border p-3">
      <summary className="cursor-pointer text-sm font-medium">search, sharing and footer</summary>
      {(
        [
          ["seoTitle", "Search title", 200],
          ["seoDescription", "Search description", 500],
          ["socialTitle", "Social preview title", 200],
          ["socialDescription", "Social preview description", 500],
          ["canonicalUrl", "Original source URL", 2000],
        ] as const
      ).map(([key, label, max]) => (
        <label key={key} className="block space-y-1 text-xs">
          {label}
          <Input
            disabled={busy}
            value={snapshot[key] || ""}
            maxLength={max}
            type={key === "canonicalUrl" ? "url" : "text"}
            onChange={(e) => updateDraft({ [key]: e.target.value })}
          />
        </label>
      ))}
      <label className="block text-xs">
        Content license
        <select
          disabled={busy}
          className="mt-1 w-full rounded-lg border border-border bg-card p-2"
          value={snapshot.license || ""}
          onChange={(e) => updateDraft({ license: e.target.value })}
        >
          <option value="">default</option>
          <option value="all-rights-reserved">all rights reserved</option>
          <option value="CC-BY-4.0">CC BY 4.0</option>
          <option value="CC-BY-SA-4.0">CC BY-SA 4.0</option>
          <option value="CC0-1.0">CC0 1.0</option>
        </select>
      </label>
      <label className="block text-xs">
        Custom footer
        <Textarea
          disabled={busy}
          maxLength={4000}
          value={snapshot.footer || ""}
          onChange={(e) => updateDraft({ footer: e.target.value })}
        />
      </label>
      <label className="flex gap-2 text-xs">
        <input
          disabled={busy}
          type="checkbox"
          checked={!!snapshot.hideSubscribe}
          onChange={(e) => updateDraft({ hideSubscribe: e.target.checked })}
        />
        hide email subscribe prompt
      </label>
      <p className="text-xs text-muted-foreground">
        Changes become visible when you publish the draft.
      </p>
    </details>
  );
}
