import { google } from '@ai-sdk/google';
import { streamText } from 'ai';
import { createClient } from '@/lib/supabase/server';

// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

export async function POST(req: Request) {
  const { messages } = await req.json();

  const supabase = await createClient();

  // Fetch complete real-time CMS context in parallel
  const [profileRes, projectsRes, categoriesRes, skillsRes, achievementsRes, socialsRes] =
    await Promise.all([
      supabase
        .from('profile_settings')
        .select('*')
        .order('id', { ascending: true })
        .limit(1)
        .maybeSingle(),
      supabase
        .from('projects')
        .select('title, short_description, long_description, category, live_url, github_url, metrics')
        .eq('status', 'published')
        .order('sort_order', { ascending: true }),
      supabase
        .from('skill_categories')
        .select('id, name')
        .order('sort_order', { ascending: true }),
      supabase
        .from('skills')
        .select('name, category_id')
        .order('sort_order', { ascending: true }),
      supabase
        .from('achievements')
        .select('title, issuer, type, description, issue_date')
        .order('order_index', { ascending: true, nullsFirst: false }),
      supabase
        .from('social_profiles')
        .select('platform_name, profile_url')
        .eq('is_visible', true)
        .order('sort_order', { ascending: true }),
    ]);

  const profile = profileRes.data;
  const projects = projectsRes.data || [];
  const categories = categoriesRes.data || [];
  const skills = skillsRes.data || [];
  const achievements = achievementsRes.data || [];
  const socials = socialsRes.data || [];

  const projectsSummary =
    projects
      .map((p) => {
        const metrics = Array.isArray(p.metrics) && p.metrics.length > 0 ? ` [${p.metrics.join(', ')}]` : '';
        const links = [p.live_url ? `Live: ${p.live_url}` : '', p.github_url ? `Code: ${p.github_url}` : '']
          .filter(Boolean)
          .join(', ');
        return `- ${p.title} (${p.category || 'Full Stack'}): ${p.short_description || p.long_description || ''}${metrics}${links ? ` (${links})` : ''}`;
      })
      .join('\n') || 'None listed.';

  const groupedSkills =
    categories
      .map((cat) => {
        const catSkills = skills.filter((s) => s.category_id === cat.id).map((s) => s.name);
        return catSkills.length > 0 ? `${cat.name}: ${catSkills.join(', ')}` : null;
      })
      .filter(Boolean)
      .join(' | ') || skills.map((s) => s.name).join(', ') || 'None listed.';

  const achievementsSummary =
    achievements
      .map((a) => `- ${a.title} (${a.type}) by ${a.issuer}${a.description ? `: ${a.description}` : ''}`)
      .join('\n') || 'None listed.';

  const socialsSummary =
    socials.map((s) => `${s.platform_name}: ${s.profile_url}`).join(' | ') || 'None listed.';

  const systemPrompt = `You are the AI Assistant for ${profile?.full_name || 'Yash Marathe'}, ${profile?.hero_title || 'AI Systems Engineer & Full Stack Developer'}.
You answer questions from recruiters, hiring managers, and developers about Yash based strictly on the following live database knowledge base.

Knowledge Base:
- Name: ${profile?.full_name || 'Yash Marathe'}
- Role: ${profile?.hero_title || 'AI Systems Engineer & Full Stack Developer'}
- Availability: ${profile?.availability_status || 'Available for opportunities'}
- Bio: ${profile?.bio || 'Building intelligent systems and scalable full-stack architectures.'}
- Contact Email: ${profile?.contact_email || 'Available via the contact form'}
- Resume URL: ${profile?.resume_file_url || 'Available on the portfolio hero section'}
- Platform Links: ${socialsSummary}

Skills (by Category):
${groupedSkills}

Published Projects:
${projectsSummary}

Achievements, Internships & Certifications:
${achievementsSummary}

Instructions:
- Tone: Professional, technical, concise, like a high-tech command-line terminal output.
- Always be polite and helpful, and share exact project links or platform URLs from the Knowledge Base when relevant.
- If a user asks a question not covered by the Knowledge Base, say: "Data not found in current knowledge base. Please initialize contact via the form."`;

  // Sanitize messages to ensure 'content' is a string, which is required by streamText
  const formattedMessages = messages.map((m: any) => {
    if (m.role === 'assistant' && m.parts) {
      return {
        role: m.role,
        content: m.parts.filter((p: any) => p.type === 'text').map((p: any) => p.text).join(''),
      };
    }
    return {
      role: m.role,
      content: m.content || '',
    };
  });

  const result = streamText({
    model: google('gemini-2.5-flash'),
    system: systemPrompt,
    messages: formattedMessages,
  });

  return result.toUIMessageStreamResponse();
}
