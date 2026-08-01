/** First name for greetings (e.g. "Aditya Srivastava" → "Aditya"). */
export function firstNameFrom(fullName?: string | null) {
  const raw = String(fullName || "").trim();
  if (!raw) return "there";
  // Prefer first token; skip generic demo prefixes
  const first = raw.split(/\s+/)[0];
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
