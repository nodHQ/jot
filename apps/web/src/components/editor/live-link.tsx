"use client";
import { useEffect, useState } from "react";
import { ArrowUpRight, ClipboardText, Check } from "@phosphor-icons/react";
import { Button } from "../ui/button";
export function LiveLink({ path, unlisted }: { path: string; unlisted: boolean }) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [url, setUrl] = useState(path);
  useEffect(() => {
    setUrl(new URL(path, location.origin).href);
    setCopied(false);
    setError("");
  }, [path]);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <div className="mb-3 min-w-0">
      <p className="mb-2 text-xs font-medium text-muted-foreground">
        {unlisted ? "Unlisted link" : "Public link"}
      </p>
      <p className="select-all break-all rounded-xl border border-[#dedede] bg-white p-3.5 font-mono text-sm leading-6 text-foreground">
        {url}
      </p>
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="secondary" asChild>
          <a href={path} target="_blank" rel="noopener noreferrer">
            Open page <ArrowUpRight />
          </a>
        </Button>
        <Button
          variant="primary"
          aria-label={copied ? "Link copied" : "Copy live page link"}
          title={copied ? "Copied" : "Copy link"}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(new URL(path, location.origin).href);
              setCopied(true);
              setError("");
            } catch {
              setError("Could not copy. Select the address above and copy it manually.");
            }
          }}
        >
          {copied ? <Check /> : <ClipboardText />}
          {copied ? "Copied" : "Copy link"}
        </Button>
      </div>
      <span role="status" className="sr-only">
        {copied ? "Link copied" : ""}
      </span>
      {error && (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
