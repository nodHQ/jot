"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { type PostSummary } from "@jot/contracts";
import {
  ArrowUpRight,
  Eye,
  Globe,
  Heart,
  MagnifyingGlass,
  NotePencil,
  Plus,
} from "@phosphor-icons/react";
import { api } from "@/lib/api";
import { usePostCollection } from "@/hooks/use-post-collection";
import { cn, date } from "@/lib/utils";
import {
  liveStatus,
  loadAllMine,
  matches,
  summarize,
  type DashboardStats,
  type Filter,
} from "@/lib/dashboard-stats";
import { useSession } from "@/components/providers";
import { AppShell, Private, Loading } from "@/components/shell";
import {
  EmptyState,
  NotchedCard,
  PageBody,
  SceneHeader,
  SectionHeader,
  StatTile,
  StatusBadge,
  Toolbar,
  ToolbarButton,
} from "@/components/app";
import { Button } from "@/components/ui/button";
import { ErrorMessage, Input } from "@/components/ui/fields";
import { Skeleton } from "@/components/ui/skeleton";
import { PostCard } from "@/components/post-card";
import { raised } from "@/components/app/pill";
import { Critter } from "@/components/world/critters";
import { greetings, pick, rotate, rotationMs, rowLook, standing, tabTitles } from "./flavor";

/** Why a scheduled publish was refused; owner-only, read defensively until contracts carry it. */
const scheduleError = (post: PostSummary) => post.scheduleError;

export default function Dashboard() {
  return (
    <Suspense fallback={<Loading />}>
      <Private>
        <DashboardContent />
      </Private>
    </Suspense>
  );
}

// Each filter wears its status pill's dot.
const filters: { value: Filter; label: string; dot?: string }[] = [
  { value: "all", label: "everything" },
  { value: "live", label: "live", dot: "bg-grass-2" },
  { value: "drafts", label: "drafts", dot: "bg-[#ffb020]" },
  { value: "unlisted", label: "unlisted", dot: "bg-[#7c4ddb]" },
];

function useStats(enabled: boolean) {
  const [state, setState] = useState<{ stats: DashboardStats | null; failed: boolean }>({
    stats: null,
    failed: false,
  });
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    loadAllMine(
      async (offset, limit) =>
        (
          await api<{ posts: PostSummary[] }>(`/posts?scope=mine&offset=${offset}&limit=${limit}`, {
            signal: controller.signal,
          })
        ).posts,
    ).then(
      (posts) => setState({ stats: summarize(posts), failed: false }),
      () => !controller.signal.aborted && setState({ stats: null, failed: true }),
    );
    return () => controller.abort();
  }, [enabled]);
  return state;
}

/** A compact page row with aligned status, reads, and date columns. */
function PageRow({ post }: { post: PostSummary }) {
  const status = liveStatus(post);
  const look = rowLook(post.id);
  const failure = scheduleError(post);
  return (
    <Link
      href={`/editor/${post.id}`}
      aria-label={`Edit ${post.title || "untitled page"}`}
      className="group grid grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-4 px-4 py-3 outline-none transition-colors hover:bg-background focus-visible:bg-sky-soft/60 md:px-5"
    >
      <span
        className="grid size-11 place-items-center rounded-xl shadow-[inset_0_-2px_0_rgba(0,0,0,.05)]"
        style={{ background: look.tint }}
      >
        <Critter
          kind={look.kind}
          className="size-7 transition-transform duration-300 ease-[cubic-bezier(.3,.7,.4,1.6)] group-hover:-translate-y-0.5 group-hover:-rotate-12 group-hover:scale-110 motion-reduce:transform-none"
        />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[15px] font-medium tracking-[-0.01em] transition-colors group-hover:text-sky-deep">
          {post.title || "untitled"}
        </span>
        {(failure || post.scheduledAt) && (
          <span className="mt-1 block text-xs text-muted-foreground">
            {failure
              ? `Schedule failed: ${failure}`
              : `scheduled ${date(post.scheduledAt!).toLowerCase()}`}
          </span>
        )}
      </span>
      <span className="flex items-center gap-2.5">
        <span className="hidden w-20 shrink-0 sm:block">
          <StatusBadge status={status} className="w-full justify-center" />
        </span>
        {
          <span
            title={post.isPublished ? "views" : undefined}
            aria-hidden={!post.isPublished}
            className={cn(
              "hidden w-14 shrink-0 items-center justify-end gap-1 font-mono text-xs text-muted-foreground sm:inline-flex",
              !post.isPublished && "invisible",
            )}
          >
            <Eye weight="bold" aria-hidden="true" className="size-3.5 text-[#1677c9]" />
            {post.isPublished ? (post.views || 0).toLocaleString() : "-"}
            <span className="sr-only">views</span>
          </span>
        }
        <span className="hidden w-24 text-right text-xs text-muted-foreground md:block">
          {date(post.updatedAt).toLowerCase()}
        </span>
        <ArrowUpRight
          weight="bold"
          aria-hidden="true"
          className="size-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-sky-deep motion-reduce:transform-none"
        />
      </span>
    </Link>
  );
}

