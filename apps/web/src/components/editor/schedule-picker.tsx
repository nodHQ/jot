"use client";
import { useState } from "react";
import { CalendarBlank, CaretLeft, CaretRight } from "@phosphor-icons/react";
import { Button } from "../ui/button";
import { Input, Select } from "../ui/fields";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from "../ui/dialog";

const pad = (n: number) => String(n).padStart(2, "0");
export function localDate(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
export function SchedulePicker({
  value,
  onChange,
  disabled,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  error: string;
}) {
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState("");
  const [time, setTime] = useState("09:00");
  const [month, setMonth] = useState(() => new Date());
  const today = new Date();
  const max = new Date();
  max.setFullYear(max.getFullYear() + 1);
  const start = new Date(month.getFullYear(), month.getMonth(), 1);
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  function changeOpen(next: boolean) {
    if (next) {
      const initial = value ? new Date(value) : new Date(Date.now() + 60 * 60_000);
      setDay(localDate(initial));
      setTime(`${pad(initial.getHours())}:${pad(initial.getMinutes())}`);
      setMonth(new Date(initial.getFullYear(), initial.getMonth(), 1));
    }
    setOpen(next);
  }
  const label = value
    ? new Date(value).toLocaleString("en", {
        dateStyle: "medium",
        timeStyle: "short",
        hour12: true,
      })
    : "Choose date and time";
  return (
    <div className="space-y-2 px-3.5 py-3">
      <p className="text-sm font-medium">Publish at</p>
      <Dialog open={open} onOpenChange={changeOpen}>
        <DialogTrigger asChild>
          <Button
            id="schedule-at"
            type="button"
            variant="secondary"
            disabled={disabled}
            className="h-auto min-h-11 w-full justify-start whitespace-normal px-3 py-2 text-left leading-5"
            aria-invalid={!!error || undefined}
            aria-describedby={error ? "schedule-at-hint" : "schedule-zone"}
          >
            <CalendarBlank weight="bold" />
            <span>{label}</span>
          </Button>
        </DialogTrigger>
        <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-sm">
          <DialogTitle>Choose publish time</DialogTitle>
          <DialogDescription>Choose a date and time in {zone}.</DialogDescription>
          <div className="flex items-center justify-between">
            <Button
              type="button"
              variant="tertiary"
              size="icon"
              aria-label="Previous month"
              disabled={start <= new Date(today.getFullYear(), today.getMonth(), 1)}
              onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
            >
              <CaretLeft />
            </Button>
            <p aria-live="polite" className="text-sm font-medium">
              {month.toLocaleString("en", { month: "long", year: "numeric" })}
            </p>
            <Button
              type="button"
              variant="tertiary"
              size="icon"
              aria-label="Next month"
              disabled={start >= new Date(max.getFullYear(), max.getMonth(), 1)}
              onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
            >
              <CaretRight />
            </Button>
          </div>
          <div className="grid grid-cols-7 gap-1" role="group" aria-label="Choose date">
            {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
              <span key={d} className="py-1 text-center text-xs text-muted-foreground">
                {d}
              </span>
            ))}
            {Array.from({ length: start.getDay() }, (_, i) => (
              <span key={`blank-${i}`} />
            ))}
            {Array.from({ length: count }, (_, i) => {
              const date = new Date(month.getFullYear(), month.getMonth(), i + 1);
              const key = localDate(date);
              return (
                <Button
                  key={key}
                  type="button"
                  variant={day === key ? "primary" : "tertiary"}
                  className="h-9 w-full px-0"
                  aria-label={date.toLocaleDateString("en", { dateStyle: "full" })}
                  aria-pressed={day === key}
                  disabled={key < localDate(today) || key > localDate(max)}
                  onClick={() => setDay(key)}
                >
                  {i + 1}
                </Button>
              );
            })}
          </div>
          <div className="grid grid-cols-3 gap-3 border-t pt-4">
            <label className="grid gap-2 text-sm">
              Hour
              <Select
                aria-label="Publish hour"
                value={pad(Number(time.split(":")[0]) % 12 || 12)}
                onChange={(e) =>
                  setTime(
                    `${pad((Number(e.target.value) % 12) + (Number(time.split(":")[0]) >= 12 ? 12 : 0))}:${time.split(":")[1]}`,
                  )
                }
              >
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i} value={pad(i + 1)}>
                    {pad(i + 1)}
                  </option>
                ))}
              </Select>
            </label>
            <label className="grid gap-2 text-sm">
              Minute
              <Input
                type="number"
                min={0}
                max={59}
                step={1}
                inputMode="numeric"
                aria-label="Publish minute"
                className="h-10 px-3"
                value={time.split(":")[1]}
                onInput={(e) => {
                  const minute = e.currentTarget.value;
                  if (minute === "" || (/^\d{1,2}$/.test(minute) && Number(minute) <= 59)) {
                    setTime(`${time.split(":")[0]}:${minute}`);
                  }
                }}
                onBlur={() => {
                  if (time.split(":")[1] !== "") {
                    setTime(`${time.split(":")[0]}:${pad(Number(time.split(":")[1]))}`);
                  }
                }}
              />
            </label>
            <label className="grid gap-2 text-sm">
              AM / PM
              <Select
                aria-label="Publish period"
                value={Number(time.split(":")[0]) >= 12 ? "PM" : "AM"}
                onChange={(e) =>
                  setTime(
                    `${pad((Number(time.split(":")[0]) % 12) + (e.target.value === "PM" ? 12 : 0))}:${time.split(":")[1]}`,
                  )
                }
              >
                <option value="AM">AM</option>
                <option value="PM">PM</option>
              </Select>
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button type="button" variant="secondary">
                Cancel
              </Button>
            </DialogClose>
            <Button
              type="button"
              disabled={!day || time.split(":")[1] === ""}
              onClick={() => {
                onChange(`${day}T${time.split(":")[0]}:${pad(Number(time.split(":")[1]))}`);
                setOpen(false);
              }}
            >
              Use this time
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <p id="schedule-zone" className="break-words text-xs text-muted-foreground">
        Time zone: {zone}
      </p>
      {error && (
        <p id="schedule-at-hint" role="alert" className="text-xs leading-5 text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
