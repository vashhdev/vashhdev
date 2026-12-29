/** The few GitHub API calls Noddy needs. */
const API = "https://api.github.com";
const LEVELS = ["NONE", "FIRST_QUARTILE", "SECOND_QUARTILE", "THIRD_QUARTILE", "FOURTH_QUARTILE"];

export async function call(path, token, { method = "GET", body } = {}) {
  const response = await fetch(API + path, {
    method,
    headers: { authorization: `Bearer ${token}`, accept: "application/vnd.github+json", "user-agent": "noddy" },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error(`${method} ${path} failed: ${response.status}`);
  return response.json();
}

/** [{ date, level }] for the last 230 days: 26 weeks, plus the older yards his diary and the rain refer to. */
export async function contributions(user, token, now) {
  const query = `query($user:String!,$from:DateTime!,$to:DateTime!){user(login:$user){contributionsCollection(from:$from,to:$to){contributionCalendar{weeks{contributionDays{date contributionLevel}}}}}}`;
  const variables = { user, from: new Date(now - 230 * 864e5).toISOString(), to: new Date(now).toISOString() };
  const { data, errors } = await call("/graphql", token, { method: "POST", body: { query, variables } });
  if (errors || !data?.user) throw new Error(`could not read contributions: ${JSON.stringify(errors ?? "no such user")}`);
  return data.user.contributionsCollection.contributionCalendar.weeks
    .flatMap((w) => w.contributionDays)
    .map((d) => ({ date: d.date, level: LEVELS.indexOf(d.contributionLevel) }));
}

export const recentIssues = (repo, token, now) =>
  call(`/repos/${repo}/issues?state=all&sort=created&direction=desc&per_page=100&since=${new Date(now - 8 * 864e5).toISOString()}`, token);
