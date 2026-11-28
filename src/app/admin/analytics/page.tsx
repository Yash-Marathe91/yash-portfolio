"use client";

import { useState, useEffect, useMemo } from 'react';
import { createClient } from '@/lib/supabase/client';
import {
  LineChart,
  Activity,
  Users,
  Eye,
  Mail,
  Download,
  Loader2,
  Smartphone,
  Monitor,
  RefreshCw,
} from 'lucide-react';

interface EventRow {
  id: string;
  event_type: string;
  target: string | null;
  device_type: string | null;
  created_at: string;
}

export default function AdminAnalytics() {
  const supabase = createClient();
  const [events, setEvents] = useState<EventRow[]>([]);
  const [contactCount, setContactCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const fetchAnalytics = async () => {
    setIsLoading(true);
    try {
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
      const [eventsRes, contactRes] = await Promise.all([
        supabase
          .from('portfolio_events')
          .select('*')
          .gte('created_at', thirtyDaysAgo)
          .order('created_at', { ascending: false })
          .limit(1000),
        supabase.from('contact_messages').select('*', { count: 'exact', head: true }),
      ]);

      if (!eventsRes.error && eventsRes.data) {
        setEvents(eventsRes.data);
      }
      setContactCount(contactRes.count || 0);
    } catch (err) {
      console.error('Failed to load analytics:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const stats = useMemo(() => {
    const visits = events.filter((e) => e.event_type === 'page_view').length;
    const projectClicks = events.filter((e) =>
      ['project_open', 'project_demo', 'project_code'].includes(e.event_type)
    ).length;
    const resumeDownloads = events.filter((e) => e.event_type === 'resume_download').length;
    const mobileCount = events.filter((e) => e.device_type === 'mobile').length;
    const desktopCount = events.filter((e) => e.device_type !== 'mobile').length;

    // Group last 14 days visits
    const dailyMap = new Map<string, number>();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().slice(0, 10);
      dailyMap.set(key, 0);
    }
    events
      .filter((e) => e.event_type === 'page_view')
      .forEach((e) => {
        const key = e.created_at.slice(0, 10);
        if (dailyMap.has(key)) {
          dailyMap.set(key, (dailyMap.get(key) || 0) + 1);
        }
      });

    const dailySeries = Array.from(dailyMap.entries()).map(([date, count]) => ({
      date: date.slice(5),
      count,
    }));
    const maxDaily = Math.max(1, ...dailySeries.map((d) => d.count));

    // Top projects
    const projectMap = new Map<string, number>();
    events
      .filter((e) => ['project_open', 'project_demo', 'project_code'].includes(e.event_type) && e.target)
      .forEach((e) => {
        const name = e.target as string;
        projectMap.set(name, (projectMap.get(name) || 0) + 1);
      });
    const topProjects = Array.from(projectMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    // Top social clicks
    const socialMap = new Map<string, number>();
    events
      .filter((e) => e.event_type === 'social_click' && e.target)
      .forEach((e) => {
        const name = e.target as string;
        socialMap.set(name, (socialMap.get(name) || 0) + 1);
      });
    const topSocials = Array.from(socialMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    return {
      visits,
      projectClicks,
      resumeDownloads,
      mobileCount,
      desktopCount,
      dailySeries,
      maxDaily,
      topProjects,
      topSocials,
    };
  }, [events]);

  return (
    <div className="max-w-6xl flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-glass pb-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-heading uppercase tracking-widest text-foreground flex items-center gap-3">
            <LineChart className="w-8 h-8 text-primary" />
            Analytics &amp; Telemetry
          </h1>
          <p className="text-on-surface-variant font-mono text-sm">
            Real-time portfolio traffic, project engagements, and resume downloads (Last 30 Days)
          </p>
        </div>

        <button
          type="button"
          onClick={fetchAnalytics}
          disabled={isLoading}
          className="flex items-center gap-2 border border-border-glass bg-surface-elevated hover:border-primary px-4 py-2.5 text-xs font-mono uppercase tracking-wider cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-primary ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {isLoading ? (
        <div className="h-48 flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatWidget title="Total Visits" value={stats.visits} icon={Users} />
            <StatWidget title="Project Interactions" value={stats.projectClicks} icon={Eye} />
            <StatWidget title="Resume Downloads" value={stats.resumeDownloads} icon={Download} />
            <StatWidget title="Contact Messages" value={contactCount} icon={Mail} />
          </div>

          {/* 14-Day Traffic Bar Chart */}
          <div className="border border-border-glass bg-surface-elevated/30 p-6 flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-glass pb-4">
              <h2 className="font-heading uppercase tracking-wider flex items-center gap-2">
                <Activity className="w-4 h-4 text-primary" />
                Daily Visits (Last 14 Days)
              </h2>
              <div className="flex items-center gap-4 text-xs font-mono text-on-surface-variant">
                <span className="flex items-center gap-1.5">
                  <Monitor className="w-3.5 h-3.5 text-primary" /> Desktop: {stats.desktopCount}
                </span>
                <span className="flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-primary" /> Mobile: {stats.mobileCount}
                </span>
              </div>
            </div>

            <div className="h-52 flex items-end gap-2 pt-4">
              {stats.dailySeries.map((day) => {
                const heightPct = Math.max(6, Math.round((day.count / stats.maxDaily) * 100));
                return (
                  <div key={day.date} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                    <span className="text-[10px] font-mono text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                      {day.count}
                    </span>
                    <div
                      style={{ height: `${day.count === 0 ? 4 : heightPct}%` }}
                      className={`w-full transition-all ${
                        day.count > 0
                          ? 'bg-primary-container hover:bg-primary'
                          : 'bg-border-glass/40'
                      }`}
                      title={`${day.date}: ${day.count} visits`}
                    />
                    <span className="text-[9px] font-mono text-on-surface-variant/70 -rotate-45 sm:rotate-0 origin-center">
                      {day.date}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Top Projects & Top Social Clicks */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="border border-border-glass bg-surface-elevated/30 p-6 flex flex-col gap-4">
              <h2 className="font-heading uppercase tracking-wider border-b border-border-glass pb-3">
                Most Engaged Projects
              </h2>
              {stats.topProjects.length === 0 ? (
                <p className="text-xs font-mono text-on-surface-variant/60 py-4">
                  No project clicks recorded yet.
                </p>
              ) : (
                <div className="flex flex-col gap-3">
                  {stats.topProjects.map(([name, count]) => (
                    <div key={name} className="flex items-center justify-between text-sm font-mono">
                      <span className="text-on-surface truncate pr-4">{name}</span>
                      <span className="text-primary border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-xs">
                        {count} clicks
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border border-border-glass bg-surface-elevated/30 p-6 flex flex-col gap-4">
              <h2 className="font-heading uppercase tracking-wider border-b border-border-glass pb-3">
                Top Platform Link Clicks
              </h2>
              {stats.topSocials.length === 0 ? (
                <p className="text-xs font-mono text-on-surface-variant/60 py-4">
                  No social link clicks recorded yet.
                </p>
              ) : (
                <div className="flex flex-col gap-3">
                  {stats.topSocials.map(([name, count]) => (
                    <div key={name} className="flex items-center justify-between text-sm font-mono">
                      <span className="text-on-surface truncate pr-4">{name}</span>
                      <span className="text-primary border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-xs">
                        {count} clicks
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function StatWidget({ title, value, icon: Icon }: { title: string; value: number; icon: any }) {
  return (
    <div className="border border-border-glass bg-surface-elevated/30 p-6 flex flex-col gap-4">
      <div className="flex justify-between items-start">
        <span className="text-on-surface-variant text-sm font-mono uppercase tracking-wider">
          {title}
        </span>
        <Icon className="w-5 h-5 text-primary/70" />
      </div>
      <div className="flex items-end gap-3 mt-2">
        <span className="text-3xl font-heading">{value}</span>
      </div>
    </div>
  );
}
