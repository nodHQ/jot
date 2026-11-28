"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { DotsThree, GearSix, List, Plus, SignOut, UserCircle } from "@phosphor-icons/react";
import { Fragment, useEffect, useState, type ReactNode } from "react";
import { useSession } from "./providers";
import { Brand } from "./brand/logo";
export { Brand };
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "./ui/sheet";
import { Critter, type CritterKind } from "./world/critters";
import { EmptyState } from "./app/empty-state";
import { Ground } from "./app/ground";
import { ink, raised } from "./app/pill";
import { IconButton } from "./app/toolbar";
import { api } from "@/lib/api";
import { appHref } from "@/lib/app-origin";
import { clearAllDraftRecovery } from "@/lib/draft-recovery";
import { cn } from "@/lib/utils";
import { GITHUB_URL, docLinks } from "@/lib/site";
export function Header({
  tone = "plain",
  reader = false,
  appOrigin,
}: {
  tone?: "sky" | "plain";
  reader?: boolean;
  /** Set on a custom domain, where app pages live on the app origin. */
  appOrigin?: string;
}) {
  const { user, loading } = useSession();
  const [menu, setMenu] = useState(false);
  const app = (path: string) => appHref(path, appOrigin);
  const sky = tone === "sky";
  // Phones get session actions in a sheet.
  const menuActions = loading
    ? []
    : user
      ? [
          { label: "dashboard", href: app("/dashboard") },
          { label: "new page", href: app("/editor/new"), primary: true },
        ]
      : [];
  return (
    <header
      className={cn(
        "z-30 w-full",
        reader
          ? "sticky top-0 bg-background text-foreground [--mark-fill:var(--background)]"
          : sky
            ? "absolute inset-x-0 top-0 text-white [--mark-fill:#fff]"
            : "sticky top-0 border-b border-border bg-white/80 backdrop-blur-md",
      )}
    >
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 md:px-8">
        <Brand
          animate
          href={app("/")}
          className={sky ? "text-white [&_svg]:text-ink" : undefined}
        />
        {!reader && (
          <nav className="flex items-center gap-1">
            {!loading &&
              (user ? (
                <>
                  <Button variant="secondary" size="default" asChild>
                    <Link href={app("/dashboard")}>dashboard</Link>
                  </Button>
                  <Button variant="primary" size="default" asChild className="ml-2">
                    <Link href={app("/editor/new")}>
                      <Plus weight="bold" />
                      new page
                    </Link>
                  </Button>
                </>
              ) : (
                <Link
                  href={app("/login")}
                  className={cn(
                    "inline-flex min-h-11 items-center rounded-full px-2 text-[15px] font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-offset-2",
                    sky
                      ? "text-white focus-visible:ring-white/70 focus-visible:ring-offset-sky"
                      : "text-sky-deep focus-visible:ring-sky/60 focus-visible:ring-offset-white",
                  )}
                >
                  log in
                </Link>
              ))}
            {user && (
              <Sheet open={menu} onOpenChange={setMenu}>
                <SheetTrigger asChild>
                  <IconButton label="Open menu" className="ml-2 md:hidden">
                    <List weight="bold" />
                  </IconButton>
                </SheetTrigger>
                <SheetContent side="right" className="w-72 gap-0 px-3 pb-5 pt-5">
                  <SheetTitle className="sr-only">Menu</SheetTitle>
                  <Brand href={app("/")} className="px-2" />
                  {menuActions.length > 0 && (
                    <div className="mt-6 grid gap-2 px-1">
                      {menuActions.map((item) => (
                        <Button
                          key={item.label}
                          variant={"primary" in item && item.primary ? "primary" : "secondary"}
                          asChild
                        >
                          <Link href={item.href} onClick={() => setMenu(false)}>
                            {item.label}
                          </Link>
                        </Button>
                      ))}
                    </div>
                  )}
                </SheetContent>
              </Sheet>
            )}
          </nav>
        )}
      </div>
    </header>
  );
}
const footerColumns = [
  {
    title: "resources",
    links: [
      { label: "github", href: GITHUB_URL },
      { label: "contributing", href: docLinks.contributing },
    ],
  },
  {
    title: "legal",
    links: [
      { label: "privacy", href: "/privacy" },
      { label: "terms", href: "/terms" },
      { label: "MIT license", href: docLinks.license },
      { label: "security", href: docLinks.security },
    ],
  },
];
export function Footer({ appOrigin }: { appOrigin?: string }) {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-[1.6fr_repeat(2,1fr)] md:px-8">
        <div className="space-y-3">
          <Brand href={appHref("/", appOrigin)} />
          <p className="text-sm text-muted-foreground">
            questions?{" "}
            <a
              href={`${GITHUB_URL}/issues`}
              className="text-foreground underline underline-offset-4 hover:text-sky-deep"
            >
              open an issue
            </a>
            .
          </p>
        </div>
        {footerColumns.map((column) => (
          <div key={column.title}>
            <p className="mb-4 text-[15px] text-foreground">{column.title}</p>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              {column.links.map((item) => (
                <li key={item.label}>
                  {item.href.startsWith("http") ? (
                    <a href={item.href} className="transition-colors hover:text-foreground">
                      {item.label}
                    </a>
                  ) : (
                    <Link
                      href={appHref(item.href, appOrigin)}
                      className="transition-colors hover:text-foreground"
                    >
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </footer>
  );
}
export function Page({ children, tone }: { children: ReactNode; tone?: "sky" | "plain" }) {
  return (
    <>
      <Header tone={tone} />
      <main className="mx-auto min-h-[70vh] max-w-7xl px-4 py-12 md:px-8">{children}</main>
      <Footer />
    </>
  );
}
export function Private({ children }: { children: ReactNode }) {
  const { user, loading, authError } = useSession();
  const router = useRouter();
  const path = usePathname();
  useEffect(() => {
    if (!loading && !user && !authError) router.replace(`/login?next=${encodeURIComponent(path)}`);
  }, [loading, user, authError, path, router]);
  if (loading)
    return (
      <Page>
        <Loading />
      </Page>
    );
  if (authError && !user)
    return (
      <Page>
        <EmptyState
          critter="plane"
          title="can't reach jot right now."
          body={authError}
          action={<Button onClick={() => location.reload()}>retry connection</Button>}
          className="mx-auto max-w-xl"
        />
      </Page>
    );
  if (!user)
    return (
      <Page>
        <Loading />
      </Page>
    );
  return <Fragment key={user.id}>{children}</Fragment>;
}
const appNav = [
  {
    name: "your writing",
    value: "mine",
    critter: "pencil",
    href: "/dashboard",
    color: ink.sun,
  },
  {
    name: "bookmarks",
    value: "bookmarks",
    critter: "bookmark",
    href: "/dashboard?tab=bookmarks",
    color: ink.violet,
  },
  { name: "discover", value: "discover", critter: "book", href: "/discover", color: ink.sky },
  { name: "settings", value: "settings", critter: "cup", href: "/settings", color: ink.grass },
] as const;
type AppSection = (typeof appNav)[number]["value"];
// Each section has its own little scene on the sidebar hill: one critter hopping, one drifting over.
const hillScenes: Record<AppSection, { hops: CritterKind; drifts: CritterKind }> = {
  mine: { hops: "pencil", drifts: "plane" },
  bookmarks: { hops: "bookmark", drifts: "heart" },
  discover: { hops: "book", drifts: "plane" },
  settings: { hops: "cup", drifts: "cloud" },
};
function AppNav({ active, onNavigate }: { active: AppSection; onNavigate?: () => void }) {
  const { user } = useSession();
  const [logoutError, setLogoutError] = useState("");
  async function logout() {
    setLogoutError("");
    try {
      await api("/auth/logout", { method: "POST" });
      clearAllDraftRecovery();
      // A full load drops every bit of signed-in state; a client push would race the private-page redirect to login.
      location.replace("/");
    } catch {
      setLogoutError("couldn't log out. please try again.");
    }
  }
  return (
    <div className="relative flex h-full flex-col overflow-hidden px-3 pb-4 pt-5">
      <Brand className="px-2" />
      <Button asChild className="mx-1 mt-6">
        <Link href="/editor/new" onClick={onNavigate}>
          <Plus weight="bold" />
          new page
        </Link>
      </Button>
      <nav aria-label="App" className="mt-6 grid gap-1">
        {appNav.map((item) => {
          const on = item.value === active;
          return (
            <Link
              key={item.value}
              href={item.href}
              onClick={onNavigate}
              aria-current={on ? "page" : undefined}
              className={cn(
                "group relative flex items-center gap-3 rounded-xl p-2 text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-sky/50",
                on
                  ? "bg-white text-ink shadow-[0_0_0_1px_var(--border),0_2px_0_var(--border)]"
                  : "text-muted-foreground hover:bg-white/70 hover:text-foreground",
              )}
            >
              <span
                className={cn(
                  "grid size-10 shrink-0 place-items-center rounded-xl bg-white",
                  raised,
                )}
              >
                <Critter
                  kind={item.critter}
                  className="size-7 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:-rotate-6 motion-reduce:transform-none"
                />
              </span>
              {item.name}
            </Link>
          );
        })}
      </nav>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-24">
        <Ground className="h-full" />
        <Critter
          kind={hillScenes[active].drifts}
          blinkDelay={-1.5}
          className="absolute bottom-[64px] left-[10%] size-7 animate-[fly-off_9s_ease-in-out_-3s_infinite] motion-reduce:animate-none"
        />
        <Critter
          kind={hillScenes[active].hops}
          className="absolute bottom-[58px] right-[18%] size-9 animate-[hop_2.6s_ease-in-out_infinite] motion-reduce:animate-none"
        />
      </div>
      {logoutError && (
        <p
          role="alert"
          className="absolute inset-x-3 bottom-17 z-10 rounded-xl border border-destructive/25 bg-white p-2.5 text-xs text-destructive"
        >
          {logoutError}
        </p>
      )}
      {user && (
        <DropdownMenu>
          <DropdownMenuTrigger className="absolute inset-x-3 bottom-4 z-10 flex cursor-pointer items-center gap-2.5 rounded-full bg-white py-1.5 pl-1.5 pr-3 text-left text-sm shadow-[0_3px_0_rgba(0,60,20,.25)] outline-none focus-visible:ring-3 focus-visible:ring-sky/50">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-sun font-display text-xs font-bold text-ink">
              {(user.name || user.username).charAt(0).toUpperCase()}
            </span>
            <span className="min-w-0 flex-1 truncate">@{user.username}</span>
            <DotsThree weight="bold" className="size-4 text-muted-foreground" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" side="top" className="w-56">
            <DropdownMenuItem asChild>
              <Link href={`/@${encodeURIComponent(user.username)}`}>
                <UserCircle weight="bold" />
                your public page
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/settings">
                <GearSix weight="bold" />
                settings
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={logout}>
              <SignOut weight="bold" />
              log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}
/** The signed-in frame: a sidebar on desktop, a top bar with a menu sheet on phones. */
export function AppShell({ active, children }: { active: AppSection; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-svh md:grid md:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-svh border-r border-border bg-white md:block">
        <AppNav active={active} />
      </aside>
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-border bg-white/85 px-4 py-2.5 backdrop-blur-md md:hidden">
        <Brand />
        <div className="flex items-center gap-2">
          <IconButton label="New page" asChild>
            <Link href="/editor/new">
              <Plus weight="bold" />
            </Link>
          </IconButton>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <IconButton label="Open menu">
                <List weight="bold" />
              </IconButton>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <AppNav active={active} onNavigate={() => setOpen(false)} />
            </SheetContent>
          </Sheet>
        </div>
      </header>
      <main className="min-w-0">{children}</main>
    </div>
  );
}
export function Loading() {
  return (
    <div
      role="status"
      className="grid place-items-center gap-3 py-20 text-sm text-muted-foreground"
    >
      <Critter
        kind="page"
        className="size-10 animate-[hop_1.2s_ease-in-out_infinite] motion-reduce:animate-none"
      />
      loading your next good read…
    </div>
  );
}
