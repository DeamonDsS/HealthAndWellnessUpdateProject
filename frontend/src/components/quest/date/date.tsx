import { startOfWeek, isBefore } from "date-fns";

/**
 * Checks if we need to reset because a new week has started.
 * A week starts on Monday at 00:00.
 *
 * @param lastReset - ISO string of last reset date, or null if none
 * @returns true if a reset should happen
 */

export const isNewWeek = (lastReset: string | null): boolean => {
  if (!lastReset) return true; // No record yet → force reset

  const lastResetDate = new Date(lastReset);
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 }); // Monday 00:00

  return isBefore(lastResetDate, weekStart);
};