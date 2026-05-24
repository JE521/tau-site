/* Tiny date helpers. ISO with timezone offset, plus a display string. */

/** "MMM D, YYYY · HH:MM" in local time. e.g. "May 23, 2026 · 23:47" */
export function display(d = new Date()) {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const mm   = months[d.getMonth()];
  const day  = d.getDate();
  const yr   = d.getFullYear();
  const hh   = String(d.getHours()).padStart(2, "0");
  const min  = String(d.getMinutes()).padStart(2, "0");
  return `${mm} ${day}, ${yr} · ${hh}:${min}`;
}

/** ISO 8601 string with local timezone offset. */
export function iso(d = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  const tz  = -d.getTimezoneOffset();
  const sign = tz >= 0 ? "+" : "-";
  const tzh = pad(Math.floor(Math.abs(tz) / 60));
  const tzm = pad(Math.abs(tz) % 60);
  return (
    d.getFullYear() + "-" +
    pad(d.getMonth() + 1) + "-" +
    pad(d.getDate()) + "T" +
    pad(d.getHours()) + ":" +
    pad(d.getMinutes()) + ":" +
    pad(d.getSeconds()) +
    sign + tzh + ":" + tzm
  );
}
