#!/usr/bin/env python3
"""Render a contribution line graph for the last 31 days as SVG, in light and dark.

Replaces the public github-readme-activity-graph service, which was shut down.
Uses only the standard library so the workflow needs no install step.

Environment:
  GITHUB_TOKEN  token for the GraphQL API (the workflow's GITHUB_TOKEN is enough)
  GITHUB_USER   account to graph

Usage: activity_graph.py [output_dir]   (default: dist)
"""

import html
import json
import math
import os
import sys
import urllib.request
from datetime import datetime, timedelta, timezone

DAYS = 31
API_URL = "https://api.github.com/graphql"
QUERY = """
query($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      contributionCalendar {
        weeks { contributionDays { date contributionCount } }
      }
    }
  }
}
"""

THEMES = {
    "light": {
        "bg": "#ffffff", "border": "#d0d7de", "title": "#1f2328", "text": "#656d76",
        "grid": "#eaeef2", "line": "#1a7f37", "point": "#2da44e",
    },
    "dark": {
        "bg": "#0d1117", "border": "#30363d", "title": "#e6edf3", "text": "#8b949e",
        "grid": "#21262d", "line": "#39d353", "point": "#9be9a8",
    },
}
OUTPUTS = {"light": "activity-graph.svg", "dark": "activity-graph-dark.svg"}

WIDTH, HEIGHT = 1000, 340
LEFT, RIGHT, TOP, BOTTOM = 60, 30, 76, 48
FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif"


def fetch(user, token):
    """Return [(date, count)] for the last DAYS days, oldest first."""
    today = datetime.now(timezone.utc).date()
    start = today - timedelta(days=DAYS - 1)
    body = json.dumps({
        "query": QUERY,
        "variables": {"login": user, "from": f"{start}T00:00:00Z", "to": f"{today}T23:59:59Z"},
    }).encode()
    request = urllib.request.Request(API_URL, data=body, headers={
        "Authorization": f"bearer {token}",
        "Content-Type": "application/json",
        "User-Agent": "profile-activity-graph",
    })
    with urllib.request.urlopen(request, timeout=30) as response:
        payload = json.load(response)

    user_data = (payload.get("data") or {}).get("user")
    if payload.get("errors") or not user_data:
        sys.exit(f"GraphQL request failed: {payload.get('errors') or 'user not found'}")

    weeks = user_data["contributionsCollection"]["contributionCalendar"]["weeks"]
    counts = {day["date"]: day["contributionCount"] for week in weeks for day in week["contributionDays"]}
    days = [start + timedelta(days=i) for i in range(DAYS)]
    return [(day, counts.get(day.isoformat(), 0)) for day in days]


def y_axis(peak, ticks=4):
    """Pick a whole-number tick step from 1, 2, 5 x 10^k so the top tick covers peak."""
    raw = max(peak, ticks) / ticks
    magnitude = 10 ** math.floor(math.log10(raw))
    step = next(m * magnitude for m in (1, 2, 5, 10) if raw <= m * magnitude)
    return int(step), ticks


def render(user, series, theme):
    c = THEMES[theme]
    plot_w = WIDTH - LEFT - RIGHT
    plot_h = HEIGHT - TOP - BOTTOM
    step, ticks = y_axis(max(count for _, count in series))
    top = step * ticks

    def x(i):
        return LEFT + i * plot_w / (len(series) - 1)

    def y(value):
        return TOP + plot_h - value / top * plot_h

    first, last = series[0][0], series[-1][0]
    total = sum(count for _, count in series)
    noun = "contribution" if total == 1 else "contributions"
    subtitle = f"{total} {noun}, {first:%b} {first.day} to {last:%b} {last.day}, {last.year}"

    out = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{WIDTH}" height="{HEIGHT}" '
        f'viewBox="0 0 {WIDTH} {HEIGHT}" font-family="{FONT}">',
        "<defs>",
        '<linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">',
        f'<stop offset="0" stop-color="{c["line"]}" stop-opacity="0.35"/>',
        f'<stop offset="1" stop-color="{c["line"]}" stop-opacity="0"/>',
        "</linearGradient>",
        "</defs>",
        f'<rect x="0.5" y="0.5" width="{WIDTH - 1}" height="{HEIGHT - 1}" rx="6" '
        f'fill="{c["bg"]}" stroke="{c["border"]}"/>',
        f'<text x="{LEFT}" y="36" fill="{c["title"]}" font-size="20" font-weight="600">'
        f"{html.escape(user)}'s contribution graph</text>",
        f'<text x="{LEFT}" y="58" fill="{c["text"]}" font-size="13">{subtitle}</text>',
    ]

    for t in range(ticks + 1):
        value = t * step
        gy = y(value)
        out.append(f'<line x1="{LEFT}" y1="{gy:.1f}" x2="{WIDTH - RIGHT}" y2="{gy:.1f}" '
                   f'stroke="{c["grid"]}" stroke-width="1"/>')
        out.append(f'<text x="{LEFT - 12}" y="{gy + 4:.1f}" fill="{c["text"]}" font-size="11" '
                   f'text-anchor="end">{value}</text>')

    for i, (day, _) in enumerate(series):
        out.append(f'<text x="{x(i):.1f}" y="{TOP + plot_h + 22}" fill="{c["text"]}" font-size="11" '
                   f'text-anchor="middle">{day.day}</text>')

    points = " ".join(f"{x(i):.1f},{y(count):.1f}" for i, (_, count) in enumerate(series))
    baseline = y(0)
    out.append(f'<path d="M{x(0):.1f},{baseline:.1f} L{points.replace(" ", " L")} '
               f'L{x(len(series) - 1):.1f},{baseline:.1f} Z" fill="url(#fill)"/>')
    out.append(f'<polyline points="{points}" fill="none" stroke="{c["line"]}" stroke-width="2.5" '
               'stroke-linejoin="round" stroke-linecap="round"/>')
    for i, (_, count) in enumerate(series):
        out.append(f'<circle cx="{x(i):.1f}" cy="{y(count):.1f}" r="3.5" fill="{c["point"]}" '
                   f'stroke="{c["bg"]}" stroke-width="1.5"/>')

    out.append("</svg>")
    return "\n".join(out) + "\n"


def main():
    token = os.environ.get("GITHUB_TOKEN")
    user = os.environ.get("GITHUB_USER")
    if not token or not user:
        sys.exit("GITHUB_TOKEN and GITHUB_USER must both be set")
    out_dir = sys.argv[1] if len(sys.argv) > 1 else "dist"
    os.makedirs(out_dir, exist_ok=True)

    series = fetch(user, token)
    for theme, filename in OUTPUTS.items():
        path = os.path.join(out_dir, filename)
        with open(path, "w", encoding="utf-8") as f:
            f.write(render(user, series, theme))
        print(f"wrote {path}")


if __name__ == "__main__":
    main()
