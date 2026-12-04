import { dayNum } from './time.js';

const withTimeout = async (url, opts = {}) => {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 12000);
  try { return await fetch(url, { ...opts, signal: ctrl.signal }); } finally { clearTimeout(t); }
};

/** Accepted LeetCode submissions made today (public GraphQL endpoint). */
export async function leetcode(handle, user) {
  const r = await withTimeout('https://leetcode.com/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Referer: 'https://leetcode.com' },
    body: JSON.stringify({
      query: 'query($u:String!){recentAcSubmissionList(username:$u,limit:50){titleSlug timestamp}}',
      variables: { u: handle },
    }),
  });
  if (!r.ok) throw new Error(`LeetCode responded ${r.status}`);
  const list = (await r.json()).data?.recentAcSubmissionList;
  if (!list) throw new Error('LeetCode user not found');
  const today = dayNum(user.tzOffset);
  const slugs = new Set(list.filter((s) => dayNum(user.tzOffset, +s.timestamp * 1000) === today).map((s) => s.titleSlug));
  return { count: slugs.size, detail: [...slugs] };
}

/** Commits pushed today (public events feed). */
export async function github(handle, user) {
  const headers = { 'User-Agent': 'nexus-app', Accept: 'application/vnd.github+json' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const r = await withTimeout(`https://api.github.com/users/${encodeURIComponent(handle)}/events/public?per_page=50`, { headers });
  if (!r.ok) throw new Error(`GitHub responded ${r.status}`);
  const today = dayNum(user.tzOffset);
  const commits = (await r.json())
    .filter((e) => e.type === 'PushEvent' && dayNum(user.tzOffset, Date.parse(e.created_at)) === today)
    .reduce((a, e) => a + (e.payload?.size || e.payload?.commits?.length || 0), 0);
  return { count: commits, detail: [`${commits} commits today`] };
}

/**
 * CodeChef has no official public submissions API. This uses a community endpoint and counts problems solved
 * since the last claimed baseline. Treat as experimental.
 */
export async function codechef(handle, user, state) {
  const base = process.env.CODECHEF_API_BASE || 'https://codechef-api.vercel.app';
  const r = await withTimeout(`${base}/handle/${encodeURIComponent(handle)}`);
  if (!r.ok) throw new Error(`CodeChef API responded ${r.status}`);
  const d = await r.json();
  const raw = d.fullySolved?.count ?? d.fully_solved ?? d.problemsSolved ?? d.totalSolved;
  const total = typeof raw === 'object' ? +raw?.count : +raw;
  if (!Number.isFinite(total)) throw new Error('Unexpected CodeChef response');
  state.codechef ??= { base: total };
  return { count: Math.max(0, total - state.codechef.base), detail: [`${total} solved in total`] };
}

export const fetchers = { leetcode, github, codechef };