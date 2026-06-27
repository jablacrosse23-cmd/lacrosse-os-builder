"use client";

import { useState, type FormEvent } from "react";
import { Button, Card, Field, Input, Select } from "@/components/ui";
import type { SourceConfig } from "@/core/sourceConfig";

const TIMEZONES = [
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Phoenix",
  "America/Anchorage",
  "Pacific/Honolulu",
];

export function GoogleSheetsForm({
  submitting,
  onSubmit,
}: {
  submitting: boolean;
  onSubmit: (name: string, config: SourceConfig) => void;
}) {
  const [name, setName] = useState("");
  const [spreadsheetId, setSpreadsheetId] = useState("");
  const [range, setRange] = useState("Schedule!A2:H");
  const [timezone, setTimezone] = useState("America/New_York");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSubmit(name, {
      kind: "google_sheets",
      spreadsheetId: spreadsheetId.trim(),
      range: range.trim(),
      timezone,
    });
  }

  return (
    <Card className="p-6">
      <h2 className="text-ink text-base font-semibold">Connect Google Sheets</h2>
      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <Field label="Team name" htmlFor="name">
          <Input
            id="name"
            required
            placeholder="Loyola HS Varsity"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <Field
          label="Spreadsheet ID"
          htmlFor="spreadsheetId"
          hint="The long id in the sheet URL between /d/ and /edit."
        >
          <Input
            id="spreadsheetId"
            required
            placeholder="1A2b3C..."
            value={spreadsheetId}
            onChange={(e) => setSpreadsheetId(e.target.value)}
          />
        </Field>
        <Field label="Range" htmlFor="range" hint="Tab name and cell range to read.">
          <Input
            id="range"
            required
            placeholder="Schedule!A2:H"
            value={range}
            onChange={(e) => setRange(e.target.value)}
          />
        </Field>
        <Field
          label="Time zone"
          htmlFor="timezone"
          hint="Used to read times that have no zone in the sheet."
        >
          <Select id="timezone" value={timezone} onChange={(e) => setTimezone(e.target.value)}>
            {TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>
                {tz}
              </option>
            ))}
          </Select>
        </Field>
        <div className="pt-1">
          <Button type="submit" disabled={submitting}>
            {submitting ? "Connecting..." : "Connect team"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
