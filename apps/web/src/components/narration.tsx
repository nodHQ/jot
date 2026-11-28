"use client";
import { useEffect, useRef, useState } from "react";
import { preferredVoice, narrationChunks } from "@/lib/narration-voices";
import { Headphones } from "@phosphor-icons/react";
import { api } from "@/lib/api";
import { Button } from "./ui/button";
export function Narration({ postId, text }: { postId: string; text: string }) {
  const [url, setUrl] = useState(""),
    [status, setStatus] = useState(""),
    [busy, setBusy] = useState(false),
    [speaking, setSpeaking] = useState(false),
    [paused, setPaused] = useState(false),
    [rate, setRate] = useState(1);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceURI, setVoiceURI] = useState("");
  useEffect(() => {
    if (typeof speechSynthesis === "undefined") return;
    const load = () => {
      const available = speechSynthesis.getVoices();
      setVoices(available);
      setVoiceURI((current) =>
        available.some((v) => v.voiceURI === current)
          ? current
          : preferredVoice(available)?.voiceURI || "",
      );
    };
    load();
    speechSynthesis.addEventListener("voiceschanged", load);
    return () => speechSynthesis.removeEventListener("voiceschanged", load);
  }, []);
  const generation = useRef(0),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null),
    audio = useRef<HTMLAudioElement>(null);
  const utterances = useRef<SpeechSynthesisUtterance[]>([]);
  function stop() {
    generation.current++;
    if (timer.current) clearTimeout(timer.current);
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    utterances.current = [];
    setSpeaking(false);
    setPaused(false);
    setBusy(false);
  }
  useEffect(
    () => () => {
      generation.current++;
      if (timer.current) clearTimeout(timer.current);
      if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    },
    [postId],
  );
  function device() {
    stop();
    setUrl("");
    if (typeof speechSynthesis === "undefined") {
      setStatus("This browser does not support device narration.");
      return;
    }
    setStatus("Device narration uses your browser's voices. Downloading audio is unavailable.");
    setSpeaking(true);
    const parts = narrationChunks(text);
    const voice = voices.find((v) => v.voiceURI === voiceURI) ?? preferredVoice(voices);
    const current = generation.current;
    function next(index: number) {
      if (current !== generation.current) return;
      if (index >= parts.length) {
        setSpeaking(false);
        return;
      }
      const speech = new SpeechSynthesisUtterance(parts[index]);
      speech.rate = rate;
      if (voice) {
        speech.voice = voice;
        speech.lang = voice.lang;
      }
      speech.onend = () => next(index + 1);
      speech.onerror = () => {
        if (current !== generation.current) return;
        setSpeaking(false);
        setStatus("Device narration stopped. Try again or choose another browser voice.");
      };
      utterances.current = [speech];
      speechSynthesis.speak(speech);
    }
    next(0);
  }
  async function generate() {
    stop();
    setBusy(true);
    setStatus("preparing narration…");
    const current = generation.current;
    let polls = 0;
    const check = async () => {
      try {
        const data = await api<{ status: string; url?: string; reason?: string }>(
          `/posts/${postId}/narration`,
          { method: "POST" },
        );
        if (current !== generation.current) return;
        if (data.status === "completed" && data.url) {
          setUrl(data.url);
          setStatus("");
          setBusy(false);
        } else if (data.status === "pending" && polls++ < 90) {
          timer.current = setTimeout(() => void check(), 4000);
        } else {
          setBusy(false);
          setStatus(data.reason || "Server narration is unavailable. Use device narration below.");
        }
      } catch (e) {
        if (current === generation.current) {
          setBusy(false);
          setStatus(e instanceof Error ? e.message : "Narration unavailable");
        }
      }
    };
    await check();
  }
  return (
    <section
      aria-label="Listen to article"
      className="mx-auto my-8 max-w-2xl space-y-4 rounded-2xl border border-border bg-card p-5 font-sans sm:p-6"
    >
      <div className="flex items-start gap-3">
        <Headphones aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
        <div className="space-y-1">
          <h2 className="text-base font-medium">a moment to listen.</h2>
          <p className="text-sm leading-6 text-muted-foreground">
            Listen at your own pace, with a voice you enjoy.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        <Button variant="primary" disabled={busy} onClick={() => void generate()}>
          {busy ? "preparing…" : "listen to article"}
        </Button>
        <Button variant="tertiary" onClick={device}>
          use device voice
        </Button>
        <label className="flex items-center gap-2 text-sm">
          speed
          <select
            aria-label="Playback speed"
            className="h-10 rounded-lg border border-border bg-background px-3 text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            value={rate}
            onChange={(e) => {
              const n = Number(e.target.value);
              setRate(n);
              if (audio.current) audio.current.playbackRate = n;
            }}
          >
            {[0.75, 1, 1.25, 1.5, 2].map((n) => (
              <option key={n} value={n}>
                {n}×
              </option>
            ))}
          </select>
        </label>
        {(speaking || busy) && (
          <Button variant="tertiary" onClick={stop}>
            stop
          </Button>
        )}
        {speaking && (
          <Button
            variant="tertiary"
            onClick={() => {
              if (paused) speechSynthesis.resume();
              else speechSynthesis.pause();
              setPaused(!paused);
            }}
          >
            {paused ? "resume" : "pause"}
          </Button>
        )}
      </div>
      <label className="grid gap-2 text-sm">
        device voice
        <select
          aria-label="Device narration voice"
          value={voiceURI}
          disabled={speaking || !voices.length}
          onChange={(event) => setVoiceURI(event.target.value)}
          className="h-11 w-full min-w-0 rounded-xl border border-border bg-background px-3 text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"
        >
          {!voices.length && <option value="">voices available on your device</option>}
          {voices.map((voice) => (
            <option key={voice.voiceURI} value={voice.voiceURI}>
              {voice.name} · {voice.lang}
            </option>
          ))}
        </select>
        <span className="text-xs leading-5 text-muted-foreground">
          A female voice is selected when available. Device voices vary; stop playback to change
          voices.
        </span>
      </label>
      {status && (
        <p role="status" className="mt-2 text-sm text-muted-foreground">
          {status}
        </p>
      )}
      {url && (
        <div className="mt-3 space-y-2">
          <audio
            ref={audio}
            controls
            src={url}
            className="w-full"
            onLoadedMetadata={() => {
              if (audio.current) audio.current.playbackRate = rate;
            }}
          />
          <a href={url} download="article.mp3" className="text-sm text-primary underline">
            download audio
          </a>
        </div>
      )}
    </section>
  );
}
