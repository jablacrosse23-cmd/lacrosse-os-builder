import { v, type Infer } from "convex/values";
import { escapeHtml } from "../html";

/**
 * Structured tournament schedule. Produces the multi-game layout the coach
 * sends most weekends: event title, location, then a time/opponent/field list
 * grouped under day headers. Pure rendering only; the ICS builder lives in
 * ./ics so the `ics` package stays out of the client bundle.
 */
export const tournamentValidator = v.object({
  eventName: v.string(),
  datesText: v.string(),
  locationName: v.string(),
  address: v.string(),
  link: v.optional(v.string()),
  days: v.array(
    v.object({
      label: v.string(),
      /** Optional yyyy-mm-dd, used only for the calendar invite. */
      date: v.optional(v.string()),
      /** Optional note, e.g. "Sunday schedule TBD". */
      note: v.optional(v.string()),
      games: v.array(
        v.object({
          time: v.string(),
          opponent: v.string(),
          field: v.string(),
        }),
      ),
    }),
  ),
});

export type TournamentData = Infer<typeof tournamentValidator>;
export type TournamentDay = TournamentData["days"][number];
export type TournamentGame = TournamentDay["games"][number];

const ACCENT = "#4f46e5";
const INK = "#0a0a0a";
const MUTED = "#6b7280";

// ---- parsing helpers (shared with the ICS builder) ------------------------

/** "9:00 AM" / "1:30 PM" / "14:00" / "9 AM" -> [hour24, minute], or null. */
export function parseTimeToHM(raw: string): [number, number] | null {
  const m = raw
    .trim()
    .toLowerCase()
    .match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/);
  if (!m) return null;
  let hour = parseInt(m[1], 10);
  const minute = m[2] ? parseInt(m[2], 10) : 0;
  const meridiem = m[3];
  if (minute > 59) return null;
  if (meridiem) {
    if (hour < 1 || hour > 12) return null;
    if (meridiem === "pm" && hour < 12) hour += 12;
    if (meridiem === "am" && hour === 12) hour = 0;
  } else if (hour > 23) {
    return null;
  }
  return [hour, minute];
}

/** "2026-03-15" -> [2026, 3, 15], or null. */
export function parseYmd(raw: string): [number, number, number] | null {
  const m = raw.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const y = parseInt(m[1], 10);
  const mo = parseInt(m[2], 10);
  const d = parseInt(m[3], 10);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  return [y, mo, d];
}

/** True when at least one game has both a day date and a parseable time. */
export function tournamentHasCalendar(data: TournamentData): boolean {
  return data.days.some(
    (day) =>
      !!day.date &&
      parseYmd(day.date) !== null &&
      day.games.some((g) => parseTimeToHM(g.time) !== null),
  );
}

// ---- rendering ------------------------------------------------------------

function gameTextLine(game: TournamentGame): string {
  const parts = [game.time, game.opponent].filter((s) => s.trim().length > 0);
  const head = parts.join("  ");
  return game.field.trim() ? `${head}  (${game.field.trim()})` : head;
}

export function renderTournamentText(data: TournamentData): string {
  const lines: string[] = [];
  if (data.eventName.trim()) lines.push(data.eventName.trim());
  if (data.datesText.trim()) lines.push(data.datesText.trim());
  if (data.locationName.trim()) lines.push(data.locationName.trim());
  if (data.address.trim()) lines.push(data.address.trim());
  if (data.link && data.link.trim()) lines.push(data.link.trim());

  for (const day of data.days) {
    lines.push("");
    if (day.label.trim()) lines.push(day.label.trim());
    for (const game of day.games) {
      const line = gameTextLine(game);
      if (line.trim()) lines.push(`  ${line}`);
    }
    if (day.note && day.note.trim()) lines.push(`  ${day.note.trim()}`);
  }
  return lines.join("\n");
}

export function renderTournamentHtml(data: TournamentData): string {
  const blocks: string[] = [];

  const headerLines: string[] = [];
  if (data.eventName.trim()) {
    headerLines.push(
      `<div style="font-size:16px;font-weight:600;color:${INK};">${escapeHtml(data.eventName.trim())}</div>`,
    );
  }
  const sub: string[] = [];
  if (data.datesText.trim()) sub.push(escapeHtml(data.datesText.trim()));
  if (data.locationName.trim()) sub.push(escapeHtml(data.locationName.trim()));
  if (data.address.trim()) sub.push(escapeHtml(data.address.trim()));
  if (sub.length > 0) {
    headerLines.push(
      `<div style="margin-top:4px;font-size:14px;line-height:21px;color:${MUTED};">${sub.join("<br />")}</div>`,
    );
  }
  if (data.link && data.link.trim()) {
    const href = escapeHtml(data.link.trim());
    headerLines.push(
      `<div style="margin-top:6px;font-size:14px;"><a href="${href}" style="color:${ACCENT};text-decoration:none;">${href}</a></div>`,
    );
  }
  if (headerLines.length > 0) {
    blocks.push(`<div style="margin-bottom:8px;">${headerLines.join("")}</div>`);
  }

  for (const day of data.days) {
    const rows: string[] = [];
    if (day.label.trim()) {
      rows.push(
        `<div style="margin-top:16px;font-size:14px;font-weight:600;color:${INK};">${escapeHtml(day.label.trim())}</div>`,
      );
    }
    for (const game of day.games) {
      const time = game.time.trim();
      const opponent = game.opponent.trim();
      const field = game.field.trim();
      if (!time && !opponent && !field) continue;
      const right = [
        opponent ? escapeHtml(opponent) : "",
        field ? `<span style="color:${MUTED};">(${escapeHtml(field)})</span>` : "",
      ]
        .filter(Boolean)
        .join(" ");
      rows.push(
        `<div style="margin-top:4px;font-size:14px;line-height:21px;color:${INK};">` +
          `<span style="font-weight:600;">${escapeHtml(time)}</span>` +
          (right ? `&nbsp;&nbsp;${right}` : "") +
          `</div>`,
      );
    }
    if (day.note && day.note.trim()) {
      rows.push(
        `<div style="margin-top:4px;font-size:13px;font-style:italic;color:${MUTED};">${escapeHtml(day.note.trim())}</div>`,
      );
    }
    if (rows.length > 0) blocks.push(rows.join(""));
  }

  return blocks.join("");
}

export function renderTournamentBody(data: TournamentData): {
  html: string;
  text: string;
} {
  return { html: renderTournamentHtml(data), text: renderTournamentText(data) };
}
