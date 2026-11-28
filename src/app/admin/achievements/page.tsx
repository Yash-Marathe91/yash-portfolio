"use client";

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Loader2, Plus, Trash2, Award, Save, Edit, ExternalLink, Image as ImageIcon, ArrowUp, ArrowDown, UploadCloud } from 'lucide-react';
import { motion } from 'framer-motion';

export default function AchievementsManager() {
  const [achievements, setAchievements] = useState<any[]>([]);
  const [projectsList, setProjectsList] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [bulkIssuer, setBulkIssuer] = useState('Google Cloud');
  const [bulkType, setBulkType] = useState('badge');
  const [bulkUrl, setBulkUrl] = useState('');
  const [bulkProgress, setBulkProgress] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    id: '',
    title: '',
    issuer: '',
    type: 'certification',
    issue_date: '',
    description: '',
    credential_url: '',
    image_url: '',
    is_featured: true,
    linked_projects: [] as string[]
  });

  const supabase = createClient();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [achRes, projRes] = await Promise.all([
        supabase
          .from('achievements')
          .select('*')
          .order('order_index', { ascending: true, nullsFirst: false })
          .order('issue_date', { ascending: false }),
        supabase
          .from('projects')
          .select('id, slug, title')
          .order('sort_order', { ascending: true })
      ]);

      if (achRes.error) throw achRes.error;
      setAchievements(achRes.data || []);
      setProjectsList(projRes.data || []);
    } catch (error) {
      console.error("Error fetching achievements:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    setIsUploading(true);

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `achievement-${Date.now()}.${fileExt}`;
      const filePath = `achievements/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('portfolio-assets')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('portfolio-assets')
        .getPublicUrl(filePath);

      setFormData({ ...formData, image_url: publicUrl });
    } catch (error) {
      console.error("Error uploading image:", error);
      alert("Failed to upload image.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleBulkBadgeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const files = Array.from(e.target.files);
    setBulkProgress(`Uploading 0 / ${files.length}...`);

    try {
      const baseOrder = achievements.filter(a => a.type === bulkType).length;
      const rowsToInsert: any[] = [];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setBulkProgress(`Uploading ${i + 1} / ${files.length}...`);
        const fileExt = file.name.split('.').pop() || 'png';
        const baseName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').trim();
        const prettyTitle = baseName.replace(/\b\w/g, (ch) => ch.toUpperCase()) || `Badge ${i + 1}`;
        const filePath = `badges/${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from('portfolio-assets')
          .upload(filePath, file);
        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('portfolio-assets')
          .getPublicUrl(filePath);

        rowsToInsert.push({
          title: prettyTitle,
          issuer: bulkIssuer.trim() || 'Credly',
          type: bulkType,
          description: `${prettyTitle} earned from ${bulkIssuer.trim() || 'Platform'}.`,
          credential_url: bulkUrl.trim() || null,
          image_url: publicUrl,
          is_featured: true,
          order_index: baseOrder + i
        });
      }

      const { error: insertError } = await supabase.from('achievements').insert(rowsToInsert);
      if (insertError) throw insertError;

      setBulkProgress(`Done! Added ${rowsToInsert.length} items.`);
      await fetchData();
      setTimeout(() => {
        setBulkProgress(null);
        setIsBulkOpen(false);
      }, 2000);
    } catch (error) {
      console.error("Bulk upload failed:", error);
      alert("Bulk upload failed. Make sure the SQL type constraint migration was run.");
      setBulkProgress(null);
    } finally {
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const achievementData = {
        title: formData.title,
        issuer: formData.issuer,
        type: formData.type,
        issue_date: formData.issue_date || null,
        description: formData.description,
        credential_url: formData.credential_url,
        image_url: formData.image_url,
        is_featured: formData.is_featured,
        linked_projects: formData.linked_projects
      };

      if (formData.id) {
        const { error } = await supabase.from('achievements').update(achievementData).eq('id', formData.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('achievements').insert([achievementData]);
        if (error) throw error;
      }

      await fetchData();
      resetForm();
    } catch (error) {
      console.error("Error saving achievement:", error);
      alert("Failed to save achievement.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this achievement?")) return;
    try {
      const { error } = await supabase.from('achievements').delete().eq('id', id);
      if (error) throw error;
      setAchievements(achievements.filter(a => a.id !== id));
    } catch (error) {
      console.error("Error deleting achievement:", error);
    }
  };

  const resetForm = () => {
    setFormData({
      id: '', title: '', issuer: '', type: 'certification', issue_date: '',
      description: '', credential_url: '', image_url: '', is_featured: true, linked_projects: []
    });
    setIsFormOpen(false);
  };

  const openEditForm = (achievement: any) => {
    setFormData({
      id: achievement.id,
      title: achievement.title,
      issuer: achievement.issuer,
      type: achievement.type,
      issue_date: achievement.issue_date || '',
      description: achievement.description || '',
      credential_url: achievement.credential_url || '',
      image_url: achievement.image_url || '',
      is_featured: achievement.is_featured,
      linked_projects: Array.isArray(achievement.linked_projects) ? achievement.linked_projects : []
    });
    setIsFormOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleLinkedProject = (slug: string) => {
    setFormData(prev => ({
      ...prev,
      linked_projects: prev.linked_projects.includes(slug)
        ? prev.linked_projects.filter(s => s !== slug)
        : [...prev.linked_projects, slug]
    }));
  };

  const moveAchievement = async (type: string, index: number, direction: 'up' | 'down') => {
    const group = achievements.filter(a => a.type === type);
    if (direction === 'up' && index > 0) {
      const temp = group[index];
      group[index] = group[index - 1];
      group[index - 1] = temp;
    } else if (direction === 'down' && index < group.length - 1) {
      const temp = group[index];
      group[index] = group[index + 1];
      group[index + 1] = temp;
    } else {
      return;
    }

    const updates = group.map((item, i) => ({
      ...item,
      order_index: i
    }));

    setAchievements(prev => {
      const others = prev.filter(a => a.type !== type);
      return [...others, ...updates].sort((a, b) => (a.order_index || 0) - (b.order_index || 0));
    });

    try {
      const { error } = await supabase.from('achievements').upsert(
         updates.map(({ id, order_index, title, issuer, type, issue_date, description, credential_url, image_url, is_featured }) => 
         ({ id, order_index, title, issuer, type, issue_date, description, credential_url, image_url, is_featured }))
      );
      if (error) throw error;
    } catch (e) {
      console.error("Failed to reorder", e);
      alert("Failed to save order. Make sure you have added the 'order_index' column in Supabase!");
      fetchData();
    }
  };

  const groupedAchievements = achievements.reduce((acc, curr) => {
    if (!acc[curr.type]) acc[curr.type] = [];
    acc[curr.type].push(curr);
    return acc;
  }, {} as Record<string, any[]>);

  if (isLoading) {
    return (
      <div className="w-full h-64 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-heading uppercase text-foreground flex items-center gap-3">
            <Award className="w-8 h-8 text-primary" />
            Achievements Log
          </h1>
          <p className="text-on-surface-variant font-mono text-sm uppercase tracking-wider">
            Manage certifications, awards, hackathons, and milestones.
          </p>
        </div>
        {!isFormOpen && (
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setIsBulkOpen(!isBulkOpen)}
              className="border border-primary/40 bg-surface-elevated text-primary px-5 py-3 uppercase tracking-widest text-xs font-mono font-bold transition-all hover:bg-primary/10 flex items-center gap-2 cursor-pointer"
            >
              <UploadCloud className="w-4 h-4" /> Bulk Upload Badges
            </button>
            <button
              onClick={() => setIsFormOpen(true)}
              className="bg-primary text-on-primary px-6 py-3 uppercase tracking-widest text-sm font-bold transition-all hover:bg-primary/80 flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-5 h-5" /> Add New
            </button>
          </div>
        )}
      </div>

      {/* Bulk Badge Uploader Panel */}
      {isBulkOpen && !isFormOpen && (
        <div className="bg-surface border border-primary/50 p-6 flex flex-col gap-4 relative">
          <div className="flex justify-between items-center border-b border-border-glass pb-3">
            <h2 className="text-lg font-heading uppercase text-primary flex items-center gap-2">
              <UploadCloud className="w-5 h-5" /> Bulk Upload Badges / Certificates
            </h2>
            <button onClick={() => setIsBulkOpen(false)} className="text-xs font-mono text-on-surface-variant hover:text-foreground uppercase cursor-pointer">
              [Close]
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-mono text-on-surface-variant">Category Type</label>
              <select
                value={bulkType}
                onChange={(e) => setBulkType(e.target.value)}
                className="bg-background border border-border-glass px-3 py-2.5 text-sm font-mono uppercase focus:outline-none focus:border-primary"
              >
                <option value="badge">Badge</option>
                <option value="certification">Certification</option>
                <option value="hackathon">Hackathon / Event</option>
                <option value="achievement">Achievement</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-mono text-on-surface-variant">Company / Organization</label>
              <input
                type="text"
                value={bulkIssuer}
                onChange={(e) => setBulkIssuer(e.target.value)}
                placeholder="e.g. Google Cloud, Microsoft Learn"
                className="bg-background border border-border-glass px-3 py-2.5 text-sm focus:outline-none focus:border-primary"
              />
              <div className="flex flex-wrap gap-1.5 mt-1">
                {['Google Cloud', 'Microsoft Learn', 'AWS', 'Kaggle', 'IBM', 'GitHub'].map((org) => (
                  <button
                    key={org}
                    type="button"
                    onClick={() => setBulkIssuer(org)}
                    className={`px-2 py-0.5 text-[10px] font-mono border cursor-pointer transition-colors ${
                      bulkIssuer === org
                        ? 'border-primary bg-primary/15 text-primary'
                        : 'border-border-glass text-on-surface-variant hover:border-primary/50'
                    }`}
                  >
                    {org}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-mono text-on-surface-variant">Profile / Verify URL (Optional)</label>
              <input
                type="url"
                value={bulkUrl}
                onChange={(e) => setBulkUrl(e.target.value)}
                placeholder="https://www.credly.com/..."
                className="bg-background border border-border-glass px-3 py-2.5 text-sm focus:outline-none focus:border-primary"
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <label className="flex items-center gap-2 bg-primary-container text-on-primary-container px-5 py-2.5 text-xs font-mono uppercase tracking-widest cursor-pointer hover:bg-primary hover:text-on-primary transition-colors">
              <UploadCloud className="w-4 h-4" />
              <span>Select Multiple Badge Images</span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleBulkBadgeUpload}
                disabled={Boolean(bulkProgress)}
                className="hidden"
              />
            </label>
            {bulkProgress && (
              <span className="text-xs font-mono text-primary animate-pulse">{bulkProgress}</span>
            )}
          </div>
        </div>
      )}

      {/* Form Section */}
      {isFormOpen && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-surface border border-primary/50 p-6 md:p-8 flex flex-col gap-8 relative"
        >
          <div className="absolute top-0 left-0 w-1 h-full bg-primary"></div>
          <div className="flex justify-between items-center border-b border-border-glass pb-4">
            <h2 className="text-xl font-heading uppercase text-primary">
              {formData.id ? 'Edit Achievement' : 'Add New Achievement'}
            </h2>
            <button onClick={resetForm} className="text-on-surface-variant hover:text-foreground text-sm uppercase font-mono tracking-widest">
              [Cancel]
            </button>
          </div>

          <form onSubmit={handleSave} className="flex flex-col gap-6">
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex flex-col gap-2">
                <label className="text-xs uppercase text-on-surface-variant tracking-wider">Title</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                  className="bg-background border border-border-glass px-4 py-3 text-sm focus:outline-none focus:border-primary transition-colors"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-xs uppercase text-on-surface-variant tracking-wider">Issuer / Organization</label>
                <input
                  type="text"
                  value={formData.issuer}
                  onChange={(e) => setFormData({ ...formData, issuer: e.target.value })}
                  required
                  className="bg-background border border-border-glass px-4 py-3 text-sm focus:outline-none focus:border-primary transition-colors"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="flex flex-col gap-2">
                <label className="text-xs uppercase text-on-surface-variant tracking-wider">Type</label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  className="bg-background border border-border-glass px-4 py-3 text-sm focus:outline-none focus:border-primary transition-colors uppercase font-mono"
                >
                  <option value="certification">Certification</option>
                  <option value="hackathon">Hackathon / Event</option>
                  <option value="achievement">Achievement / Award</option>
                  <option value="badge">Badge</option>
                  <option value="milestone">Open Source Milestone</option>
                  <option value="internship">Internship</option>
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-xs uppercase text-on-surface-variant tracking-wider">Issue Date</label>
                <input
                  type="date"
                  value={formData.issue_date}
                  onChange={(e) => setFormData({ ...formData, issue_date: e.target.value })}
                  className="bg-background border border-border-glass px-4 py-3 text-sm focus:outline-none focus:border-primary transition-colors"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-xs uppercase text-on-surface-variant tracking-wider">Credential URL</label>
                <input
                  type="url"
                  value={formData.credential_url}
                  onChange={(e) => setFormData({ ...formData, credential_url: e.target.value })}
                  className="bg-background border border-border-glass px-4 py-3 text-sm focus:outline-none focus:border-primary transition-colors"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-xs uppercase text-on-surface-variant tracking-wider">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                className="bg-background border border-border-glass px-4 py-3 text-sm font-mono focus:outline-none focus:border-primary transition-colors"
              />
            </div>

            {/* Image Upload */}
            <div className="flex flex-col gap-2">
              <label className="text-xs uppercase text-on-surface-variant tracking-wider">Badge / Image</label>
              <div className="flex items-center gap-4">
                {formData.image_url && (
                  <img src={formData.image_url} alt="Preview" className="w-16 h-16 object-contain border border-border-glass bg-surface-elevated rounded p-1" />
                )}
                <div className="relative">
                  <input 
                    type="file" 
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                    disabled={isUploading}
                  />
                  <button type="button" className="bg-surface-elevated border border-border-glass px-4 py-3 flex items-center gap-2 text-sm uppercase font-mono hover:bg-surface-elevated/80">
                    {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageIcon className="w-4 h-4" />}
                    {isUploading ? 'Uploading...' : 'Upload Image'}
                  </button>
                </div>
              </div>
            </div>

            {/* Linked Projects (for Internships / Milestones) */}
            {projectsList.length > 0 && (
              <div className="flex flex-col gap-3 pt-2 border-t border-border-glass">
                <label className="text-xs uppercase text-on-surface-variant tracking-wider">
                  Linked Projects / Deliverables (Shown when milestone is expanded)
                </label>
                <div className="flex flex-wrap gap-2">
                  {projectsList.map((proj) => {
                    const selected = formData.linked_projects.includes(proj.slug);
                    return (
                      <button
                        key={proj.id}
                        type="button"
                        onClick={() => toggleLinkedProject(proj.slug)}
                        className={`px-3 py-1.5 text-xs font-mono uppercase border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-primary/20 border-primary text-primary'
                            : 'bg-background border-border-glass text-on-surface-variant hover:border-primary/50'
                        }`}
                      >
                        {proj.title}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex justify-end pt-6">
              <button
                type="submit"
                disabled={isSaving}
                className="bg-primary text-on-primary px-8 py-3 uppercase tracking-widest text-sm font-bold transition-all disabled:opacity-50 flex items-center gap-2"
              >
                {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                {isSaving ? 'Saving...' : 'Save Achievement'}
              </button>
            </div>
          </form>
        </motion.div>
      )}

      {/* List Grid */}
      {!isFormOpen && (
        <div className="flex flex-col gap-12">
          {(Object.entries(groupedAchievements) as [string, any[]][]).map(([type, items]) => (
            <div key={type} className="flex flex-col gap-6">
              <div className="flex items-center border-b border-border-glass pb-2">
                <h2 className="text-xl font-heading uppercase text-primary">
                  {type} <span className="text-sm font-mono text-on-surface-variant ml-2">({items.length})</span>
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {items.map((item, index) => (
                  <motion.div 
                    key={item.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="bg-surface border border-border-glass flex flex-col overflow-hidden relative"
                  >
                    <div className="absolute top-0 right-0 flex border-b border-l border-border-glass bg-surface-elevated z-10">
                      <button 
                        onClick={() => moveAchievement(type, index, 'up')}
                        disabled={index === 0}
                        className="p-1 hover:bg-primary/20 text-on-surface-variant hover:text-primary disabled:opacity-30 disabled:hover:bg-transparent transition-colors border-r border-border-glass"
                        title="Move Up"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => moveAchievement(type, index, 'down')}
                        disabled={index === items.length - 1}
                        className="p-1 hover:bg-primary/20 text-on-surface-variant hover:text-primary disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                        title="Move Down"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                    </div>
                    
                    <div className="p-6 flex flex-col gap-4 flex-1 mt-6">
                      <div className="flex items-start gap-4">
                        {item.image_url ? (
                          <img src={item.image_url} alt={item.title} className="w-12 h-12 object-contain bg-surface-elevated p-1 border border-border-glass rounded-sm" />
                        ) : (
                          <div className="w-12 h-12 flex items-center justify-center bg-surface-elevated border border-border-glass rounded-sm shrink-0">
                            <Award className="w-6 h-6 text-on-surface-variant" />
                          </div>
                        )}
                        <div>
                          <h3 className="font-heading text-foreground">{item.title}</h3>
                          <p className="text-xs font-mono text-primary uppercase mt-1">{item.issuer}</p>
                        </div>
                      </div>
                      
                      <p className="text-sm text-on-surface-variant line-clamp-3">{item.description}</p>
                    </div>

                    <div className="border-t border-border-glass p-3 flex justify-between items-center bg-surface-elevated/50 mt-auto">
                      <div className="flex gap-2">
                        {item.credential_url && (
                          <a href={item.credential_url} target="_blank" rel="noreferrer" className="text-on-surface-variant hover:text-primary transition-colors p-2" title="View Credential">
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                      <div className="flex gap-2 text-xs text-on-surface-variant items-center px-2 font-mono">
                        {item.issue_date ? new Date(item.issue_date).getFullYear() : 'N/A'}
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => openEditForm(item)} className="text-on-surface-variant hover:text-primary transition-colors p-2" title="Edit">
                          <Edit className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(item.id)} className="text-on-surface-variant hover:text-error transition-colors p-2" title="Delete">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          ))}
          
          {achievements.length === 0 && (
            <div className="col-span-full text-center p-12 border border-border-glass border-dashed text-on-surface-variant">
              No achievements logged yet. Click "Add New" to record one.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
