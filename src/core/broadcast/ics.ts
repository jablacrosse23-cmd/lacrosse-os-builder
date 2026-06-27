import { createEvents, type EventAttributes } from "ics";
import { parseTimeToHM, parseYmd, type TournamentData } from "./tournament";

/**
 * Build a single .ics containing every tournament game that has a day date and
 * a parseable time. Floating local times (no timezone) so the invite shows in
 * each recipient's local clock. Returns null when nothing is schedulable.
 *
 * Server-only: the `ics` package is imported here so it stays out of the client
 * bundle.
 */
export function buildTournamentIcs(data: TournamentData): string | null {
  const location = [data.locationName.trim(), data.address.trim()].filter(Boolean).join(", ");
  const events: EventAttributes[] = [];

  for (const day of data.days) {
    if (!day.date) continue;
    const ymd = parseYmd(day.date);
    if (!ymd) continue;
    for (const game of day.games) {
      const hm = parseTimeToHM(game.time);
      if (!hm) continue;
      const opponent = game.opponent.trim();
      const event = data.eventName.trim();
      const title = opponent
        ? `${event || "Game"}: ${opponent}`
        : event || day.label.trim() || "Game";
      events.push({
        title,
        start: [ymd[0], ymd[1], ymd[2], hm[0], hm[1]],
        startInputType: "local",
        duration: { hours: 1, minutes: 30 },
        ...(location ? { location } : {}),
        ...(game.field.trim() ? { description: `Field: ${game.field.trim()}` } : {}),
      });
    }
  }

  if (events.length === 0) return null;
  const { error, value } = createEvents(events);
  if (error || !value) return null;
  return value;
}
