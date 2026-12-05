import type { DayMap } from "../sheet/types.ts";

/** src/days/dNN_*.ts をすべて集める。各モジュールは DayMap を default export する */
const modules = import.meta.glob<{ default: DayMap }>("./d[0-9][0-9]_*.ts", { eager: true });

export const DAYS: readonly DayMap[] = Object.values(modules)
  .map((m) => m.default)
  .sort((a, b) => a.day - b.day);

export function findDay(day: number): DayMap | undefined {
  return DAYS.find((d) => d.day === day);
}
