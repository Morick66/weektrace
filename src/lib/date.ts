import { endOfMonth, endOfWeek, format, getISOWeek, getISOWeekYear, startOfMonth, startOfWeek } from "date-fns";
import { zhCN } from "date-fns/locale";

export const todayKey = () => format(new Date(), "yyyy-MM-dd");
export const monthKey = (date = new Date()) => format(date, "yyyy-MM");
export const weekKey = (date = new Date()) => `${getISOWeekYear(date)}-W${String(getISOWeek(date)).padStart(2, "0")}`;
export const dayTitle = (date = new Date()) => format(date, "yyyy-MM-dd  EEEE", { locale: zhCN });
export const weekRange = (date = new Date()) => `${format(startOfWeek(date, { weekStartsOn: 1 }), "MM.dd")} — ${format(endOfWeek(date, { weekStartsOn: 1 }), "MM.dd")}`;
export const monthRange = (date = new Date()) => `${format(startOfMonth(date), "MM.dd")} — ${format(endOfMonth(date), "MM.dd")}`;
