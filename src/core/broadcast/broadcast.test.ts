import { describe, expect, test } from "vitest";
import {
  DEFAULT_QUICK_TEMPLATES,
  defaultBroadcastSettings,
  resolveBroadcastSettings,
} from "./settings";
import { quickBody, renderBroadcastEmail } from "./email";
import {
  parseTimeToHM,
  parseYmd,
  renderTournamentBody,
  tournamentHasCalendar,
  type TournamentData,
} from "./tournament";
import { buildTournamentIcs } from "./ics";

const settings = defaultBroadcastSettings("LALC");

describe("broadcast settings", () => {
  test("defaults derive the greeting from the team name", () => {
    expect(settings.greeting).toBe("Dear LALC Families,");
    expect(settings.closing).toBe("Be the Best!");
    expect(settings.signature).toBe("- Coach");
    expect(settings.quickTemplates).toEqual([...DEFAULT_QUICK_TEMPLATES]);
  });

  test("resolve fills blanks but keeps customizations", () => {
    const resolved = resolveBroadcastSettings(
      {
        greeting: "Dear Loyola Lacrosse Families,",
        closing: "",
        signature: "",
        quickTemplates: [],
      },
      "Loyola",
    );
    expect(resolved.greeting).toBe("Dear Loyola Lacrosse Families,");
    expect(resolved.closing).toBe("Be the Best!"); // blank -> default
    expect(resolved.quickTemplates.length).toBeGreaterThan(0); // empty -> defaults
  });
});

describe("quick email", () => {
  test("wraps greeting, body, closing, signature and unsubscribe", () => {
    const email = renderBroadcastEmail({
      settings,
      subject: "LALC update",
      body: quickBody("Practice cancelled today."),
      unsubscribeUrl: "https://example.convex.site/unsubscribe?token=abc",
    });
    expect(email.subject).toBe("LALC update");
    expect(email.html).toContain("Dear LALC Families,");
    expect(email.html).toContain("Practice cancelled today.");
    expect(email.html).toContain("Be the Best!");
    expect(email.html).toContain("- Coach");
    expect(email.html).toContain("https://example.convex.site/unsubscribe?token=abc");
    expect(email.text).toContain("Practice cancelled today.");
    expect(email.text).toContain("Unsubscribe:");
  });

  test("escapes HTML in the message", () => {
    const email = renderBroadcastEmail({
      settings,
      subject: "x",
      body: quickBody("Meet at <b>5pm</b> & bring water"),
      unsubscribeUrl: "#",
    });
    expect(email.html).toContain("&lt;b&gt;5pm&lt;/b&gt;");
    expect(email.html).toContain("&amp;");
  });

  test("preserves line breaks", () => {
    const email = renderBroadcastEmail({
      settings,
      subject: "x",
      body: quickBody("Line one\nLine two"),
      unsubscribeUrl: "#",
    });
    expect(email.html).toContain("Line one<br />Line two");
  });
});

describe("tournament rendering", () => {
  const data: TournamentData = {
    eventName: "LALC Spring Classic",
    datesText: "March 15-16",
    locationName: "Riverside Sports Complex",
    address: "100 Riverside Dr, Towson, MD",
    link: "https://tourneymachine.com/abc",
    days: [
      {
        label: "Saturday",
        date: "2026-03-15",
        note: "",
        games: [
          { time: "9:00 AM", opponent: "Hawks", field: "3" },
          { time: "1:30 PM", opponent: "Eagles", field: "5" },
        ],
      },
      {
        label: "Sunday",
        date: "",
        note: "Sunday schedule TBD",
        games: [],
      },
    ],
  };

  test("text layout has event, location, days, games and note", () => {
    const { text } = renderTournamentBody(data);
    expect(text).toContain("LALC Spring Classic");
    expect(text).toContain("Riverside Sports Complex");
    expect(text).toContain("Saturday");
    expect(text).toContain("9:00 AM");
    expect(text).toContain("Hawks");
    expect(text).toContain("(3)");
    expect(text).toContain("Sunday schedule TBD");
  });

  test("html layout includes the link and day headers", () => {
    const { html } = renderTournamentBody(data);
    expect(html).toContain("LALC Spring Classic");
    expect(html).toContain("https://tourneymachine.com/abc");
    expect(html).toContain("Saturday");
    expect(html).toContain("Eagles");
  });
});

describe("time and date parsing", () => {
  test("parses common time formats", () => {
    expect(parseTimeToHM("9:00 AM")).toEqual([9, 0]);
    expect(parseTimeToHM("1:30 PM")).toEqual([13, 30]);
    expect(parseTimeToHM("12:00 AM")).toEqual([0, 0]);
    expect(parseTimeToHM("12:00 PM")).toEqual([12, 0]);
    expect(parseTimeToHM("14:00")).toEqual([14, 0]);
    expect(parseTimeToHM("9 AM")).toEqual([9, 0]);
    expect(parseTimeToHM("nope")).toBeNull();
  });

  test("parses ISO dates", () => {
    expect(parseYmd("2026-03-15")).toEqual([2026, 3, 15]);
    expect(parseYmd("March 15")).toBeNull();
  });
});

describe("calendar invite", () => {
  test("hasCalendar is true only when a day has a date and a timed game", () => {
    expect(
      tournamentHasCalendar({
        eventName: "x",
        datesText: "",
        locationName: "",
        address: "",
        days: [
          {
            label: "Sat",
            date: "2026-03-15",
            games: [{ time: "9:00 AM", opponent: "", field: "" }],
          },
        ],
      }),
    ).toBe(true);
    expect(
      tournamentHasCalendar({
        eventName: "x",
        datesText: "",
        locationName: "",
        address: "",
        days: [{ label: "Sat", date: "", games: [{ time: "9:00 AM", opponent: "", field: "" }] }],
      }),
    ).toBe(false);
  });

  test("builds an ICS with one event per timed game", () => {
    const ics = buildTournamentIcs({
      eventName: "LALC Classic",
      datesText: "March 15",
      locationName: "Riverside",
      address: "100 Riverside Dr",
      days: [
        {
          label: "Saturday",
          date: "2026-03-15",
          games: [
            { time: "9:00 AM", opponent: "Hawks", field: "3" },
            { time: "1:30 PM", opponent: "Eagles", field: "5" },
          ],
        },
        { label: "Sunday", date: "", games: [{ time: "9:00 AM", opponent: "x", field: "" }] },
      ],
    });
    expect(ics).not.toBeNull();
    expect(ics).toContain("BEGIN:VEVENT");
    const eventCount = (ics!.match(/BEGIN:VEVENT/g) ?? []).length;
    expect(eventCount).toBe(2); // Sunday has no date, so it is skipped
    expect(ics).toContain("LALC Classic: Hawks");
  });

  test("returns null when nothing is schedulable", () => {
    expect(
      buildTournamentIcs({
        eventName: "x",
        datesText: "",
        locationName: "",
        address: "",
        days: [{ label: "Sat", date: "", games: [{ time: "9:00 AM", opponent: "", field: "" }] }],
      }),
    ).toBeNull();
  });
});
