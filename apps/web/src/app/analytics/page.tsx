"use client";
import { useEffect, useState } from "react";
import { DownloadSimple } from "@phosphor-icons/react";
import { api } from "@/lib/api";
import { Page, Private } from "@/components/shell";
import { NotchedCard } from "@/components/app";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
type Report = {
  days: { day: string; views: number; reads: number }[];
  referrals: { source: string; reads: number }[];
  collectionStartedAt: string;
};
export default function Analytics() {
  return (
    <Private>
      <Content />
    </Private>
  );
}
function Content() {
  const [from, setFrom] = useState(new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10)),
    [to, setTo] = useState(new Date().toISOString().slice(0, 10)),
    [data, setData] = useState<Report | null>(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false);
  async function load() {
    setLoading(true);
    setError("");
    try {
      setData(await api<Report>(`/me/analytics?from=${from}&to=${to}`));
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  return (
    <Page>
      <div className="mx-auto max-w-4xl space-y-6">
        <h1 className="font-display text-3xl">your article analytics.</h1>
        <p className="text-sm text-muted-foreground">
          Views count visits. Reads require 30 seconds of visible, active reading. Both exclude your
          visits and count at most once per reader, article and UTC day. Referral statistics below
          count reads.
        </p>
        <form
          className="flex flex-wrap items-end gap-4 rounded-2xl border border-border bg-card p-5 sm:p-6"
          onSubmit={(e) => {
            e.preventDefault();
            void load();
          }}
        >
          <label className="grid min-w-0 basis-full flex-1 gap-2 text-sm sm:basis-40">
            from
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className="grid min-w-0 basis-full flex-1 gap-2 text-sm sm:basis-40">
            to
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
          <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto">
            <Button variant="secondary" disabled={loading}>
              update report
            </Button>
            <Button asChild variant="tertiary">
              <a href={`/api/me/analytics?from=${from}&to=${to}&format=csv`}>
                <DownloadSimple aria-hidden="true" />
                download CSV
              </a>
            </Button>
          </div>
        </form>
        {loading && <p role="status">loading report…</p>}
        {error && <p role="alert">{error}</p>}
        {data && (
          <>
            <p className="text-sm text-muted-foreground">
              Daily collection started {new Date(data.collectionStartedAt).toLocaleDateString()}.
              Earlier total views remain on your dashboard.
            </p>
            <NotchedCard className="overflow-x-auto p-6">
              <table className="w-full text-left text-sm [&_th]:px-3 [&_th]:py-3 [&_td]:px-3 [&_td]:py-4 [&_tr]:border-b [&_tr]:border-border">
                <caption className="sr-only">Daily reading statistics</caption>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Views</th>
                    <th>Reads</th>
                    <th>Read ratio</th>
                  </tr>
                </thead>
                <tbody>
                  {data.days.map((d) => (
                    <tr key={d.day}>
                      <td>{d.day}</td>
                      <td>{d.views}</td>
                      <td>{d.reads}</td>
                      <td>
                        {d.views ? `${Math.round((d.reads / d.views) * 100)}%` : "not available"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!data.days.length && <p>No measurements in this range.</p>}
            </NotchedCard>
            <NotchedCard className="p-6">
              <h2 className="text-xl">where readers came from</h2>
              {data.referrals.map((r) => (
                <p key={r.source}>
                  {r.source}: {r.reads} reads
                </p>
              ))}
              {!data.referrals.length && <p>No referrals measured yet.</p>}
            </NotchedCard>
          </>
        )}
      </div>
    </Page>
  );
}