function DashboardContent() {
  const { user } = useSession();
  const router = useRouter();
  const search = useSearchParams();
  const tab = search.get("tab") === "bookmarks" ? "bookmarks" : "mine";
  const [filter, setFilter] = useState<Filter>("all"),
    [query, setQuery] = useState(""),
    [searched, setSearched] = useState(false);
  // The editor makes the page while it shows its own loading frame, so this opens at once.
  const createStory = () => router.push("/editor/new");
  const term = tab === "mine" ? query.trim() : "";
  const {
    items: posts,
    loading,
    error: loadError,
    hasMore,
    loadMore,
  } = usePostCollection(
    term ? `scope=mine&q=${encodeURIComponent(term)}` : `scope=${tab}`,
    20,
    term ? 250 : 0,
  );
  const { stats, failed } = useStats(tab === "mine");
  useEffect(() => {
    // Older "new page" links point here.
    if (new URLSearchParams(location.search).get("new") === "1") router.replace("/editor/new");
  }, [search]);
  const visible = posts.filter((post) => matches(post, filter));
  // Once the writer searches, keep the search box mounted so typing never loses focus.
  const toolbar = tab === "mine" && (posts.length > 0 || searched);
  const firstName = (user?.name || user?.username || "").split(" ")[0].toLowerCase();
  // Rolled on arrival, then a new one every few seconds, like the tab title. Private renders
  // this only after the session loads in the browser, so no server render can disagree.
  const [hello, setHello] = useState(() => pick(greetings(firstName, new Date()), Math.random()));
  const [roll] = useState(Math.random);
  useEffect(() => {
    const previous = document.title;
    document.title = pick(tabTitles, Math.random());
    const timer = setInterval(() => {
      setHello((current) => rotate(greetings(firstName, new Date()), current, Math.random()));
      document.title = rotate(tabTitles, document.title, Math.random());
    }, rotationMs);
    return () => {
      clearInterval(timer);
      // The next page may have set its own title already; only put back what this replaced.
      if ((tabTitles as readonly string[]).includes(document.title)) document.title = previous;
    };
  }, [firstName]);
  const status =
    tab === "bookmarks"
      ? "pages you saved to come back to."
      : stats
        ? pick(standing(stats), roll)
        : "here's everything you've been writing.";
  const count = `${posts.length}${hasMore ? "+" : ""}`;

  return (
    <AppShell active={tab}>
      <SceneHeader
        title={
          tab === "bookmarks" ? (
            "your bookmarks."
          ) : (
            <span
              key={hello}
              aria-live="off"
              className="inline-block motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-500"
            >
              {hello}
            </span>
          )
        }
        subtitle={status}
        cast={
          tab === "bookmarks"
            ? ["bookmark", "heart", "book", "star"]
            : ["pencil", "plane", "page", "cloud"]
        }
        actions={
          tab === "bookmarks" && (
            <Button variant="secondary" asChild>
              <Link href="/lists">organize reading lists</Link>
            </Button>
          )
        }
      />
      <PageBody>
        {tab === "mine" && (
          <div className="relative -mt-14 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile
              icon={Globe}
              tone="grass"
              label="pages live"
              value={stats?.live}
              failed={failed}
              critter="plane"
            />
            <StatTile
              icon={NotePencil}
              tone="sun"
              label="drafts"
              value={stats?.drafts}
              failed={failed}
              critter="pencil"
            />
            <StatTile
              icon={Eye}
              tone="sky"
              label="views"
              value={stats?.reads}
              failed={failed}
              critter="cloud"
            />
            <StatTile
              icon={Heart}
              tone="rose"
              label="likes"
              value={stats?.likes}
              failed={failed}
              critter="heart"
            />
          </div>
        )}
        {failed && tab === "mine" && (
          <p className="mt-2 text-xs text-muted-foreground">
            couldn&apos;t load your totals right now.
          </p>
        )}
        <div className="mt-6 flex flex-wrap gap-4">
          <Link className="text-primary underline" href="/analytics">
            article analytics
          </Link>
          <Link className="text-primary underline" href="/lists">
            reading lists
          </Link>
          <Link className="text-primary underline" href="/reading">
            reading preferences
          </Link>
        </div>
        <SectionHeader
          className={tab === "mine" ? "mt-12" : "mt-2"}
          title={tab === "bookmarks" ? "saved pages" : "your pages"}
          action={
            <Toolbar aria-label="Sections" className={raised}>
              <ToolbarButton asChild className="group" active={tab === "mine"}>
                <Link href="/dashboard">
                  <Critter
                    kind="pencil"
                    className="!size-6 transition-transform group-hover:-rotate-6 motion-reduce:transform-none"
                  />
                  writing
                </Link>
              </ToolbarButton>
              <ToolbarButton asChild className="group" active={tab === "bookmarks"}>
                <Link href="/dashboard?tab=bookmarks">
                  <Critter
                    kind="bookmark"
                    className="!size-6 transition-transform group-hover:-rotate-6 motion-reduce:transform-none"
                  />
                  bookmarks
                </Link>
              </ToolbarButton>
            </Toolbar>
          }
        />
        {toolbar && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <Toolbar aria-label="Filter pages" className={raised}>
              {filters.map((item) => (
                <ToolbarButton
                  key={item.value}
                  className="group"
                  active={filter === item.value}
                  onClick={() => setFilter(item.value)}
                >
                  <Critter
                    kind={
                      item.value === "all"
                        ? "book"
                        : item.value === "live"
                          ? "plane"
                          : item.value === "drafts"
                            ? "pencil"
                            : "bookmark"
                    }
                    className="!size-6 transition-transform group-hover:-rotate-6 motion-reduce:transform-none"
                  />
                  {item.label}
                  {item.value === "all" && (
                    <span className="font-mono text-[11px] opacity-60">{count}</span>
                  )}
                </ToolbarButton>
              ))}
            </Toolbar>
            <label className="relative w-full sm:w-64">
              <MagnifyingGlass
                weight="bold"
                aria-hidden="true"
                className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <span className="sr-only">Search your pages</span>
              <Input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSearched(true);
                }}
                placeholder="search your pages"
                className={cn(raised, "h-10 rounded-full border-transparent pl-10")}
              />
            </label>
          </div>
        )}
        <div className="mt-5 empty:hidden">
          <ErrorMessage message={loadError} />
        </div>
        <div className="mt-5 empty:hidden">
          {loading && !posts.length && !toolbar ? (
            <div className="grid gap-3">
              {Array.from({ length: 3 }, (_, i) => (
                <Skeleton key={i} className="h-[72px]" />
              ))}
            </div>
          ) : tab === "bookmarks" ? (
            posts.length > 0 && (
              <div className="grid gap-4 lg:grid-cols-2">
                {posts.map((post) => (
                  <PostCard key={post.id} post={post} />
                ))}
              </div>
            )
          ) : (
            toolbar &&
            (visible.length ? (
              <NotchedCard className="p-px">
                <div className="divide-y divide-border">
                  {visible.map((post) => (
                    <PageRow key={post.id} post={post} />
                  ))}
                </div>
              </NotchedCard>
            ) : (
              !loading &&
              (term ? (
                <EmptyState
                  critter="cloud"
                  title="no pages match that search."
                  action={
                    <Button variant="secondary" onClick={() => setQuery("")}>
                      clear search
                    </Button>
                  }
                />
              ) : (
                posts.length > 0 && (
                  <EmptyState
                    critter="cup"
                    title="nothing in this filter yet."
                    action={
                      <Button variant="secondary" onClick={() => setFilter("all")}>
                        show all pages
                      </Button>
                    }
                  />
                )
              ))
            ))
          )}
        </div>
        {(hasMore || loadError) && (
          <div className="py-7 text-center">
            <Button variant="secondary" disabled={loading} onClick={loadMore}>
              {loading ? "loading pages…" : loadError ? "try again" : "load more pages"}
            </Button>
          </div>
        )}
        {!loading && !posts.length && !term && !loadError && (
          <EmptyState
            className="mt-5"
            critter={tab === "bookmarks" ? "bookmark" : "pencil"}
            title={tab === "bookmarks" ? "nothing saved yet." : "your first page starts here."}
            body={tab === "bookmarks" ? "use the bookmark on any page to keep it here." : undefined}
            action={
              tab === "mine" ? (
                <Button onClick={createStory}>
                  <Plus weight="bold" />
                  write something
                </Button>
              ) : (
                <Button variant="secondary" asChild>
                  <Link href="/discover">browse discover</Link>
                </Button>
              )
            }
          />
        )}
      </PageBody>
    </AppShell>
  );
}
