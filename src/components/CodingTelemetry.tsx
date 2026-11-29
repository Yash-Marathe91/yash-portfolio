import { Code2, Star, GitBranch, Trophy } from "lucide-react";

interface CodingTelemetryProps {
  githubUsername?: string;
  leetcodeUsername?: string;
}

async function fetchGitHubTelemetry(username: string) {
  if (!username) return null;
  try {
    const headers: Record<string, string> = {
      "User-Agent": "yash-portfolio",
      Accept: "application/vnd.github+json",
    };
    if (process.env.GITHUB_TOKEN) {
      headers["Authorization"] = `Bearer ${process.env.GITHUB_TOKEN}`;
    }

    const [userRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${username}`, {
        headers,
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(3500),
      }),
      fetch(`https://api.github.com/users/${username}/repos?per_page=100&sort=updated`, {
        headers,
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(3500),
      }),
    ]);

    if (!userRes.ok) return null;
    const user = await userRes.json();
    const repos = reposRes.ok ? await reposRes.json() : [];

    let totalStars = 0;
    const langCounts = new Map<string, number>();

    if (Array.isArray(repos)) {
      repos.forEach((r: any) => {
        totalStars += r.stargazers_count || 0;
        if (r.language) {
          langCounts.set(r.language, (langCounts.get(r.language) || 0) + 1);
        }
      });
    }

    const topLanguages = Array.from(langCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([lang]) => lang);

    return {
      publicRepos: user.public_repos ?? 0,
      followers: user.followers ?? 0,
      totalStars,
      topLanguages,
    };
  } catch {
    return null;
  }
}

async function fetchLeetCodeTelemetry(username: string) {
  if (!username) return null;
  try {
    const res = await fetch("https://leetcode.com/graphql", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "yash-portfolio",
      },
      body: JSON.stringify({
        query: `
          query getUserProfile($username: String!) {
            matchedUser(username: $username) {
              submitStats: submitStatsGlobal {
                acSubmissionNum {
                  difficulty
                  count
                }
              }
            }
          }
        `,
        variables: { username },
      }),
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(3500),
    });

    if (!res.ok) return null;
    const json = await res.json();
    const stats = json?.data?.matchedUser?.submitStats?.acSubmissionNum;
    if (!Array.isArray(stats)) return null;

    const all = stats.find((s: any) => s.difficulty === "All")?.count ?? 0;
    const easy = stats.find((s: any) => s.difficulty === "Easy")?.count ?? 0;
    const medium = stats.find((s: any) => s.difficulty === "Medium")?.count ?? 0;
    const hard = stats.find((s: any) => s.difficulty === "Hard")?.count ?? 0;

    return { all, easy, medium, hard };
  } catch {
    return null;
  }
}

export default async function CodingTelemetry({
  githubUsername = "Yash-Marathe91",
  leetcodeUsername = "yash_still_exists",
}: CodingTelemetryProps) {
  const [gh, lc] = await Promise.all([
    fetchGitHubTelemetry(githubUsername),
    fetchLeetCodeTelemetry(leetcodeUsername),
  ]);

  if (!gh && !lc) return null;

  return (
    <div className="w-full border border-border-glass bg-surface-elevated/40 p-4 sm:p-6 flex flex-col gap-4 mt-4 sm:mt-8">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-glass/70 pb-3">
        <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-primary">
          <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
          <span>Live Engineering Telemetry</span>
        </div>
        {gh && gh.topLanguages.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {gh.topLanguages.map((lang) => (
              <span
                key={lang}
                className="text-[10px] font-mono uppercase px-2 py-0.5 bg-background border border-border-glass text-on-surface-variant"
              >
                {lang}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {gh && (
          <>
            <div className="border border-border-glass/70 bg-background/60 p-3 sm:p-4 flex flex-col gap-1">
              <span className="text-[10px] sm:text-xs font-mono uppercase text-on-surface-variant flex items-center gap-1.5">
                <GitBranch className="w-3.5 h-3.5 text-primary" /> Public Repos
              </span>
              <span className="text-xl sm:text-2xl font-heading text-foreground">
                {gh.publicRepos}
              </span>
            </div>
            <div className="border border-border-glass/70 bg-background/60 p-3 sm:p-4 flex flex-col gap-1">
              <span className="text-[10px] sm:text-xs font-mono uppercase text-on-surface-variant flex items-center gap-1.5">
                <Star className="w-3.5 h-3.5 text-primary" /> GitHub Stars
              </span>
              <span className="text-xl sm:text-2xl font-heading text-foreground">
                {gh.totalStars}
              </span>
            </div>
          </>
        )}

        {lc && (
          <>
            <div className="border border-border-glass/70 bg-background/60 p-3 sm:p-4 flex flex-col gap-1">
              <span className="text-[10px] sm:text-xs font-mono uppercase text-on-surface-variant flex items-center gap-1.5">
                <Code2 className="w-3.5 h-3.5 text-primary" /> LeetCode Solved
              </span>
              <span className="text-xl sm:text-2xl font-heading text-foreground">
                {lc.all}
              </span>
            </div>
            <div className="border border-border-glass/70 bg-background/60 p-3 sm:p-4 flex flex-col gap-1">
              <span className="text-[10px] sm:text-xs font-mono uppercase text-on-surface-variant flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-primary" /> DSA Breakdown
              </span>
              <span className="text-xs sm:text-sm font-mono text-on-surface mt-1">
                <span className="text-emerald-400">{lc.easy}E</span> •{" "}
                <span className="text-amber-400">{lc.medium}M</span> •{" "}
                <span className="text-primary">{lc.hard}H</span>
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
