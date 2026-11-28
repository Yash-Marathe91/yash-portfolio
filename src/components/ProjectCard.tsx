import { Project } from '@/data/projects';
import ProjectCardClient, { RepoPreview } from './ProjectCardClient';

function cleanReadmeLines(raw: string): string {
  return raw
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/<img[^>]*>/gi, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .split('\n')
    .map((line) => line.trimEnd())
    .filter((line) => line.trim().length > 0 && !line.trim().startsWith('[![') && !line.trim().startsWith('---'))
    .slice(0, 14)
    .join('\n');
}

function getGitHubHeaders(accept?: string): HeadersInit {
  const headers: Record<string, string> = {
    'User-Agent': 'yash-portfolio',
  };
  if (accept) headers['Accept'] = accept;
  if (process.env.GITHUB_TOKEN) {
    headers['Authorization'] = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
}

async function getRepoData(repo: string) {
  if (!repo) return null;
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}`, {
      headers: getGitHubHeaders('application/vnd.github+json'),
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

async function getRepoPreview(repoPath: string): Promise<RepoPreview | null> {
  if (!repoPath) return null;

  try {
    const readmeRes = await fetch(`https://api.github.com/repos/${repoPath}/readme`, {
      headers: getGitHubHeaders('application/vnd.github.raw+json'),
      next: { revalidate: 3600 },
    });
    if (!readmeRes.ok) return null;

    const raw = await readmeRes.text();
    const cleaned = cleanReadmeLines(raw);
    if (!cleaned.trim()) return null;

    return {
      kind: 'readme',
      title: 'README.md',
      snippet: cleaned,
      fullContent: raw.slice(0, 6000),
    };
  } catch {
    return null;
  }
}

export default async function ProjectCard({
  project,
  index = 0,
}: {
  project: Project;
  index?: number;
}) {
  const repoPath =
    project.github
      ?.replace(/^https?:\/\/(www\.)?github\.com\//, '')
      .replace(/\/$/, '') || '';

  const githubUrl = project.github?.startsWith('http')
    ? project.github
    : project.github
    ? `https://github.com/${project.github}`
    : '#';

  const [repoData, repoPreview] = await Promise.all([
    getRepoData(repoPath),
    getRepoPreview(repoPath),
  ]);

  return (
    <ProjectCardClient
      project={project}
      index={index}
      repoData={repoData}
      repoPreview={repoPreview}
      githubUrl={githubUrl}
    />
  );
}
