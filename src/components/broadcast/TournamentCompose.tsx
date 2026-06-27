"use client";

import { Button, Field, Input } from "@/components/ui";
import type { TournamentData, TournamentDay, TournamentGame } from "@/core/broadcast/tournament";

const EMPTY_GAME: TournamentGame = { time: "", opponent: "", field: "" };

function emptyDay(label: string): TournamentDay {
  return { label, date: "", note: "", games: [{ ...EMPTY_GAME }] };
}

export function newTournament(): TournamentData {
  return {
    eventName: "",
    datesText: "",
    locationName: "",
    address: "",
    link: "",
    days: [emptyDay("Saturday")],
  };
}

export function TournamentCompose({
  data,
  onChange,
}: {
  data: TournamentData;
  onChange: (next: TournamentData) => void;
}) {
  function patch(partial: Partial<TournamentData>) {
    onChange({ ...data, ...partial });
  }

  function patchDay(dayIndex: number, partial: Partial<TournamentDay>) {
    patch({
      days: data.days.map((day, i) => (i === dayIndex ? { ...day, ...partial } : day)),
    });
  }

  function patchGame(dayIndex: number, gameIndex: number, partial: Partial<TournamentGame>) {
    patchDay(dayIndex, {
      games: data.days[dayIndex].games.map((game, i) =>
        i === gameIndex ? { ...game, ...partial } : game,
      ),
    });
  }

  function addGame(dayIndex: number) {
    patchDay(dayIndex, { games: [...data.days[dayIndex].games, { ...EMPTY_GAME }] });
  }

  function removeGame(dayIndex: number, gameIndex: number) {
    patchDay(dayIndex, {
      games: data.days[dayIndex].games.filter((_, i) => i !== gameIndex),
    });
  }

  function addDay() {
    const label = data.days.length === 1 ? "Sunday" : "";
    patch({ days: [...data.days, emptyDay(label)] });
  }

  function removeDay(dayIndex: number) {
    patch({ days: data.days.filter((_, i) => i !== dayIndex) });
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Event name" htmlFor="t-event">
          <Input
            id="t-event"
            placeholder="LALC Spring Classic"
            value={data.eventName}
            onChange={(e) => patch({ eventName: e.target.value })}
          />
        </Field>
        <Field label="Dates" htmlFor="t-dates" hint="Shown in the email, e.g. March 15-16.">
          <Input
            id="t-dates"
            placeholder="March 15-16"
            value={data.datesText}
            onChange={(e) => patch({ datesText: e.target.value })}
          />
        </Field>
        <Field label="Location name" htmlFor="t-loc">
          <Input
            id="t-loc"
            placeholder="Riverside Sports Complex"
            value={data.locationName}
            onChange={(e) => patch({ locationName: e.target.value })}
          />
        </Field>
        <Field label="Street address" htmlFor="t-addr">
          <Input
            id="t-addr"
            placeholder="100 Riverside Dr, Towson, MD"
            value={data.address}
            onChange={(e) => patch({ address: e.target.value })}
          />
        </Field>
      </div>
      <Field
        label="Schedule link (optional)"
        htmlFor="t-link"
        hint="TourneyMachine or any schedule URL."
      >
        <Input
          id="t-link"
          placeholder="https://..."
          value={data.link ?? ""}
          onChange={(e) => patch({ link: e.target.value })}
        />
      </Field>

      <div className="space-y-5">
        {data.days.map((day, dayIndex) => (
          <div key={dayIndex} className="border-border rounded-lg border p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Day label" htmlFor={`t-day-${dayIndex}`}>
                <Input
                  id={`t-day-${dayIndex}`}
                  placeholder="Saturday"
                  value={day.label}
                  onChange={(e) => patchDay(dayIndex, { label: e.target.value })}
                />
              </Field>
              <Field
                label="Date (optional)"
                htmlFor={`t-date-${dayIndex}`}
                hint="Set this to attach a calendar invite."
              >
                <Input
                  id={`t-date-${dayIndex}`}
                  type="date"
                  value={day.date ?? ""}
                  onChange={(e) => patchDay(dayIndex, { date: e.target.value })}
                />
              </Field>
            </div>

            <div className="mt-3 space-y-2">
              {day.games.map((game, gameIndex) => (
                <div key={gameIndex} className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2">
                  <Input
                    aria-label="Time"
                    placeholder="9:00 AM"
                    value={game.time}
                    onChange={(e) => patchGame(dayIndex, gameIndex, { time: e.target.value })}
                  />
                  <Input
                    aria-label="Opponent"
                    placeholder="Opponent"
                    value={game.opponent}
                    onChange={(e) => patchGame(dayIndex, gameIndex, { opponent: e.target.value })}
                  />
                  <Input
                    aria-label="Field"
                    placeholder="Field 3"
                    value={game.field}
                    onChange={(e) => patchGame(dayIndex, gameIndex, { field: e.target.value })}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeGame(dayIndex, gameIndex)}
                    disabled={day.games.length === 1}
                  >
                    Remove
                  </Button>
                </div>
              ))}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Button type="button" variant="secondary" size="sm" onClick={() => addGame(dayIndex)}>
                Add game
              </Button>
              {data.days.length > 1 ? (
                <Button type="button" variant="ghost" size="sm" onClick={() => removeDay(dayIndex)}>
                  Remove day
                </Button>
              ) : null}
            </div>

            <div className="mt-3">
              <Field label="Day note (optional)" htmlFor={`t-note-${dayIndex}`}>
                <Input
                  id={`t-note-${dayIndex}`}
                  placeholder="Sunday schedule TBD"
                  value={day.note ?? ""}
                  onChange={(e) => patchDay(dayIndex, { note: e.target.value })}
                />
              </Field>
            </div>
          </div>
        ))}
      </div>

      <Button type="button" variant="secondary" size="sm" onClick={addDay}>
        Add day
      </Button>
    </div>
  );
}
