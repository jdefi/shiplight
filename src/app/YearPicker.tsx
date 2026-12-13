"use client";

import { useState } from "react";

const MIN_YEAR = 2008;
const MAX_YEAR = 2100;

const YEARS = Array.from({ length: MAX_YEAR - MIN_YEAR + 1 }, (_, i) => MAX_YEAR - i);

function isValidYear(value: string): boolean {
  const year = Number(value);
  return Number.isInteger(year) && year >= MIN_YEAR && year <= MAX_YEAR;
}

/**
 * Year selector with both a dropdown and manual entry, kept in sync.
 * The number input carries `name="year"`; the dropdown is a synced control only.
 */
export function YearPicker({ currentYear }: { currentYear: number }) {
  const [year, setYear] = useState(() => String(currentYear));

  return (
    <>
      <label htmlFor="year">Year</label>
      <div className="year-row">
        <select
          aria-label="Pick a year from the list"
          value={isValidYear(year) ? year : ""}
          onChange={(event) => setYear(event.target.value)}
        >
          <option value="" disabled>
            Choose year…
          </option>
          {YEARS.map((optionYear) => (
            <option key={optionYear} value={optionYear}>
              {optionYear}
            </option>
          ))}
        </select>
        <input
          id="year"
          name="year"
          type="number"
          inputMode="numeric"
          min={MIN_YEAR}
          max={MAX_YEAR}
          step={1}
          placeholder="e.g. 2026"
          value={year}
          onChange={(event) => setYear(event.target.value)}
          onBlur={() => {
            if (year.trim() !== "" && !isValidYear(year)) {
              setYear(String(currentYear));
            }
          }}
          required
        />
      </div>
    </>
  );
}
