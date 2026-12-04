/** What-If Simulator: projects goal completion under a proposed effort level and missed days. */
export function simulate({ needHours, hoursPerDay, missedDays = 0, baselineHours = 1, horizon = 90 }) {
  const hpd = Math.max(0.25, hoursPerDay), base = Math.max(0.25, baselineHours);
  const eff = (d) => Math.max(0, d - missedDays);
  const series = [];
  for (let d = 0; d <= horizon; d += 5) {
    series.push({ day: d, baseline: +Math.min(needHours, base * d).toFixed(1), scenario: +Math.min(needHours, hpd * eff(d)).toFixed(1) });
  }
  const milestones = [30, 60, 90].map((day) => ({
    day, hours: Math.round(hpd * eff(day)), problems: Math.round((hpd * eff(day)) / 0.75),
  }));
  const recoveryDays = 12;
  const recoveryMinPerDay = Math.round((missedDays * hpd * 60) / recoveryDays);
  return {
    needHours: +needHours.toFixed(1),
    daysClean: Math.ceil(needHours / hpd),
    daysWithMiss: Math.ceil(needHours / hpd) + missedDays,
    baselineDays: Math.ceil(needHours / base),
    slipDays: missedDays, recoveryDays, recoveryMinPerDay, milestones, series,
    advice: recoveryMinPerDay > 40 ? 'Recovery is heavy. Consider extending the deadline instead.' : 'Easily recoverable.',
  };
}