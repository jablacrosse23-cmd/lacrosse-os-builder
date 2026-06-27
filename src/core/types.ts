/**
 * Core domain contracts shared by every data source, the diff engine, and the
 * dispatcher. These are intentionally side-effect-free type declarations: both
 * `GoogleSheetsSource` (Phase 2) and `SportsEngineSource` (Phase 4) normalize
 * into the single `NormalizedEvent` shape, so change detection and dispatch
 * never need to know which source an event came from.
 *
 * The implementations land in later phases; the contracts live here from
 * Phase 1 so the architecture is fixed before any source is built.
 */

export type EventSource = "google_sheets" | "sportsengine";

export type EventType = "game" | "practice" | "tournament" | "other";

export type EventStatus = "scheduled" | "cancelled" | "postponed" | "tbd";

/** The one shape both sources map into. */
export interface NormalizedEvent {
  /** Stable id from the source system. */
  sourceId: string;
  source: EventSource;
  /** Which local team this belongs to (Convex team id, as a string). */
  teamId: string;
  type: EventType;
  title: string;
  opponent: string | null;
  /** Epoch ms, UTC. */
  startUtc: number;
  /** Epoch ms, UTC. Null when the source gives no end time. */
  endUtc: number | null;
  venueName: string | null;
  venueAddress: string | null;
  status: EventStatus;
  notes: string | null;
  /** Hash of the normalized fields, used for change detection. */
  rawHash: string;
}

/** The interface both sources implement. */
export interface ScheduleSource {
  id: string;
  fetchEvents(teamId: string): Promise<NormalizedEvent[]>;
  supportsWebhooks(): boolean;
  /** Optional, implemented by sources that push changes (SportsEngine). */
  registerWebhook?(teamId: string): Promise<void>;
  handleWebhook?(payload: unknown): Promise<{ teamId: string } | null>;
}

export type ChangeKind =
  | "new_event"
  | "time_changed"
  | "venue_changed"
  | "cancelled"
  | "postponed"
  | "details_changed";

export interface ChangeRecord {
  kind: ChangeKind;
  event: NormalizedEvent;
  previous: NormalizedEvent | null;
  /** Which fields changed. */
  fields: string[];
}
