"use client";

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import {
  Loader2,
  UploadCloud,
  Plus,
  Trash2,
  Save,
  Globe,
  Eye,
  EyeOff,
  CheckCircle2,
  Image as ImageIcon,
  ExternalLink,
} from 'lucide-react';
import { useAdminToast } from './AdminToast';

export interface SocialProfile {
  id: string;
  platform_name: string;
  profile_url: string;
  logo_url: string | null;
  icon_key: string | null;
  sort_order: number;
  is_visible: boolean;
  show_in_footer: boolean;
}

export default function SocialProfilesManager() {
  const { showToast, ToastContainer } = useAdminToast();
  const supabase = createClient();
  const [profiles, setProfiles] = useState<SocialProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [isUploadingNew, setIsUploadingNew] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [newProfile, setNewProfile] = useState({
    platform_name: '',
    profile_url: '',
    logo_url: '',
    sort_order: 0,
    is_visible: true,
    show_in_footer: false,
  });

  useEffect(() => {
    fetchSocialProfiles();
  }, []);

  const showNotice = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 3000);
  };

  const fetchSocialProfiles = async () => {
    try {
      const { data, error } = await supabase
        .from('social_profiles')
        .select('*')
        .order('sort_order', { ascending: true });

      if (error) throw error;
      setProfiles(data || []);
      setNewProfile((prev) => ({
        ...prev,
        sort_order: (data?.length || 0) + 1,
      }));
    } catch (error) {
      console.error('Error fetching social profiles:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const uploadLogoFile = async (file: File): Promise<string> => {
    const fileExt = file.name.split('.').pop() || 'png';
    const fileName = `logo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${fileExt}`;
    const filePath = `social-logos/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('portfolio-assets')
      .upload(filePath, file, { upsert: true, contentType: file.type || 'image/png' });

    if (uploadError) throw uploadError;

    const {
      data: { publicUrl },
    } = supabase.storage.from('portfolio-assets').getPublicUrl(filePath);

    return publicUrl;
  };

  const handleNewLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingNew(true);
    try {
      const publicUrl = await uploadLogoFile(file);
      setNewProfile((prev) => ({ ...prev, logo_url: publicUrl }));
      showNotice('Logo uploaded! Click "Add Platform" to save.');
    } catch (err) {
      console.error('Logo upload failed:', err);
      showToast('Failed to upload PNG logo. Check portfolio-assets bucket permissions.', 'error');
    } finally {
      setIsUploadingNew(false);
      e.target.value = '';
    }
  };

  const handleExistingLogoUpload = async (
    id: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingId(id);
    try {
      const publicUrl = await uploadLogoFile(file);
      const { error } = await supabase
        .from('social_profiles')
        .update({ logo_url: publicUrl })
        .eq('id', id);

      if (error) throw error;

      setProfiles((prev) =>
        prev.map((p) => (p.id === id ? { ...p, logo_url: publicUrl } : p))
      );
      showNotice('Platform PNG logo updated!');
    } catch (err) {
      console.error('Logo update failed:', err);
      showToast('Failed to upload PNG logo.', 'error');
    } finally {
      setUploadingId(null);
      e.target.value = '';
    }
  };

  const handleAddProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProfile.platform_name.trim() || !newProfile.profile_url.trim()) return;
    setIsAdding(true);
    try {
      const { data, error } = await supabase
        .from('social_profiles')
        .insert([
          {
            platform_name: newProfile.platform_name.trim(),
            profile_url: newProfile.profile_url.trim(),
            logo_url: newProfile.logo_url.trim() || null,
            icon_key: newProfile.platform_name.trim().toLowerCase().replace(/\s+/g, ''),
            sort_order: Number(newProfile.sort_order) || 0,
            is_visible: newProfile.is_visible,
            show_in_footer: newProfile.show_in_footer,
          },
        ])
        .select()
        .single();

      if (error) throw error;
      if (data) {
        const updated = [...profiles, data].sort((a, b) => a.sort_order - b.sort_order);
        setProfiles(updated);
        setNewProfile({
          platform_name: '',
          profile_url: '',
          logo_url: '',
          sort_order: updated.length + 1,
          is_visible: true,
          show_in_footer: false,
        });
        showNotice('New platform profile added!');
      }
    } catch (err) {
      console.error('Error adding social profile:', err);
      showToast('Failed to add platform profile. Make sure social_profiles table exists.', 'error');
    } finally {
      setIsAdding(false);
    }
  };

  const handleFieldChange = (
    id: string,
    field: keyof SocialProfile,
    value: string | number | boolean
  ) => {
    setProfiles((prev) =>
      prev.map((p) => (p.id === id ? { ...p, [field]: value } : p))
    );
  };

  const handleSaveRow = async (item: SocialProfile) => {
    setSavingId(item.id);
    try {
      const { error } = await supabase
        .from('social_profiles')
        .update({
          platform_name: item.platform_name.trim(),
          profile_url: item.profile_url.trim(),
          logo_url: item.logo_url || null,
          sort_order: Number(item.sort_order) || 0,
          is_visible: item.is_visible,
          show_in_footer: item.show_in_footer,
        })
        .eq('id', item.id);

      if (error) throw error;
      setProfiles((prev) => [...prev].sort((a, b) => a.sort_order - b.sort_order));
      showNotice(`${item.platform_name} updated!`);
    } catch (err) {
      console.error('Error updating social profile:', err);
      showToast('Failed to update platform profile.', 'error');
    } finally {
      setSavingId(null);
    }
  };

  const handleDeleteRow = async (id: string, name: string) => {
    if (!confirm(`Remove ${name} from your portfolio?`)) return;
    try {
      const { error } = await supabase.from('social_profiles').delete().eq('id', id);
      if (error) throw error;
      setProfiles((prev) => prev.filter((p) => p.id !== id));
      showNotice(`${name} removed.`);
    } catch (err) {
      console.error('Error deleting social profile:', err);
      showToast('Failed to delete platform profile.', 'error');
    }
  };

  return (
    <div id="social-profiles" className="bg-surface border border-border-glass p-6 md:p-8 flex flex-col gap-6 relative overflow-hidden">
      <ToastContainer />
      <div className="absolute top-0 left-0 w-1 h-full bg-primary" />

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-glass pb-4">
        <div>
          <h2 className="text-xl font-heading uppercase flex items-center gap-2">
            <Globe className="w-5 h-5 text-primary" />
            Platform Profiles &amp; Logos
          </h2>
          <p className="text-xs font-mono text-on-surface-variant mt-1">
            Add, reorder, or edit platform URLs and upload custom .PNG logos shown on the portfolio.
          </p>
        </div>

        {statusMsg && (
          <div className="flex items-center gap-2 text-xs font-mono uppercase text-primary bg-primary/10 border border-primary/30 px-3 py-1.5">
            <CheckCircle2 className="w-4 h-4" />
            <span>{statusMsg}</span>
          </div>
        )}
      </div>

      {/* Add New Platform Form */}
      <form
        onSubmit={handleAddProfile}
        className="bg-background/60 border border-border-glass p-4 md:p-5 flex flex-col gap-4"
      >
        <div className="text-xs font-mono uppercase tracking-wider text-primary flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Add New Platform
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-3 flex flex-col gap-1.5">
            <label className="text-[11px] font-mono uppercase text-on-surface-variant">
              Platform Name
            </label>
            <input
              type="text"
              value={newProfile.platform_name}
              onChange={(e) =>
                setNewProfile({ ...newProfile, platform_name: e.target.value })
              }
              placeholder="e.g. LinkedIn"
              required
              className="bg-background border border-border-glass px-3 py-2.5 text-sm focus:outline-none focus:border-primary"
            />
          </div>

          <div className="md:col-span-5 flex flex-col gap-1.5">
            <label className="text-[11px] font-mono uppercase text-on-surface-variant">
              Profile URL
            </label>
            <input
              type="url"
              value={newProfile.profile_url}
              onChange={(e) =>
                setNewProfile({ ...newProfile, profile_url: e.target.value })
              }
              placeholder="https://linkedin.com/in/..."
              required
              className="bg-background border border-border-glass px-3 py-2.5 text-sm focus:outline-none focus:border-primary"
            />
          </div>

          <div className="md:col-span-2 flex flex-col gap-1.5">
            <label className="text-[11px] font-mono uppercase text-on-surface-variant">
              Order
            </label>
            <input
              type="number"
              value={newProfile.sort_order}
              onChange={(e) =>
                setNewProfile({
                  ...newProfile,
                  sort_order: parseInt(e.target.value, 10) || 0,
                })
              }
              className="bg-background border border-border-glass px-3 py-2.5 text-sm focus:outline-none focus:border-primary"
            />
          </div>

          <div className="md:col-span-2 flex flex-col gap-1.5">
            <label className="text-[11px] font-mono uppercase text-on-surface-variant">
              .PNG Logo
            </label>
            <label className="relative flex items-center justify-center gap-2 bg-surface-elevated border border-border-glass hover:border-primary px-3 py-2.5 text-xs font-mono uppercase cursor-pointer transition-colors">
              {isUploadingNew ? (
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
              ) : newProfile.logo_url ? (
                <img
                  src={newProfile.logo_url}
                  alt="Preview"
                  className="w-4 h-4 object-contain"
                />
              ) : (
                <UploadCloud className="w-4 h-4 text-primary" />
              )}
              <span>{newProfile.logo_url ? 'Change PNG' : 'Upload PNG'}</span>
              <input
                type="file"
                accept="image/png,image/webp,image/svg+xml"
                onChange={handleNewLogoUpload}
                disabled={isUploadingNew}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <div className="flex items-center gap-6 text-xs font-mono text-on-surface-variant">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={newProfile.is_visible}
                onChange={(e) =>
                  setNewProfile({ ...newProfile, is_visible: e.target.checked })
                }
                className="accent-primary"
              />
              <span>Visible on Portfolio</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={newProfile.show_in_footer}
                onChange={(e) =>
                  setNewProfile({ ...newProfile, show_in_footer: e.target.checked })
                }
                className="accent-primary"
              />
              <span>Show in Footer</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={isAdding || isUploadingNew}
            className="flex items-center gap-2 bg-primary-container text-on-primary-container px-5 py-2.5 text-xs font-mono uppercase tracking-widest hover:bg-primary hover:text-on-primary transition-colors disabled:opacity-50 cursor-pointer"
          >
            {isAdding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            {isAdding ? 'Adding...' : 'Add Platform'}
          </button>
        </div>
      </form>

      {/* Existing Platform Profiles List */}
      {isLoading ? (
        <div className="py-10 flex items-center justify-center">
          <Loader2 className="w-6 h-6 text-primary animate-spin" />
        </div>
      ) : profiles.length === 0 ? (
        <div className="py-8 text-center text-sm font-mono text-on-surface-variant border border-dashed border-border-glass">
          No platform profiles found. Run the SQL seed query or add a platform above.
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {profiles.map((item) => (
            <div
              key={item.id}
              className="border border-border-glass bg-background/40 p-4 flex flex-col gap-3"
            >
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                {/* Logo Preview + Upload */}
                <div className="md:col-span-2 flex items-center gap-3">
                  <div className="w-10 h-10 shrink-0 border border-border-glass bg-surface-elevated flex items-center justify-center overflow-hidden p-1.5">
                    {item.logo_url ? (
                      <img
                        src={item.logo_url}
                        alt={item.platform_name}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <ImageIcon className="w-4 h-4 text-on-surface-variant/50" />
                    )}
                  </div>
                  <label className="text-[11px] font-mono uppercase text-primary hover:underline cursor-pointer flex items-center gap-1">
                    {uploadingId === item.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <UploadCloud className="w-3.5 h-3.5" />
                    )}
                    <span>{item.logo_url ? 'Replace' : 'Upload PNG'}</span>
                    <input
                      type="file"
                      accept="image/png,image/webp,image/svg+xml"
                      onChange={(e) => handleExistingLogoUpload(item.id, e)}
                      disabled={uploadingId === item.id}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* Platform Name */}
                <div className="md:col-span-2">
                  <input
                    type="text"
                    value={item.platform_name}
                    onChange={(e) =>
                      handleFieldChange(item.id, 'platform_name', e.target.value)
                    }
                    className="w-full bg-background border border-border-glass px-3 py-2 text-sm focus:outline-none focus:border-primary"
                    placeholder="Platform"
                  />
                </div>

                {/* Profile URL */}
                <div className="md:col-span-5 flex items-center gap-2">
                  <input
                    type="url"
                    value={item.profile_url}
                    onChange={(e) =>
                      handleFieldChange(item.id, 'profile_url', e.target.value)
                    }
                    className="w-full bg-background border border-border-glass px-3 py-2 text-sm focus:outline-none focus:border-primary"
                    placeholder="https://..."
                  />
                  {item.profile_url && (
                    <a
                      href={item.profile_url}
                      target="_blank"
                      rel="noreferrer"
                      className="p-2 text-on-surface-variant hover:text-primary transition-colors"
                      title="Open URL"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>

                {/* Sort Order */}
                <div className="md:col-span-1">
                  <input
                    type="number"
                    value={item.sort_order}
                    onChange={(e) =>
                      handleFieldChange(
                        item.id,
                        'sort_order',
                        parseInt(e.target.value, 10) || 0
                      )
                    }
                    title="Display Order"
                    className="w-full bg-background border border-border-glass px-2.5 py-2 text-sm text-center focus:outline-none focus:border-primary"
                  />
                </div>

                {/* Actions */}
                <div className="md:col-span-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleFieldChange(item.id, 'is_visible', !item.is_visible)
                    }
                    title={item.is_visible ? 'Visible' : 'Hidden'}
                    className={`p-2 border transition-colors cursor-pointer ${
                      item.is_visible
                        ? 'border-primary/40 text-primary bg-primary/10'
                        : 'border-border-glass text-on-surface-variant/50'
                    }`}
                  >
                    {item.is_visible ? (
                      <Eye className="w-4 h-4" />
                    ) : (
                      <EyeOff className="w-4 h-4" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSaveRow(item)}
                    disabled={savingId === item.id}
                    className="flex items-center gap-1.5 bg-surface-elevated border border-border-glass hover:border-primary px-3 py-2 text-xs font-mono uppercase text-foreground transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {savingId === item.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Save className="w-3.5 h-3.5 text-primary" />
                    )}
                    <span>Save</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteRow(item.id, item.platform_name)}
                    className="p-2 border border-border-glass hover:border-error text-on-surface-variant hover:text-error transition-colors cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-on-surface-variant pt-1 border-t border-border-glass/50">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={item.show_in_footer}
                    onChange={(e) =>
                      handleFieldChange(item.id, 'show_in_footer', e.target.checked)
                    }
                    className="accent-primary"
                  />
                  <span>Also show in footer</span>
                </label>
                {item.logo_url && (
                  <button
                    type="button"
                    onClick={() => handleFieldChange(item.id, 'logo_url', '')}
                    className="text-error/80 hover:text-error cursor-pointer"
                  >
                    Clear custom PNG (save to apply)
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
