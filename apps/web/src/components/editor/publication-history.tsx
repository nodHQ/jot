"use client";
import { DraftHistory } from "./draft-history";
import { Trash } from "@phosphor-icons/react";
import { cn, date } from "@/lib/utils";
import { Button } from "../ui/button";
import { Skeleton } from "../ui/skeleton";
import { Critter } from "../world/critters";
import { useEditorController } from "./editor-controller";
export function PublicationHistory() {
  const {
    post,
    publicationChanged,
    busy,
    uploads,
    revisionLoading,
    revisionError,
    loadPublicationHistory,
    revisions,
    restoreRevision,
    deletePost,
  } = useEditorController();
  const disabled = busy || uploads > 0;
  return (
    <section aria-label="History" className="space-y-5">
      <DraftHistory />
      <h3 className="text-sm font-medium">published editions</h3>
      {revisionLoading ? (
        <div role="status" className="space-y-2">
          <span className="sr-only">loading editions</span>
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
      ) : revisionError ? (
        <div>
          <p role="alert" className="text-sm text-destructive">
            {revisionError}
          </p>
          <Button variant="secondary" size="sm" onClick={() => void loadPublicationHistory()}>
            retry history
          </Button>
        </div>
      ) : !revisions.length ? (
        <div className="flex gap-2.5 rounded-xl bg-background p-3 text-sm leading-6 text-muted-foreground">
          <Critter kind="book" className="size-6 shrink-0" />
          publish once and every edition is kept here.
        </div>
      ) : (
        <ol className="relative ml-1 space-y-5 before:absolute before:bottom-4 before:left-[5px] before:top-2 before:w-px before:bg-border">
          {revisions.map((revision, i) => (
            <li key={revision.id} className="group/edition relative pl-6">
              <span
                aria-hidden="true"
                className={cn(
                  "absolute left-0 top-1 size-3 rounded-full border-2 border-white ring-1",
                  i === 0 ? "bg-grass-2 ring-grass-2" : "bg-white ring-border",
                )}
              />
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium">edition {revision.number}</span>
                {i === 0 && post.published ? (
                  <span className="inline-flex h-8 items-center text-xs text-muted-foreground">
                    Live edition
                  </span>
                ) : (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={disabled}
                    className="opacity-0 transition-opacity group-hover/edition:opacity-100 group-focus-within/edition:opacity-100 [@media(hover:none)]:opacity-100 motion-reduce:transition-none"
                    aria-label={`Restore edition ${revision.number} into the draft`}
                    onClick={() => restoreRevision(revision.id)}
                  >
                    restore
                  </Button>
                )}
              </div>
              {i === 0 && post.published && publicationChanged && (
                <div className="mt-2">
                  <Button
                    variant="tertiary"
                    size="sm"
                    disabled={disabled}
                    className="text-muted-foreground opacity-0 transition-opacity group-hover/edition:opacity-100 group-focus-within/edition:opacity-100 [@media(hover:none)]:opacity-100 motion-reduce:transition-none"
                    onClick={() => restoreRevision(revision.id)}
                  >
                    Revert draft to live
                  </Button>
                </div>
              )}
              <time
                dateTime={revision.createdAt}
                className="mt-1 block text-xs text-muted-foreground"
              >
                {date(revision.createdAt)}
              </time>
              <p
                title={revision.title || "untitled"}
                className="mt-1 truncate text-xs text-muted-foreground"
              >
                {revision.title || "untitled"}
              </p>
            </li>
          ))}
        </ol>
      )}
      <div className="border-t border-dashed border-border pt-5">
        <Button
          variant="tertiary"
          size="sm"
          className="text-destructive hover:bg-destructive/10"
          disabled={disabled}
          onClick={deletePost}
        >
          <Trash weight="bold" />
          delete this page
        </Button>
        <p className="mt-1 px-3.5 text-xs text-muted-foreground">
          removes the draft and every edition. this can&apos;t be undone.
        </p>
      </div>
    </section>
  );
}
