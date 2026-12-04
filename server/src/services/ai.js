// Gemini integration with graceful fallback to built-in templates and rule-based answers.
const CATS = ['dsa', 'dev', 'acad', 'life'];

export async function gemini(prompt, { json = false, system } = {}) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: system ? { parts: [{ text: system }] } : undefined,
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: json ? { responseMimeType: 'application/json', temperature: 0.4 } : { temperature: 0.6 },
      }),
    });
    if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 120)}`);
    const d = await r.json();
    return d.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || null;
  } catch (e) {
    console.warn('Gemini unavailable:', e.message);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const T = (title, minutes, category, difficulty) => ({ title, minutes, category, difficulty });
const TEMPLATES = [
  [/intern|placement|dsa|job|interview/i, [
    { title: 'DSA foundations', tasks: [T('Arrays and strings patterns', 90, 'dsa', 3), T('Hashing and two pointers', 90, 'dsa', 3), T('Linked list and stack problems', 90, 'dsa', 3), T('Trees and recursion', 120, 'dsa', 4)] },
    { title: 'Development', tasks: [T('React fundamentals and hooks', 120, 'dev', 2), T('Node and Express REST API', 120, 'dev', 3), T('Authentication with JWT', 60, 'dev', 3)] },
    { title: 'Projects', tasks: [T('Build the full-stack project', 240, 'dev', 4), T('Deploy and write the README', 60, 'dev', 2)] },
    { title: 'Interview prep', tasks: [T('DBMS and OS revision', 120, 'acad', 2), T('Mock interview and resume polish', 60, 'life', 2)] },
  ]],
  [/machine|\bml\b|data sci|\bai\b/i, [
    { title: 'Python and NumPy', tasks: [T('Arrays and broadcasting', 60, 'dsa', 2), T('Vectorisation drills', 60, 'dsa', 2)] },
    { title: 'Statistics', tasks: [T('Probability and distributions', 90, 'acad', 3), T('Hypothesis testing', 90, 'acad', 3)] },
    { title: 'Supervised learning', tasks: [T('Linear regression', 90, 'acad', 3), T('Decision trees and random forest', 120, 'acad', 4)] },
    { title: 'Projects', tasks: [T('Dataset analysis', 120, 'dev', 3), T('ML prediction project', 240, 'dev', 4)] },
  ]],
  [/web|react|app|build|project|full/i, [
    { title: 'Plan', tasks: [T('Define features and wireframes', 60, 'dev', 2)] },
    { title: 'Frontend', tasks: [T('Components and routing', 120, 'dev', 3), T('State and API calls', 90, 'dev', 3)] },
    { title: 'Backend', tasks: [T('Schema and REST endpoints', 120, 'dev', 3), T('Auth and validation', 90, 'dev', 3)] },
    { title: 'Ship', tasks: [T('Testing and deployment', 120, 'dev', 3)] },
  ]],
];
const GENERIC = [
  { title: 'Learn the basics', tasks: [T('Survey the topic', 60, 'acad', 2), T('Core concepts', 90, 'acad', 3)] },
  { title: 'Practise', tasks: [T('Guided exercises', 90, 'acad', 3), T('Self-test', 60, 'acad', 3)] },
  { title: 'Apply', tasks: [T('Mini project', 150, 'dev', 4), T('Review and reflect', 30, 'life', 1)] },
];

function clean(ms) {
  if (!Array.isArray(ms)) return null;
  const out = ms.slice(0, 8).map((m) => ({
    title: String(m.title || 'Milestone').slice(0, 80),
    tasks: (m.tasks || []).slice(0, 8).map((t) => ({
      title: String(t.title || 'Task').slice(0, 100),
      minutes: Math.max(15, Math.min(480, Math.round(+t.minutes || 60))),
      category: CATS.includes(t.category) ? t.category : 'acad',
      difficulty: Math.max(1, Math.min(5, Math.round(+t.difficulty || 2))),
    })),
  })).filter((m) => m.tasks.length);
  return out.length ? out : null;
}

export async function decomposeGoal(goal, days) {
  const text = await gemini(
    `Break this goal into milestones and tasks for a student with ${days} days.\nGoal: "${goal}"\n` +
    `Return JSON: {"milestones":[{"title":string,"tasks":[{"title":string,"minutes":number,"category":"dsa"|"dev"|"acad"|"life","difficulty":1-5}]}]}. ` +
    `3-6 milestones, 2-6 tasks each, tasks ordered by dependency, minutes are total effort per task.`,
    { json: true, system: 'You are a planning engine. Output only valid JSON.' }
  );
  if (text) {
    try {
      const ms = clean(JSON.parse(text.replace(/```json|```/g, '').trim()).milestones);
      if (ms) return { milestones: ms, source: 'gemini' };
    } catch { /* fall through */ }
  }
  const tpl = TEMPLATES.find(([re]) => re.test(goal));
  return { milestones: tpl ? tpl[1] : GENERIC, source: 'template' };
}

export async function coachReply(message, ctx) {
  const text = await gemini(
    `User question: ${message}\n\nUser data (JSON):\n${JSON.stringify(ctx)}`,
    { system: 'You are NEXUS Coach. Answer only from the supplied data, explain the reasoning behind schedule changes, be concise (under 120 words) and kind. Never invent numbers.' }
  );
  if (text) return { reply: text.trim(), source: 'gemini' };
  const m = message.toLowerCase();
  const p = ctx.profile;
  let reply;
  if (/why|change|moved|reschedul/.test(m)) reply = ctx.lastChange?.note || 'Nothing has been rescheduled yet. When you mark a task as missed, I explain what moved and why.';
  else if (/focus|best|when/.test(m)) reply = p.best ? `You finish most sessions starting around ${p.best.hour}:00 (${p.best.rate}%). Your weakest hour is ${p.worst ? p.worst.hour + ':00' : 'not clear yet'}. Hard tasks are placed in your best window.` : 'I need about two weeks of logs to find your best focus window.';
  else if (/burn|tired|rest|overwhelm/.test(m)) reply = `Burnout risk is ${ctx.burnout.value}/100 (${ctx.burnout.level}). ${ctx.burnout.value > 25 ? 'Recovery breaks now appear after 90 minutes of work.' : 'Your load looks sustainable.'}`;
  else reply = ctx.top?.length ? `Start with "${ctx.top[0]}". It ranks first on deadline, priority and difficulty. You have ${ctx.pending} pending tasks in total.` : 'You have no pending tasks. Create a goal and I will build a plan.';
  return { reply, source: 'rules' };
}