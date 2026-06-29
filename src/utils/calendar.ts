/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CelebrationEvent } from "../types";

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

// "YYYY-MM-DD" -> "YYYYMMDD" (all-day date value per RFC 5545).
function toIcsDate(dateStr: string): string {
  return dateStr.replace(/-/g, "");
}

function escapeIcs(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function stamp(): string {
  const d = new Date();
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
}

// Bygger en gyldig iCalendar-streng. Bursdager og arbeidsjubileer settes som
// årlig gjentakende; egendefinerte merkedager er enkeltstående.
export function eventsToICS(events: CelebrationEvent[]): string {
  const now = stamp();
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Ivaretatt//Merkedager//NO",
    "CALSCALE:GREGORIAN",
  ];
  for (const event of events) {
    if (!event.date) continue;
    const yearly = event.reminderEventType === "birthday" || event.reminderEventType === "work_anniversary";
    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${event.id}@ivaretatt`);
    lines.push(`DTSTAMP:${now}`);
    lines.push(`DTSTART;VALUE=DATE:${toIcsDate(event.date)}`);
    lines.push(`SUMMARY:${escapeIcs(event.title)}`);
    if (yearly) lines.push("RRULE:FREQ=YEARLY");
    lines.push(`DESCRIPTION:${escapeIcs(event.typeLabel || "Merkedag")}`);
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

// Genererer .ics og laster den ned i nettleseren.
export function downloadEventsICS(events: CelebrationEvent[], filename = "ivaretatt-merkedager.ics"): void {
  const blob = new Blob([eventsToICS(events)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
