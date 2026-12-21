import { parseAt } from "./operationsFile.ts";

export type InstallmentRow = {
  at: string;
  comments: string;
};

export const addMonthsISO = (
  { at, months }: { at: string; months: number },
): string => {
  const date = new Date(at);

  if (isNaN(date.getTime())) {
    throw new Error(`Invalid date: "${at}"`);
  }

  const day = date.getDate();
  const hour = date.getHours();
  const minute = date.getMinutes();
  const monthIndex = date.getMonth() + months;
  const year = date.getFullYear() + Math.floor(monthIndex / 12);
  const month = ((monthIndex % 12) + 12) % 12;
  const lastDay = new Date(year, month + 1, 0).getDate();

  return new Date(
    year,
    month,
    Math.min(day, lastDay),
    hour,
    minute,
    date.getSeconds(),
    0,
  ).toISOString();
};

export const installmentComment = (
  {
    comments,
    count,
    index,
  }: { comments: string; count: number; index: number },
): string => {
  const prefix = `${index + 1}/${count}.`;

  return comments ? `${prefix} ${comments}` : prefix;
};

export const makeInstallmentSchedule = (
  { at, comments, count }: { at: string; comments: string; count: number },
): InstallmentRow[] =>
  Array.from({ length: count }, (_, index) => ({
    at: addMonthsISO({ at, months: index }),
    comments: installmentComment({ comments, count, index }),
  }));

// Accepts "YYYY-MM-DD HH:MM" (local wall clock) as well as the formats parseAt
// takes, and returns the ISO instant.
export const parseFirstAt = ({ value }: { value: string }): string => {
  const trimmed = value.trim().replace(
    /^(\d{4}-\d{2}-\d{2})[ T](\d{1,2}:\d{2})/,
    "$1T$2",
  );

  return parseAt({ value: trimmed });
};
