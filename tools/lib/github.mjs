const CALENDAR = "https://github.com/users";
const API = "https://api.github.com";

const DAY = /data-date="(\d{4}-\d{2}-\d{2})"[\s\S]*?<tool-tip[^>]*>([^<]*)<\/tool-tip>/g;

async function fetchText(url) {
  const response = await fetch(url, {
    headers: {
      Accept: "text/html",
      "Accept-Language": "en-US,en;q=0.9",
      "User-Agent": "profile-generators",
    },
  });
  if (!response.ok) throw new Error(`GitHub ${response.status}: ${url}`);
  return response.text();
}

function parseCalendar(html) {
  const days = new Map();
  for (const [, date, label] of html.matchAll(DAY)) {
    const count = /^\s*No\b/i.test(label) ? 0 : Number.parseInt(label, 10) || 0;
    days.set(date, count);
  }
  return days;
}

async function loadDays(username, startYear, today) {
  const days = new Map();
  const lastYear = Number(today.slice(0, 4));
  for (let year = startYear; year <= lastYear; year++) {
    const from = `${year}-01-01`;
    const to = `${year}-12-31`;
    const url = `${CALENDAR}/${encodeURIComponent(username)}/contributions?from=${from}&to=${to}`;
    for (const [date, count] of parseCalendar(await fetchText(url))) {
      if (date >= from && date <= today) days.set(date, count);
    }
  }
  return [...days].sort(([a], [b]) => a.localeCompare(b));
}

async function loadRepos(username, token) {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "profile-generators",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const repos = [];
  for (let page = 1; ; page++) {
    const url = `${API}/users/${encodeURIComponent(username)}/repos?per_page=100&type=owner&page=${page}`;
    const response = await fetch(url, { headers });
    if (!response.ok) throw new Error(`GitHub REST ${response.status}: ${await response.text()}`);
    const batch = await response.json();
    repos.push(...batch);
    if (batch.length < 100) return repos;
  }
}

export async function loadStats({ username, startYear, utcOffsetMinutes, token = null }) {
  const today = new Date(Date.now() + utcOffsetMinutes * 60_000).toISOString().slice(0, 10);
  const days = await loadDays(username, startYear, today);
  if (!days.length) throw new Error("GitHub returned no contribution days");

  const total = days.reduce((sum, [, count]) => sum + count, 0);
  let cursor = days.length - 1;
  if (days[cursor][0] === today && days[cursor][1] === 0) cursor--;
  let currentStreak = 0;
  while (cursor >= 0 && days[cursor][1] > 0) {
    currentStreak++;
    cursor--;
  }

  const repos = await loadRepos(username, token);
  const owned = repos.filter((repo) => !repo.fork);
  return {
    days,
    total,
    currentStreak,
    stars: owned.reduce((sum, repo) => sum + repo.stargazers_count, 0),
    activeRepos: owned.filter((repo) => !repo.archived).length,
    since: startYear,
  };
}
