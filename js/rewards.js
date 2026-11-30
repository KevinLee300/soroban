// 手動補發的每日資格；不代表英文網站的錢包餘額。
import { GAMES } from "./kids.js";
import { SHEET_MODES } from "./sheet.js";

export const REWARD_COINS = 100;
export const REWARD_ACTIVITIES = 3;

// 切換同一活動的題型或難度不能多集一格；不採計無難度的短教學。
export function rewardActivity({ id, c, n }) {
  if (!Number.isInteger(c) || !Number.isInteger(n) || n < 10 || c < Math.ceil(n * .9) || c > n) return null;
  let m = /^m\.([a-z]+)\.([23])$/.exec(id);
  if (m && GAMES.some(g => g.id === m[1])) return "math." + m[1];
  m = /^sheet(?:\.([a-z]+))?\.([23])$/.exec(id);
  if (m && n >= 24 && (!m[1] || SHEET_MODES.some(s => s.id === m[1]))) return "sheet";
  if (/^(?:3\.(?:plus|minus|mix)|4)$/.test(id)) return "abacus";
  if (/^times\.story\.[23]$/.test(id)) return "times.story";
  return null;
}

export function addRewardSession(days, entry) {
  const activity = rewardActivity(entry);
  if (!activity) return days;
  const old = days[entry.d] || { activities: [], earnedAt: 0, paidAt: 0 };
  if (old.earnedAt || old.activities.some(a => a.id === activity)) return days;
  const activities = [...old.activities, { id: activity, label: entry.label }];
  const earnedAt = activities.length >= REWARD_ACTIVITIES ? entry.t : 0;
  return { ...days, [entry.d]: { ...old, activities, earnedAt } };
}

export function markRewardPaid(days, day, now) {
  const row = days[day];
  if (!row?.earnedAt || row.paidAt) return days;
  return { ...days, [day]: { ...row, paidAt: now } };
}
