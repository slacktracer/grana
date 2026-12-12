import { endOfDayISO, startOfDayISO } from "./dates.ts";

export type MonthRange = { from: string; month: string; to: string };

export const parseMonth = ({ month }: { month: string }): MonthRange => {
  const match = month.trim().match(/^(\d{4})-(\d{1,2})$/);

  if (!match) throw new Error(`Invalid month "${month}", expected YYYY-MM`);

  const year = Number(match[1]);

  const monthIndex = Number(match[2]);

  if (monthIndex < 1 || monthIndex > 12) {
    throw new Error(`Invalid month "${month}", expected 01 to 12`);
  }

  const lastDay = new Date(year, monthIndex, 0).getDate();

  return {
    from: startOfDayISO({ day: 1, month: monthIndex, year }),
    month: `${year}-${String(monthIndex).padStart(2, "0")}`,
    to: endOfDayISO({ day: lastDay, month: monthIndex, year }),
  };
};

export const monthOf = ({ at }: { at: string }): string => {
  const date = new Date(at);

  return `${date.getFullYear()}-${
    String(date.getMonth() + 1).padStart(2, "0")
  }`;
};
