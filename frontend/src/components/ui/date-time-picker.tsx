import * as React from "react";
import { format, isValid, parse } from "date-fns";
import { CalendarIcon, ChevronDown, Clock } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

/** Local calendar date as YYYY-MM-DD */
export function toDateValue(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/** Local date+time as YYYY-MM-DDTHH:mm (datetime-local shape) */
export function toDateTimeValue(date: Date): string {
  return `${toDateValue(date)}T${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function parseDateValue(value?: string | null): Date | undefined {
  if (!value) return undefined;
  const d = parse(value.slice(0, 10), "yyyy-MM-dd", new Date());
  return isValid(d) ? d : undefined;
}

export function parseDateTimeValue(value?: string | null): Date | undefined {
  if (!value) return undefined;
  const match = value.match(
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/
  );
  if (match) {
    const d = new Date(
      Number(match[1]),
      Number(match[2]) - 1,
      Number(match[3]),
      Number(match[4]),
      Number(match[5]),
      Number(match[6] || 0)
    );
    return isValid(d) ? d : undefined;
  }
  const d = new Date(value);
  return isValid(d) ? d : undefined;
}

function TimeColumn({
  label,
  options,
  value,
  onChange,
  disabled,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const listRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const root = listRef.current;
    if (!root) return;
    const active = root.querySelector<HTMLButtonElement>("[data-active=true]");
    if (!active) return;
    root.scrollTop =
      active.offsetTop - root.clientHeight / 2 + active.clientHeight / 2;
  }, [value]);

  return (
    <div className="flex w-[4.5rem] shrink-0 flex-col">
      <p className="mb-1.5 text-center text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <div
        ref={listRef}
        className="h-[252px] overflow-y-auto overscroll-contain rounded-md border border-border bg-background px-0.5 py-0.5 [scrollbar-width:thin]"
      >
        {options.map((option) => {
          const active = option === value;
          return (
            <button
              key={option}
              type="button"
              data-active={active}
              disabled={disabled}
              onClick={() => onChange(option)}
              className={cn(
                "flex h-8 w-full items-center justify-center rounded-sm text-sm tabular-nums transition-colors",
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-foreground/80 hover:bg-accent hover:text-accent-foreground"
              )}
            >
              {option}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function DateTimePanel({
  selected,
  hour,
  minute,
  disabled,
  onPickDay,
  onHour,
  onMinute,
}: {
  selected?: Date;
  hour: string;
  minute: string;
  disabled?: boolean;
  onPickDay: (date: Date | undefined) => void;
  onHour: (value: string) => void;
  onMinute: (value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
      <Calendar
        mode="single"
        selected={selected}
        onSelect={onPickDay}
        disabled={disabled}
        autoFocus
        className="p-2"
      />
      <div className="flex gap-2 border-t border-border px-2 pb-2 pt-3 sm:border-l sm:border-t-0 sm:px-3 sm:pt-2">
        <TimeColumn
          label="Hour"
          options={HOURS}
          value={hour}
          onChange={onHour}
          disabled={disabled}
        />
        <TimeColumn
          label="Min"
          options={MINUTES}
          value={minute}
          onChange={onMinute}
          disabled={disabled}
        />
      </div>
    </div>
  );
}

type SharedProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  id?: string;
};

/** Date-only picker. Value format: YYYY-MM-DD */
export function DatePicker({
  value,
  onChange,
  placeholder = "Pick a date",
  disabled,
  className,
  id,
}: SharedProps) {
  const [open, setOpen] = React.useState(false);
  const selected = parseDateValue(value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          className={cn(
            "h-11 w-full justify-between px-3 text-left font-normal",
            !selected && "text-muted-foreground",
            className
          )}
        >
          <span className="truncate">
            {selected ? format(selected, "dd MMM yyyy") : placeholder}
          </span>
          <CalendarIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-auto p-0 z-[80]"
        align="start"
        side="bottom"
        sideOffset={6}
        collisionPadding={16}
      >
        <Calendar
          mode="single"
          selected={selected}
          onSelect={(date) => {
            if (!date) {
              onChange("");
              return;
            }
            onChange(toDateValue(date));
            setOpen(false);
          }}
          autoFocus
        />
      </PopoverContent>
    </Popover>
  );
}

/**
 * Date + time picker. Value format: YYYY-MM-DDTHH:mm
 * Closed by default. Click the field to expand the calendar in-place
 * (no floating popover, so dialogs don't clip it).
 */
export function DateTimePicker({
  value,
  onChange,
  placeholder = "Pick date & time",
  disabled,
  className,
}: SharedProps) {
  const [open, setOpen] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const selected = parseDateTimeValue(value);
  const hour = selected ? pad2(selected.getHours()) : "10";
  const minute = selected ? pad2(selected.getMinutes()) : "00";

  React.useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const commit = (date: Date, h: string, m: string) => {
    const next = new Date(date);
    next.setHours(Number(h), Number(m), 0, 0);
    onChange(toDateTimeValue(next));
  };

  const onPickDay = (date: Date | undefined) => {
    if (!date) {
      onChange("");
      return;
    }
    commit(date, hour, minute);
  };

  const onHour = (h: string) => {
    commit(selected || new Date(), h, minute);
  };

  const onMinute = (m: string) => {
    commit(selected || new Date(), hour, m);
  };

  return (
    <div
      ref={rootRef}
      className={cn(
        "overflow-hidden rounded-lg border border-input bg-background",
        className
      )}
    >
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
        className={cn(
          "flex h-11 w-full items-center gap-2 px-3 text-left text-sm",
          "hover:bg-accent/40 disabled:cursor-not-allowed disabled:opacity-50",
          open && "border-b border-border"
        )}
      >
        <CalendarIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
        <Clock className="h-4 w-4 shrink-0 text-muted-foreground" />
        <span
          className={cn(
            "min-w-0 flex-1 truncate",
            selected ? "font-medium" : "text-muted-foreground"
          )}
        >
          {selected
            ? format(selected, "EEE, dd MMM yyyy · hh:mm a")
            : placeholder}
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
            open && "rotate-180"
          )}
        />
      </button>
      {open && (
        <>
          <DateTimePanel
            selected={selected}
            hour={hour}
            minute={minute}
            disabled={disabled}
            onPickDay={onPickDay}
            onHour={onHour}
            onMinute={onMinute}
          />
          <div className="border-t border-border px-3 py-2">
            <Button
              type="button"
              size="sm"
              className="w-full"
              onClick={() => setOpen(false)}
            >
              Done
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
