export const levelOf = (xp) => Math.floor(Math.sqrt(xp / 40)) + 1;
export const xpFor = (task, verified) => Math.round(task.minutes / 2) + task.difficulty * 3 + (verified ? 5 : 0);

const BADGES = [
  ['First step', (u) => u.xp > 0],
  ['On a roll', (u) => u.streak >= 3],
  ['The Beast', (u) => u.streak >= 7],
  ['Centurion', (u) => u.xp >= 1000],
];

/** Mutates the user document: XP, skill, streak and achievements. */
export function applyCompletion(user, task, today, verified) {
  const gained = xpFor(task, verified);
  user.xp += gained;
  user.skills[task.category] = Math.min(100, (user.skills[task.category] ?? 50) + 2);
  if (user.lastActiveDay !== today) {
    user.streak = user.lastActiveDay === today - 1 ? user.streak + 1 : 1;
    user.lastActiveDay = today;
  }
  const unlocked = BADGES.filter(([n, f]) => !user.achievements.includes(n) && f(user)).map(([n]) => n);
  if (verified && !user.achievements.includes('Verified')) unlocked.push('Verified');
  user.achievements.push(...unlocked);
  return { gained, unlocked, level: levelOf(user.xp) };
}