"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { Activity, Users, Eye, Mail, Cpu, Database, Network, Briefcase, Award, Code, Loader2, Save, CheckCircle2, UserCheck, ArrowRight } from 'lucide-react';

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    projectsCount: 0,
    skillsCount: 0,
    achievementsCount: 0,
    unreadMessages: 0,
    totalMessages: 0
  });
  const [profileId, setProfileId] = useState<string | null>(null);
  const [heroTitle, setHeroTitle] = useState('');
  const [bio, setBio] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [recentEvents, setRecentEvents] = useState<any[]>([]);
  const [totalVisits, setTotalVisits] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    async function fetchStats() {
      try {
        // Profile role & bio
        const { data: profileData } = await supabase
          .from('profile_settings')
          .select('id, hero_title, bio')
          .order('id', { ascending: true })
          .limit(1)
          .maybeSingle();

        if (profileData) {
          setProfileId(profileData.id);
          setHeroTitle(profileData.hero_title || '');
          setBio(profileData.bio || '');
        }

        // Projects
        const { count: projectsCount } = await supabase.from('projects').select('*', { count: 'exact', head: true });
        
        // Skills
        const { count: skillsCount } = await supabase.from('skills').select('*', { count: 'exact', head: true });

        // Achievements
        const { count: achievementsCount } = await supabase.from('achievements').select('*', { count: 'exact', head: true });

        // Messages
        const { count: unreadMessages } = await supabase.from('contact_messages').select('*', { count: 'exact', head: true }).eq('status', 'unread');
        const { count: totalMessages } = await supabase.from('contact_messages').select('*', { count: 'exact', head: true });

        // Recent Traffic Events
        const [recentRes, visitsRes] = await Promise.all([
          supabase.from('portfolio_events').select('*').order('created_at', { ascending: false }).limit(6),
          supabase.from('portfolio_events').select('*', { count: 'exact', head: true }).eq('event_type', 'page_view')
        ]);
        if (!recentRes.error && recentRes.data) setRecentEvents(recentRes.data);
        setTotalVisits(visitsRes.count || 0);

        setStats({
          projectsCount: projectsCount || 0,
          skillsCount: skillsCount || 0,
          achievementsCount: achievementsCount || 0,
          unreadMessages: unreadMessages || 0,
          totalMessages: totalMessages || 0
        });
      } catch (error) {
        console.error("Failed to fetch stats", error);
      } finally {
        setIsLoading(false);
      }
    }
    fetchStats();
  }, []);

  const handleSaveRoleAndBio = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    setProfileMsg(null);
    try {
      if (profileId) {
        const { error } = await supabase
          .from('profile_settings')
          .update({ hero_title: heroTitle, bio })
          .eq('id', profileId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from('profile_settings')
          .insert([{ full_name: 'YASH MARATHE', hero_title: heroTitle, bio }])
          .select('id')
          .single();
        if (error) throw error;
        if (data) setProfileId(data.id);
      }
      setProfileMsg('Role & Bio updated live!');
      setTimeout(() => setProfileMsg(null), 3000);
    } catch (err) {
      console.error('Failed to update role and bio:', err);
      alert('Failed to update Role & Bio. Ensure profile_settings table & RLS policies exist.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  return (
    <div className="max-w-6xl flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-heading uppercase tracking-widest text-foreground">Command Center</h1>
        <p className="text-on-surface-variant font-mono text-sm">System Overview & Analytics</p>
      </div>

      {isLoading ? (
        <div className="h-32 flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard title="Active Projects" value={stats.projectsCount.toString()} icon={Briefcase} trend="ONLINE" />
          <StatCard title="Tracked Skills" value={stats.skillsCount.toString()} icon={Code} trend="MAPPED" />
          <StatCard title="Achievements" value={stats.achievementsCount.toString()} icon={Award} trend="LOGGED" />
          <StatCard 
            title="Unread Inbox" 
            value={`${stats.unreadMessages} / ${stats.totalMessages}`} 
            icon={Mail} 
            trend={stats.unreadMessages > 0 ? "ATTENTION" : "CLEAR"} 
            highlight={stats.unreadMessages > 0}
          />
        </div>
      )}

      {/* Quick Hero Role & Bio Editor (Admin Only) */}
      <form onSubmit={handleSaveRoleAndBio} className="border border-border-glass bg-surface-elevated/30 p-6 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-glass pb-4">
          <div className="flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-primary" />
            <h2 className="font-heading uppercase tracking-wider">Hero Role &amp; Bio</h2>
          </div>
          {profileMsg && (
            <span className="flex items-center gap-1.5 text-xs font-mono text-primary uppercase">
              <CheckCircle2 className="w-4 h-4" />
              {profileMsg}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4">
          <div className="flex flex-col gap-2">
            <label className="text-xs font-mono uppercase text-on-surface-variant tracking-wider">Role (Hero Title)</label>
            <input
              type="text"
              value={heroTitle}
              onChange={(e) => setHeroTitle(e.target.value)}
              required
              placeholder="e.g. AI Systems Engineer & Full Stack Developer"
              className="bg-background border border-border-glass px-4 py-3 text-sm focus:outline-none focus:border-primary transition-colors"
            />
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-xs font-mono uppercase text-on-surface-variant tracking-wider">Bio (Hero Summary)</label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              required
              rows={3}
              placeholder="e.g. Building intelligent systems, scalable architectures, and next-generation robotics."
              className="bg-background border border-border-glass px-4 py-3 text-sm focus:outline-none focus:border-primary transition-colors resize-y"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSavingProfile}
            className="flex items-center gap-2 bg-primary-container text-on-primary-container px-6 py-2.5 text-xs font-mono uppercase tracking-widest hover:bg-primary hover:text-on-primary transition-colors disabled:opacity-50 cursor-pointer"
          >
            {isSavingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {isSavingProfile ? 'Saving...' : 'Update Role & Bio'}
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-4">
        <div className="lg:col-span-2 border border-border-glass bg-surface-elevated/30 p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-border-glass pb-4">
            <div className="flex items-center gap-2">
              <Network className="w-5 h-5 text-primary" />
              <h2 className="font-heading uppercase tracking-wider">Live Traffic Logs ({totalVisits} Visits)</h2>
            </div>
            <Link
              href="/admin/analytics"
              className="text-xs font-mono uppercase text-primary hover:underline flex items-center gap-1"
            >
              <span>Full Analytics</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {recentEvents.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-on-surface-variant/60 font-mono text-sm">
              No visitor events logged yet. Run the analytics SQL &amp; visit your portfolio!
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {recentEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between text-xs font-mono border border-border-glass/60 bg-background/50 px-3 py-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-primary uppercase shrink-0">[{ev.event_type}]</span>
                    <span className="text-on-surface truncate">{ev.target || '/'}</span>
                  </div>
                  <span className="text-on-surface-variant/70 shrink-0 ml-2">
                    {ev.device_type || 'desktop'} • {new Date(ev.created_at).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="border border-border-glass bg-surface-elevated/30 p-6 flex flex-col gap-4">
          <div className="flex items-center gap-2 border-b border-border-glass pb-4">
            <Cpu className="w-5 h-5 text-primary" />
            <h2 className="font-heading uppercase tracking-wider">System Status</h2>
          </div>
          <div className="flex flex-col gap-4 mt-2">
            <StatusRow label="Database Connection" status="ONLINE" />
            <StatusRow label="Row Level Security" status="SECURE" />
            <StatusRow label="Realtime Sockets" status="ACTIVE" />
            <StatusRow label="Asset Storage" status="OK" />
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, trend, highlight = false }: { title: string, value: string, icon: any, trend: string, highlight?: boolean }) {
  return (
    <div className={`border p-6 flex flex-col gap-4 transition-colors ${highlight ? 'border-primary bg-primary/5' : 'border-border-glass bg-surface-elevated/30'}`}>
      <div className="flex justify-between items-start">
        <span className={`text-sm font-mono uppercase tracking-wider ${highlight ? 'text-primary' : 'text-on-surface-variant'}`}>{title}</span>
        <Icon className={`w-5 h-5 ${highlight ? 'text-primary' : 'text-primary/70'}`} />
      </div>
      <div className="flex items-end gap-3 mt-2">
        <span className="text-3xl font-heading">{value}</span>
        <span className={`text-sm font-mono mb-1 ${highlight ? 'text-error animate-pulse' : 'text-primary'}`}>{trend}</span>
      </div>
    </div>
  );
}

function StatusRow({ label, status }: { label: string, status: string }) {
  const isOk = status === 'ONLINE' || status === 'SECURE' || status === 'ACTIVE' || status === 'OK';
  return (
    <div className="flex justify-between items-center text-sm font-mono">
      <span className="text-on-surface-variant">{label}</span>
      <span className={isOk ? "text-primary" : "text-error"}>[{status}]</span>
    </div>
  );
}
