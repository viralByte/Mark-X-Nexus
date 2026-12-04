// All "days" are integer days since the Unix epoch in the user's local timezone (offset in minutes east of UTC).
export const DAY = 864e5;
export const dayNum = (off = 0, ts = Date.now()) => Math.floor((ts + off * 60000) / DAY);
export const minuteOfDay = (off = 0, ts = Date.now()) => Math.floor(((ts + off * 60000) % DAY) / 60000);
export const hourOf = (off = 0, ts = Date.now()) => Math.floor(minuteOfDay(off, ts) / 60);
export const weekdayOf = (day) => (day + 4) % 7; // 1970-01-01 was a Thursday (4)
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];