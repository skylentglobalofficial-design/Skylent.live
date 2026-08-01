/**
 * Title-case a person name from Google / free text.
 * "satvik srivastava" → "Satvik Srivastava"
 * "mary-jane o'brien" → "Mary-Jane O'Brien"
 */
export function formatPersonName(fullName?: string | null) {
  const raw = String(fullName || "").trim().replace(/\s+/g, " ");
  if (!raw) return "";

  return raw
    .split(" ")
    .map((word) =>
      word
        .split("-")
        .map((part) => {
          if (!part) return part;
          // Preserve simple O'Brien style apostrophes
          if (part.includes("'")) {
            return part
              .split("'")
              .map((seg) =>
                seg
                  ? seg.charAt(0).toUpperCase() + seg.slice(1).toLowerCase()
                  : seg
              )
              .join("'");
          }
          return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
        })
        .join("-")
    )
    .join(" ");
}

/** First name for greetings (e.g. "Aditya Srivastava" → "Aditya"). */
export function firstNameFrom(fullName?: string | null) {
  const formatted = formatPersonName(fullName);
  if (!formatted) return "there";
  const first = formatted.split(/\s+/)[0];
  return first || "there";
}

/** Time-of-day greeting: Good morning / afternoon / evening */
export function timeOfDayGreeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function personalGreeting(fullName?: string | null, date = new Date()) {
  return `${timeOfDayGreeting(date)}, ${firstNameFrom(fullName)}`;
}
