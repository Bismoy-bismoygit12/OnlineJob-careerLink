const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
export const formatDate = (value) => dateFormat.format(new Date(value));

const dateTimeFormat = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true });
export const formatDateTime = (value) => dateTimeFormat.format(new Date(value));

// For <input type="datetime-local">, in the visitor's own time zone
export function inputDateTime(value) {
  const date = new Date(value);
  return new Date(date - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
export function timeAgo(value) {
  const minutes = Math.round((new Date(value) - Date.now()) / 60000);
  if (minutes > -60) return relative.format(minutes, "minute");
  if (minutes > -1440) return relative.format(Math.round(minutes / 60), "hour");
  if (minutes > -43200) return relative.format(Math.round(minutes / 1440), "day");
  return formatDate(value);
}

// "NID", or "Certificate: Web design course" when it was given a name of its own
export const documentName = ({ kind, title }) => (title === kind ? kind : `${kind}: ${title}`);

// After a change to an interview. `emailed` is null when nothing changed.
export const interviewDone = (what) => ({ emailed }) =>
  emailed === null ? "Nothing changed"
    : emailed ? `${what}. The applicant gets an email.`
    : `${what}. The email did not go out, but the applicant sees it on CareerLink.`;

export const plural = (count, one, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

export function studentName(profile, email) {
  const { firstName, lastName } = profile?.personalDetails ?? {};
  return [firstName, lastName].filter(Boolean).join(" ") || email?.split("@")[0] || "Applicant";
}

// How many of a job's skills the student has
export function skillMatch(job, profile) {
  const known = new Set((profile?.skills ?? []).map((s) => s.skill));
  const needed = job?.requiredSkills ?? [];
  return { needed: needed.map((name) => ({ name, has: known.has(name) })), have: needed.filter((n) => known.has(n)).length };
}

// Counts dates into the last `weeks` seven-day buckets, oldest first
export function byWeek(dates, weeks = 12) {
  const week = 7 * 86400000;
  const end = new Date();
  end.setHours(24, 0, 0, 0);
  const buckets = Array.from({ length: weeks }, (_, i) => ({
    label: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(end - (weeks - i) * week),
    value: 0,
  }));
  for (const date of dates) {
    const index = weeks - 1 - Math.floor((end - new Date(date)) / week);
    if (index >= 0 && index < weeks) buckets[index].value++;
  }
  return buckets;
}

export const byStatus = (applications, status) => applications.filter((a) => a.status === status);
