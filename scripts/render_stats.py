#!/usr/bin/env python3
"""Render the profile statistics panel as a local SVG.

Usage:
    GITHUB_TOKEN=$(gh auth token) python3 scripts/render_stats.py
"""
import html
import json
import os
import subprocess
import urllib.request
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
LOGIN = "evreniel"
QUERY = """query {
  user(login: "%s") {
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      totalRepositoriesWithContributedCommits
    }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) {
      totalCount
      nodes { stargazers { totalCount } }
    }
  }
}""" % LOGIN

SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif"
MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"


def token():
    value = os.environ.get("GITHUB_TOKEN")
    if value:
        return value
    return subprocess.check_output(["gh", "auth", "token"], text=True).strip()


def get_json(request):
    with urllib.request.urlopen(request, timeout=60) as response:
        return json.load(response)


def fetch_user():
    body = json.dumps({"query": QUERY}).encode()
    request = urllib.request.Request(
        "https://api.github.com/graphql",
        data=body,
        headers={"Authorization": "Bearer %s" % token(), "Content-Type": "application/json"},
    )
    payload = get_json(request)
    if "errors" in payload:
        raise SystemExit(payload["errors"])
    return payload["data"]["user"]


def fetch_days():
    today = date.today()
    days = []
    for year in range(2023, today.year + 1):
        url = "https://github-contributions-api.jogruber.de/v4/%s?y=%d" % (LOGIN, year)
        payload = get_json(urllib.request.Request(url))
        days.extend(payload.get("contributions", []))
    days = [day for day in days if day["date"] <= today.isoformat()]
    return sorted(days, key=lambda day: day["date"])


def streaks(days):
    current = 0
    for day in reversed(days):
        if day["count"] == 0:
            break
        current += 1
    longest = run = 0
    for day in days:
        run = run + 1 if day["count"] else 0
        longest = max(longest, run)
    return current, longest


def stats_svg(user, days):
    collection = user["contributionsCollection"]
    current, longest = streaks(days)
    stars = sum(node["stargazers"]["totalCount"] for node in user["repositories"]["nodes"])
    rows = [
        ("TOTAL CONTRIBUTIONS", sum(day["count"] for day in days)),
        ("CURRENT STREAK", current),
        ("LONGEST STREAK", longest),
        ("STARS", stars),
        ("COMMITS (1Y)", collection["totalCommitContributions"]),
        ("PULL REQUESTS (1Y)", collection["totalPullRequestContributions"]),
        ("ISSUES (1Y)", collection["totalIssueContributions"]),
        ("CONTRIBUTED TO (1Y)", collection["totalRepositoriesWithContributedCommits"]),
        ("PUBLIC REPOS", user["repositories"]["totalCount"]),
    ]
    parts = [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 240" width="1200" height="240" role="img" aria-labelledby="stats-title stats-desc">',
        '<title id="stats-title">GitHub statistics</title>',
        '<desc id="stats-desc">Monochrome panel with contribution totals, streaks, stars, commits, pull requests, issues, contributed repositories, and public repository count.</desc>',
        '<rect x="0.5" y="0.5" width="1199" height="239" rx="18" fill="#0A0A0A" stroke="#232323"/>',
        '<text x="32" y="34" font-family="%s" font-size="14" letter-spacing="2" fill="#888888">GITHUB STATISTICS</text>' % SANS,
        '<text x="1168" y="34" font-family="%s" font-size="10" letter-spacing="1.5" text-anchor="end" fill="#555555">SINCE 2023</text>' % SANS,
        '<line x1="32" y1="52" x2="1168" y2="52" stroke="#232323"/>',
    ]
    for index, (label, value) in enumerate(rows):
        column, row = index % 3, index // 3
        x = 32 + column * 384
        label_y = 74 + row * 58
        value_y = 102 + row * 58
        if column:
            parts.append('<line x1="%d" y1="60" x2="%d" y2="232" stroke="#1A1A1A"/>' % (x - 16, x - 16))
        parts.append('<text x="%d" y="%d" font-family="%s" font-size="12" letter-spacing="1.2" fill="#888888">%s</text>' % (x, label_y, SANS, html.escape(label)))
        parts.append('<text x="%d" y="%d" font-family="%s" font-size="32" fill="#FFFFFF">%s</text>' % (x, value_y, MONO, format(value, ",")))
    parts.append("</svg>")
    return "\n".join(parts) + "\n"


def main():
    user = fetch_user()
    days = fetch_days()
    ASSETS.mkdir(exist_ok=True)
    (ASSETS / "stats.svg").write_text(stats_svg(user, days))
    print("wrote assets/stats.svg")


if __name__ == "__main__":
    main()
