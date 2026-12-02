export function millisecondsUntilNextLocalDay(now: Date): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
  return next.getTime() - now.getTime();
}
export function scheduleNextLocalDay(callback: () => void, now = new Date()): ReturnType<typeof setTimeout> {
  return setTimeout(callback, millisecondsUntilNextLocalDay(now));
}
