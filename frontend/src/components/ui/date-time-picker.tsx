import * as React from "react";
import { format, isValid, parse } from "date-fns";
import { CalendarIcon, Clock } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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
  // Prefer local parse of YYYY-MM-DDTHH:mm (avoids UTC shift from Date ISO parse)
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
    <Popover open={open} onOpenChange={setOpen} modal>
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
        className="w-auto p-0 z-[100]"
        align="start"
        sideOffset={6}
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

/** Date + time picker. Value format: YYYY-MM-DDTHH:mm */
export function DateTimePicker({
  value,
  onChange,
  placeholder = "Pick date & time",
  disabled,
  className,
  id,
}: SharedProps) {
  const [open, setOpen] = React.useState(false);
  const selected = parseDateTimeValue(value);

  const hour = selected ? pad2(selected.getHours()) : "10";
  const minute = selected ? pad2(selected.getMinutes()) : "00";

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
    const base = selected || new Date();
    commit(base, h, minute);
  };

  const onMinute = (m: string) => {
    const base = selected || new Date();
    commit(base, hour, m);
  };

  return (
    <Popover open={open} onOpenChange={setOpen} modal>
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
            {selected
              ? format(selected, "dd MMM yyyy · hh:mm a")
              : placeholder}
          </span>
          <span className="ml-2 flex shrink-0 items-center gap-1 opacity-50">
            <CalendarIcon className="h-4 w-4" />
            <Clock className="h-4 w-4" />
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-auto p-0 z-[100]"
        align="start"
        sideOffset={6}
      >
        <Calendar
          mode="single"
          selected={selected}
          onSelect={onPickDay}
          autoFocus
        />
        <div className="flex items-center gap-2 border-t border-border px-3 py-3">
          <Clock className="h-4 w-4 shrink-0 text-muted-foreground" />
          <Select value={hour} onValueChange={onHour} disabled={disabled}>
            <SelectTrigger className="h-9 w-[4.5rem]">
              <SelectValue placeholder="HH" />
            </SelectTrigger>
            <SelectContent className="max-h-56 z-[110]">
              {HOURS.map((h) => (
                <SelectItem key={h} value={h}>
                  {h}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="text-muted-foreground">:</span>
          <Select value={minute} onValueChange={onMinute} disabled={disabled}>
            <SelectTrigger className="h-9 w-[4.5rem]">
              <SelectValue placeholder="MM" />
            </SelectTrigger>
            <SelectContent className="max-h-56 z-[110]">
              {MINUTES.map((m) => (
                <SelectItem key={m} value={m}>
                  {m}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="ml-auto text-xs text-muted-foreground">
            24h local
          </span>
        </div>
        <div className="border-t border-border px-3 py-2">
          <Button
            type="button"
            size="sm"
            className="w-full"
            disabled={!selected}
            onClick={() => setOpen(false)}
          >
            Done
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
