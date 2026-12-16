import { type FormEvent, useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  FolderKanban,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  MailOpen,
  Menu,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UserCog,
  X,
} from 'lucide-react';
import type {
  AdminOverviewStats,
  AdminUser,
  ContactMessage,
  PortfolioData,
  PortfolioExperience,
  PortfolioProfile,
  PortfolioProject,
  PortfolioSkill,
} from '../../types/portfolio.ts';

type AdminTab = 'overview' | 'messages' | 'projects' | 'skills' | 'experience' | 'profile';

interface AdminDashboardProps {
  admin: AdminUser;
  authToken: string | null;
  portfolio: PortfolioData;
  onPortfolioUpdated: () => Promise<void>;
  onLogout: () => Promise<void>;
  onBackToPortfolio: () => void;
}

const TECH_ICON_OPTIONS = [
  { value: 'html', label: 'HTML / Code' },
  { value: 'css', label: 'CSS / Styling' },
  { value: 'js', label: 'JavaScript' },
  { value: 'ts', label: 'TypeScript' },
  { value: 'react', label: 'React' },
  { value: 'next', label: 'Next.js / Stack' },
  { value: 'tailwind', label: 'Tailwind / UI' },
  { value: 'node', label: 'Node.js / Server' },
  { value: 'python', label: 'Python / Terminal' },
  { value: 'git', label: 'Git Branch' },
  { value: 'github', label: 'GitHub' },
  { value: 'ai', label: 'AI / Intelligent Apps' },
];

export function AdminDashboard({
  admin,
  authToken,
  portfolio,
  onPortfolioUpdated,
  onLogout,
  onBackToPortfolio,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [overview, setOverview] = useState<AdminOverviewStats | null>(null);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [msgSearch, setMsgSearch] = useState('');
  const [msgFilter, setMsgFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [selectedMessage, setSelectedMessage] = useState<ContactMessage | null>(null);
  const [confirmDeleteMsg, setConfirmDeleteMsg] = useState<ContactMessage | null>(null);

  const [loadingData, setLoadingData] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Project modal/form state
  const [editingProject, setEditingProject] = useState<PortfolioProject | null>(null);
  const [creatingProject, setCreatingProject] = useState(false);
  const [projForm, setProjForm] = useState({
    title: '',
    category: 'website' as 'game' | 'website',
    repoOwner: 'DotAliMurtaza',
    repoName: '',
    htmlUrl: '',
    homepageUrl: '',
    description: '',
    primaryLanguage: 'TypeScript',
    languagesText: 'TypeScript, React, Tailwind CSS',
    stars: 0,
    imageUrl: '/src/assets/images/project_car_game_1794906899639.jpg',
  });
  const [confirmDeleteProj, setConfirmDeleteProj] = useState<PortfolioProject | null>(null);

  // Skill modal/form state
  const [editingSkill, setEditingSkill] = useState<PortfolioSkill | null>(null);
  const [creatingSkill, setCreatingSkill] = useState(false);
  const [skillForm, setSkillForm] = useState({
    name: '',
    category: '',
    defaultLevel: 85,
    iconKey: 'ai',
  });
  const [confirmDeleteSkill, setConfirmDeleteSkill] = useState<PortfolioSkill | null>(null);

  // Experience modal/form state
  const [editingExp, setEditingExp] = useState<PortfolioExperience | null>(null);
  const [creatingExp, setCreatingExp] = useState(false);
  const [expForm, setExpForm] = useState({
    title: '',
    focus: '',
    pointsText: '',
  });
  const [confirmDeleteExp, setConfirmDeleteExp] = useState<PortfolioExperience | null>(null);

  // Profile / About / Contact Info form state
  const [profileForm, setProfileForm] = useState<PortfolioProfile>(portfolio.profile);

  useEffect(() => {
    setProfileForm(portfolio.profile);
  }, [portfolio.profile]);

  const showToast = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  };

  const authFetch = useCallback(
    async (url: string, init: RequestInit = {}) => {
      const headers = new Headers(init.headers);
      headers.set('X-Requested-With', 'XMLHttpRequest');
      if (init.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      if (authToken) {
        headers.set('Authorization', `Bearer ${authToken}`);
      }
      const res = await fetch(url, { ...init, headers });
      if (res.status === 401) {
        await onLogout();
        throw new Error('Session expired. Please sign in again.');
      }
      return res;
    },
    [authToken, onLogout]
  );

  const loadOverview = useCallback(async () => {
    const res = await authFetch('/api/admin/overview');
    const data = (await res.json()) as { ok?: boolean; stats?: AdminOverviewStats };
    if (res.ok && data.ok && data.stats) {
      setOverview(data.stats);
    }
  }, [authFetch]);

  const loadMessages = useCallback(async () => {
    const params = new URLSearchParams();
    if (msgSearch.trim()) params.set('search', msgSearch.trim());
    params.set('status', msgFilter);
    const res = await authFetch(`/api/admin/messages?${params.toString()}`);
    const data = (await res.json()) as { ok?: boolean; messages?: ContactMessage[] };
    if (res.ok && data.ok && data.messages) {
      setMessages(data.messages);
    }
  }, [authFetch, msgFilter, msgSearch]);

  useEffect(() => {
    let cancelled = false;
    async function initOverview() {
      setLoadingData(true);
      try {
        await loadOverview();
      } catch (err) {
        if (!cancelled && err instanceof Error) {
          showToast('error', err.message);
        }
      } finally {
        if (!cancelled) setLoadingData(false);
      }
    }
    void initOverview();
    return () => {
      cancelled = true;
    };
  }, [loadOverview]);

  useEffect(() => {
    let cancelled = false;
    async function refreshMessages() {
      try {
        await loadMessages();
      } catch (err) {
        if (!cancelled && err instanceof Error) {
          showToast('error', err.message);
        }
      }
    }
    void refreshMessages();
    return () => {
      cancelled = true;
    };
  }, [loadMessages]);

  const handleToggleMessageRead = async (msg: ContactMessage) => {
    try {
      const res = await authFetch(`/api/admin/messages/${encodeURIComponent(msg.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ isRead: !msg.isRead }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: ContactMessage; error?: string };
      if (!res.ok || !data.ok || !data.message) {
        showToast('error', data.error || 'Could not update message status.');
        return;
      }
      const updatedMsg = data.message;
      setMessages((prev) => prev.map((m) => (m.id === updatedMsg.id ? updatedMsg : m)));
      if (selectedMessage?.id === updatedMsg.id) {
        setSelectedMessage(updatedMsg);
      }
      await loadOverview();
      showToast('success', updatedMsg.isRead ? 'Message marked as read.' : 'Message marked as unread.');
    } catch {
      showToast('error', 'Failed to update message.');
    }
  };

  const handleDeleteMessage = async (msg: ContactMessage) => {
    setSaving(true);
    try {
      const res = await authFetch(`/api/admin/messages/${encodeURIComponent(msg.id)}`, {
        method: 'DELETE',
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        showToast('error', data.error || 'Could not delete message.');
        return;
      }
      setMessages((prev) => prev.filter((m) => m.id !== msg.id));
      if (selectedMessage?.id === msg.id) setSelectedMessage(null);
      setConfirmDeleteMsg(null);
      await loadOverview();
      showToast('success', 'Message deleted permanently.');
    } catch {
      showToast('error', 'Failed to delete message.');
    } finally {
      setSaving(false);
    }
  };

  const openNewProject = () => {
    setEditingProject(null);
    setProjForm({
      title: '',
      category: 'website',
      repoOwner: 'DotAliMurtaza',
      repoName: '',
      htmlUrl: 'https://github.com/DotAliMurtaza/',
      homepageUrl: '',
      description: '',
      primaryLanguage: 'TypeScript',
      languagesText: 'TypeScript, React, Tailwind CSS',
      stars: 0,
      imageUrl: '/src/assets/images/project_car_game_1794906899639.jpg',
    });
    setCreatingProject(true);
  };

  const openEditProject = (p: PortfolioProject) => {
    setCreatingProject(false);
    setEditingProject(p);
    setProjForm({
      title: p.title,
      category: p.category,
      repoOwner: p.repoOwner,
      repoName: p.repoName,
      htmlUrl: p.htmlUrl,
      homepageUrl: p.homepageUrl,
      description: p.description,
      primaryLanguage: p.primaryLanguage,
      languagesText: p.languages.join(', '),
      stars: p.stars,
      imageUrl: p.imageUrl,
    });
  };

  const handleSaveProject = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...projForm,
        languages: projForm.languagesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      const isEdit = Boolean(editingProject?.id);
      const url = isEdit ? `/api/admin/projects/${editingProject!.id}` : '/api/admin/projects';
      const res = await authFetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        showToast('error', data.error || 'Could not save project.');
        return;
      }
      setCreatingProject(false);
      setEditingProject(null);
      await Promise.all([onPortfolioUpdated(), loadOverview()]);
      showToast('success', isEdit ? 'Project updated.' : 'Project added to portfolio.');
    } catch {
      showToast('error', 'Failed to save project.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProject = async (p: PortfolioProject) => {
    if (!p.id) return;
    setSaving(true);
    try {
      const res = await authFetch(`/api/admin/projects/${p.id}`, { method: 'DELETE' });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        showToast('error', data.error || 'Could not delete project.');
        return;
      }
      setConfirmDeleteProj(null);
      await Promise.all([onPortfolioUpdated(), loadOverview()]);
      showToast('success', 'Project removed from portfolio.');
    } catch {
      showToast('error', 'Failed to delete project.');
    } finally {
      setSaving(false);
    }
  };

  const openNewSkill = () => {
    setEditingSkill(null);
    setSkillForm({ name: '', category: '', defaultLevel: 85, iconKey: 'ai' });
    setCreatingSkill(true);
  };

  const openEditSkill = (s: PortfolioSkill) => {
    setCreatingSkill(false);
    setEditingSkill(s);
    setSkillForm({
      name: s.name,
      category: s.category,
      defaultLevel: s.defaultLevel,
      iconKey: s.iconKey,
    });
  };

  const handleSaveSkill = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const isEdit = Boolean(editingSkill);
      const url = isEdit ? `/api/admin/skills/${encodeURIComponent(editingSkill!.id)}` : '/api/admin/skills';
      const res = await authFetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        body: JSON.stringify(skillForm),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        showToast('error', data.error || 'Could not save skill.');
        return;
      }
      setCreatingSkill(false);
      setEditingSkill(null);
      await Promise.all([onPortfolioUpdated(), loadOverview()]);
      showToast('success', isEdit ? 'Skill updated.' : 'Skill added.');
    } catch {
      showToast('error', 'Failed to save skill.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSkill = async (s: PortfolioSkill) => {
    setSaving(true);
    try {
      const res = await authFetch(`/api/admin/skills/${encodeURIComponent(s.id)}`, { method: 'DELETE' });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        showToast('error', data.error || 'Could not delete skill.');
        return;
      }
      setConfirmDeleteSkill(null);
      await Promise.all([onPortfolioUpdated(), loadOverview()]);
      showToast('success', 'Skill deleted.');
    } catch {
      showToast('error', 'Failed to delete skill.');
    } finally {
      setSaving(false);
    }
  };

  const openNewExp = () => {
    setEditingExp(null);
    setExpForm({ title: '', focus: '', pointsText: '' });
    setCreatingExp(true);
  };

  const openEditExp = (exp: PortfolioExperience) => {
    setCreatingExp(false);
    setEditingExp(exp);
    setExpForm({
      title: exp.title,
      focus: exp.focus,
      pointsText: exp.points.join('\n'),
    });
  };

  const handleSaveExp = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const points = expForm.pointsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      const isEdit = Boolean(editingExp);
      const url = isEdit
        ? `/api/admin/experience/${encodeURIComponent(editingExp!.id)}`
        : '/api/admin/experience';
      const res = await authFetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        body: JSON.stringify({
          title: expForm.title,
          focus: expForm.focus,
          points,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        showToast('error', data.error || 'Could not save experience entry.');
        return;
      }
      setCreatingExp(false);
      setEditingExp(null);
      await Promise.all([onPortfolioUpdated(), loadOverview()]);
      showToast('success', isEdit ? 'Experience entry updated.' : 'Experience entry added.');
    } catch {
      showToast('error', 'Failed to save experience entry.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteExp = async (exp: PortfolioExperience) => {
    setSaving(true);
    try {
      const res = await authFetch(`/api/admin/experience/${encodeURIComponent(exp.id)}`, {
        method: 'DELETE',
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        showToast('error', data.error || 'Could not delete experience entry.');
        return;
      }
      setConfirmDeleteExp(null);
      await Promise.all([onPortfolioUpdated(), loadOverview()]);
      showToast('success', 'Experience entry deleted.');
    } catch {
      showToast('error', 'Failed to delete experience entry.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await authFetch('/api/admin/profile', {
        method: 'PUT',
        body: JSON.stringify(profileForm),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        showToast('error', data.error || 'Could not save profile changes.');
        return;
      }
      await onPortfolioUpdated();
      showToast('success', 'Portfolio profile, about section, and contact info updated.');
    } catch {
      showToast('error', 'Failed to save profile changes.');
    } finally {
      setSaving(false);
    }
  };

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard; badge?: number }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    {
      id: 'messages',
      label: 'Messages',
      icon: MessageSquare,
      badge: overview?.unreadMessages || undefined,
    },
    { id: 'projects', label: 'Projects', icon: FolderKanban },
    { id: 'skills', label: 'Skills', icon: SlidersHorizontal },
    { id: 'experience', label: 'Experience', icon: Briefcase },
    { id: 'profile', label: 'About & Contact', icon: UserCog },
  ];

  const tabTitles: Record<AdminTab, string> = {
    overview: 'Dashboard Overview',
    messages: 'Contact Messages',
    projects: 'Project Management',
    skills: 'Skills Management',
    experience: 'Experience Management',
    profile: 'About & Contact Information',
  };

  return (
    <div className="min-h-screen bg-[#EEF3FA] text-[#1E293B] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200/80">
        <div className="h-16 px-6 flex items-center gap-3 border-b border-slate-200/80">
          <div className="w-9 h-9 rounded-xl bg-[#1E293B] text-[#25C77A] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-sm font-bold text-[#1E293B] truncate">Admin Panel</p>
            <p className="text-xs text-[#64748B] truncate">{admin.fullName}</p>
          </div>
        </div>

        <nav aria-label="Admin sections" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 cursor-pointer ${
                  active
                    ? 'bg-[#25C77A] text-white shadow-xs'
                    : 'text-[#64748B] hover:bg-[#EEF3FA] hover:text-[#1E293B]'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-md text-xs font-mono tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-[#E74C5A]/12 text-[#E74C5A]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200/80 space-y-2">
          <button
            type="button"
            onClick={onBackToPortfolio}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#EEF3FA] text-[#1E293B] text-sm font-semibold hover:bg-[#25C77A] hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Public Portfolio</span>
          </button>
          <button
            type="button"
            onClick={() => void onLogout()}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-[#B42331] text-sm font-semibold hover:bg-[#E74C5A]/10 hover:border-[#E74C5A]/40 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((p) => !p)}
              aria-label="Toggle admin menu"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#EEF3FA] text-[#1E293B] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-xl font-bold text-[#1E293B] truncate">
                {tabTitles[activeTab]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onBackToPortfolio}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EEF3FA] text-[#1E293B] text-xs font-semibold hover:bg-[#25C77A] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>View Portfolio</span>
            </button>
            <button
              type="button"
              onClick={() => void onLogout()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1E293B] text-white text-xs font-semibold hover:bg-[#E74C5A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-b border-slate-200/80 px-4 py-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer ${
                    active ? 'bg-[#25C77A] text-white' : 'text-[#1E293B] hover:bg-[#EEF3FA]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="text-xs font-mono tabular-nums">{item.badge}</span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Toast feedback */}
        {toast && (
          <div className="px-4 sm:px-6 lg:px-8 pt-4">
            <div
              role="status"
              className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-sm font-medium border ${
                toast.type === 'success'
                  ? 'bg-white border-[#25C77A]/50 text-[#147D4B]'
                  : 'bg-white border-[#E74C5A]/50 text-[#B42331]'
              }`}
            >
              <span className="flex items-center gap-2">
                {toast.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-[#25C77A] shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-[#E74C5A] shrink-0" />
                )}
                <span>{toast.text}</span>
              </span>
              <button type="button" onClick={() => setToast(null)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          {loadingData && !overview ? (
            <div className="flex items-center justify-center py-20 text-[#64748B] gap-3">
              <Loader2 className="w-5 h-5 animate-spin text-[#25C77A]" />
              <span className="text-sm font-medium">Loading dashboard records...</span>
            </div>
          ) : (
            <>
              {/* OVERVIEW TAB */}
              {activeTab === 'overview' && overview && (
                <div className="space-y-8">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs">
                      <p className="text-xs font-semibold text-[#64748B]">Total Contact Messages</p>
                      <p className="mt-2 text-3xl font-extrabold text-[#1E293B] font-mono tabular-nums">
                        {overview.totalMessages}
                      </p>
                      <p className="mt-1 text-xs text-[#64748B] tabular-nums">
                        {overview.unreadMessages} unread · {overview.readMessages} read
                      </p>
                    </div>

                    <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs">
                      <p className="text-xs font-semibold text-[#64748B]">Published Projects</p>
                      <p className="mt-2 text-3xl font-extrabold text-[#1E293B] font-mono tabular-nums">
                        {overview.totalProjects}
                      </p>
                      <p className="mt-1 text-xs text-[#189D5E] font-medium">Live on portfolio</p>
                    </div>

                    <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs">
                      <p className="text-xs font-semibold text-[#64748B]">Technical Skills</p>
                      <p className="mt-2 text-3xl font-extrabold text-[#1E293B] font-mono tabular-nums">
                        {overview.totalSkills}
                      </p>
                      <p className="mt-1 text-xs text-[#64748B]">Displayed with proficiency</p>
                    </div>

                    <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs">
                      <p className="text-xs font-semibold text-[#64748B]">Experience Milestones</p>
                      <p className="mt-2 text-3xl font-extrabold text-[#1E293B] font-mono tabular-nums">
                        {overview.totalExperience}
                      </p>
                      <p className="mt-1 text-xs text-[#64748B]">Timeline entries</p>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-200/80 flex items-center justify-between gap-4">
                      <div>
                        <h2 className="text-base font-bold text-[#1E293B]">Recent Contact Messages</h2>
                        <p className="text-xs text-[#64748B] mt-0.5">
                          Latest inquiries submitted through your portfolio contact form.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('messages')}
                        className="px-3.5 py-2 rounded-xl bg-[#EEF3FA] text-[#1E293B] text-xs font-semibold hover:bg-[#25C77A] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Manage All
                      </button>
                    </div>

                    {overview.recentMessages.length === 0 ? (
                      <div className="p-8 text-center text-sm text-[#64748B]">
                        No contact messages received yet. Submissions from the public contact form will appear here.
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {overview.recentMessages.map((msg) => (
                          <div
                            key={msg.id}
                            onClick={() => {
                              setSelectedMessage(msg);
                              setActiveTab('messages');
                            }}
                            className="px-6 py-4 hover:bg-[#EEF3FA]/50 transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 text-sm">
                                <span className="font-bold text-[#1E293B] truncate">{msg.name}</span>
                                <span className="text-[#64748B]">·</span>
                                <span className="text-xs text-[#64748B] truncate">{msg.email}</span>
                                {!msg.isRead && (
                                  <span className="text-xs font-semibold text-[#189D5E]">· Unread</span>
                                )}
                              </div>
                              <p className="text-sm font-medium text-[#1E293B] mt-0.5 truncate">{msg.subject}</p>
                            </div>
                            <span className="text-xs font-mono text-[#64748B] tabular-nums shrink-0">
                              {new Date(msg.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* MESSAGES TAB */}
              {activeTab === 'messages' && (
                <div className="space-y-6">
                  <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="search"
                        value={msgSearch}
                        onChange={(e) => setMsgSearch(e.target.value)}
                        placeholder="Search by sender, email, subject, or message..."
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#EEF3FA]/70 border border-slate-200 text-sm text-[#1E293B] focus:outline-none focus:bg-white focus:border-[#25C77A]"
                      />
                    </div>
                    <div className="inline-flex items-center gap-1 p-1 bg-[#EEF3FA] rounded-xl self-start sm:self-auto">
                      {(['all', 'unread', 'read'] as const).map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setMsgFilter(status)}
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                            msgFilter === status
                              ? 'bg-[#25C77A] text-white shadow-xs'
                              : 'text-[#64748B] hover:text-[#1E293B]'
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                      {messages.length === 0 ? (
                        <div className="p-8 text-center text-sm text-[#64748B]">
                          No messages match your current search or filter.
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
                          {messages.map((msg) => {
                            const active = selectedMessage?.id === msg.id;
                            return (
                              <button
                                key={msg.id}
                                type="button"
                                onClick={() => setSelectedMessage(msg)}
                                className={`w-full text-left px-5 py-4 transition-colors cursor-pointer ${
                                  active ? 'bg-[#25C77A]/10' : 'hover:bg-[#EEF3FA]/60'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-bold text-sm text-[#1E293B] truncate">
                                    {msg.name}
                                  </span>
                                  <span className="text-[11px] font-mono text-[#64748B] tabular-nums shrink-0">
                                    {new Date(msg.createdAt).toLocaleDateString()}
                                  </span>
                                </div>
                                <p className="text-xs font-medium text-[#1E293B]/90 mt-1 truncate">
                                  {msg.subject}
                                </p>
                                <div className="mt-1.5 flex items-center justify-between text-xs text-[#64748B]">
                                  <span className="truncate">{msg.email}</span>
                                  <span
                                    className={`font-semibold shrink-0 ml-2 ${
                                      msg.isRead ? 'text-[#64748B]' : 'text-[#189D5E]'
                                    }`}
                                  >
                                    {msg.isRead ? 'Read' : 'Unread'}
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="lg:col-span-7 bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-xs">
                      {selectedMessage ? (
                        <div className="space-y-6">
                          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-200/80">
                            <div>
                              <p className="text-xs font-mono text-[#64748B]">{selectedMessage.id}</p>
                              <h2 className="mt-1 text-xl font-bold text-[#1E293B]">
                                {selectedMessage.subject}
                              </h2>
                              <p className="mt-1 text-sm text-[#64748B]">
                                From <span className="font-semibold text-[#1E293B]">{selectedMessage.name}</span> (
                                <a
                                  href={`mailto:${selectedMessage.email}`}
                                  className="text-[#189D5E] hover:underline"
                                >
                                  {selectedMessage.email}
                                </a>
                                )
                              </p>
                              <p className="mt-1 text-xs text-[#64748B] font-mono tabular-nums">
                                {new Date(selectedMessage.createdAt).toLocaleString()}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => void handleToggleMessageRead(selectedMessage)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EEF3FA] text-[#1E293B] text-xs font-semibold hover:bg-[#25C77A] hover:text-white transition-colors cursor-pointer"
                              >
                                {selectedMessage.isRead ? (
                                  <>
                                    <Mail className="w-3.5 h-3.5" />
                                    <span>Mark Unread</span>
                                  </>
                                ) : (
                                  <>
                                    <MailOpen className="w-3.5 h-3.5" />
                                    <span>Mark Read</span>
                                  </>
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => setConfirmDeleteMsg(selectedMessage)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E74C5A]/10 text-[#B42331] text-xs font-semibold hover:bg-[#E74C5A] hover:text-white transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
                              </button>
                            </div>
                          </div>

                          <div className="text-sm sm:text-base text-[#1E293B] leading-relaxed whitespace-pre-wrap">
                            {selectedMessage.message}
                          </div>

                          <div className="pt-4 border-t border-slate-100">
                            <a
                              href={`mailto:${selectedMessage.email}?subject=${encodeURIComponent(
                                `Re: ${selectedMessage.subject}`
                              )}`}
                              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#25C77A] text-white text-sm font-semibold hover:bg-[#2EDB88] transition-colors"
                            >
                              <Mail className="w-4 h-4" />
                              <span>Reply via Email</span>
                            </a>
                          </div>
                        </div>
                      ) : (
                        <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center text-[#64748B]">
                          <MessageSquare className="w-8 h-8 mb-3 text-slate-300" />
                          <p className="text-sm font-medium text-[#1E293B]">Select a message to read</p>
                          <p className="text-xs mt-1">
                            View full sender details, mark as read/unread, or remove inquiries.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* PROJECTS TAB */}
              {activeTab === 'projects' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <p className="text-sm text-[#64748B]">
                      Manage portfolio projects. Changes immediately update the public Projects section.
                    </p>
                    <button
                      type="button"
                      onClick={openNewProject}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#25C77A] text-white text-sm font-semibold hover:bg-[#2EDB88] transition-colors cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Project</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {portfolio.projects.map((proj) => (
                      <div
                        key={proj.slug}
                        className="bg-white rounded-2xl overflow-hidden border border-slate-200/80 shadow-xs flex flex-col"
                      >
                        <div className="aspect-[16/10] bg-slate-100 overflow-hidden">
                          <img
                            src={proj.imageUrl}
                            alt={proj.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="p-5 flex-1 flex flex-col justify-between">
                          <div>
                            <p className="text-xs font-medium text-[#189D5E]">
                              {proj.category === 'game' ? 'Browser Game' : 'Web Application'} ·{' '}
                              <span className="font-mono text-[#64748B]">{proj.primaryLanguage}</span>
                            </p>
                            <h3 className="mt-1 text-base font-bold text-[#1E293B]">{proj.title}</h3>
                            <p className="mt-2 text-xs text-[#64748B] line-clamp-3">{proj.description}</p>
                          </div>
                          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditProject(proj)}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#EEF3FA] text-[#1E293B] text-xs font-semibold hover:bg-[#25C77A] hover:text-white transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteProj(proj)}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#E74C5A]/10 text-[#B42331] text-xs font-semibold hover:bg-[#E74C5A] hover:text-white transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* SKILLS TAB */}
              {activeTab === 'skills' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <p className="text-sm text-[#64748B]">
                      Add, update, or remove technical skills shown in the My Skills section.
                    </p>
                    <button
                      type="button"
                      onClick={openNewSkill}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#25C77A] text-white text-sm font-semibold hover:bg-[#2EDB88] transition-colors cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Skill</span>
                    </button>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                    <div className="divide-y divide-slate-100">
                      {portfolio.skills.map((skill) => (
                        <div
                          key={skill.id}
                          className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-3">
                              <h3 className="text-sm font-bold text-[#1E293B]">{skill.name}</h3>
                              <span className="text-xs text-[#64748B]">{skill.category}</span>
                            </div>
                            <div className="mt-2 flex items-center gap-3">
                              <div className="w-40 h-2 rounded-full bg-[#EEF3FA] overflow-hidden">
                                <div
                                  style={{ width: `${skill.defaultLevel}%` }}
                                  className="h-full bg-[#25C77A] rounded-full"
                                />
                              </div>
                              <span className="text-xs font-mono text-[#64748B] tabular-nums">
                                {skill.defaultLevel}%
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditSkill(skill)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#EEF3FA] text-[#1E293B] text-xs font-semibold hover:bg-[#25C77A] hover:text-white transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteSkill(skill)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#E74C5A]/10 text-[#B42331] text-xs font-semibold hover:bg-[#E74C5A] hover:text-white transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* EXPERIENCE TAB */}
              {activeTab === 'experience' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <p className="text-sm text-[#64748B]">
                      Edit experience timeline items displayed in the Experience section.
                    </p>
                    <button
                      type="button"
                      onClick={openNewExp}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#25C77A] text-white text-sm font-semibold hover:bg-[#2EDB88] transition-colors cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Experience</span>
                    </button>
                  </div>

                  <div className="space-y-4">
                    {portfolio.experience.map((exp) => (
                      <div
                        key={exp.id}
                        className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div>
                            <h3 className="text-lg font-bold text-[#1E293B]">{exp.title}</h3>
                            <p className="text-sm text-[#64748B]">{exp.focus}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditExp(exp)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#EEF3FA] text-[#1E293B] text-xs font-semibold hover:bg-[#25C77A] hover:text-white transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteExp(exp)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#E74C5A]/10 text-[#B42331] text-xs font-semibold hover:bg-[#E74C5A] hover:text-white transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                        <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-[#1E293B]/85">
                          {exp.points.map((pt) => (
                            <li key={pt} className="flex items-start gap-2">
                              <span className="text-[#25C77A] font-bold">·</span>
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* PROFILE / ABOUT & CONTACT TAB */}
              {activeTab === 'profile' && (
                <form
                  onSubmit={handleSaveProfile}
                  className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-6"
                >
                  <div>
                    <h2 className="text-lg font-bold text-[#1E293B]">Identity &amp; Hero Content</h2>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Updates appear dynamically across the Hero, Navbar, About, Contact, and Footer sections.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-semibold text-[#1E293B] mb-1.5">Full Name</label>
                      <input
                        type="text"
                        required
                        value={profileForm.name}
                        onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                        className="w-full px-4 py-2.5 rounded-xl bg-[#EEF3FA]/70 border border-slate-200 text-sm focus:outline-none focus:bg-white focus:border-[#25C77A]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-[#1E293B] mb-1.5">
                        Professional Title
                      </label>
                      <input
                        type="text"
                        required
                        value={profileForm.title}
                        onChange={(e) => setProfileForm({ ...profileForm, title: e.target.value })}
                        className="w-full px-4 py-2.5 rounded-xl bg-[#EEF3FA]/70 border border-slate-200 text-sm focus:outline-none focus:bg-white focus:border-[#25C77A]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-[#1E293B] mb-1.5">Hero Bio</label>
                    <textarea
                      rows={3}
                      required
                      value={profileForm.heroBio}
                      onChange={(e) => setProfileForm({ ...profileForm, heroBio: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl bg-[#EEF3FA]/70 border border-slate-200 text-sm focus:outline-none focus:bg-white focus:border-[#25C77A]"
                    />
                  </div>

                  <div className="pt-4 border-t border-slate-100 space-y-5">
                    <h2 className="text-lg font-bold text-[#1E293B]">About Section Content</h2>
                    <div>
                      <label className="block text-sm font-semibold text-[#1E293B] mb-1.5">
                        About Card Heading
                      </label>
                      <input
                        type="text"
                        required
                        value={profileForm.aboutHeading}
                        onChange={(e) => setProfileForm({ ...profileForm, aboutHeading: e.target.value })}
                        className="w-full px-4 py-2.5 rounded-xl bg-[#EEF3FA]/70 border border-slate-200 text-sm focus:outline-none focus:bg-white focus:border-[#25C77A]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-[#1E293B] mb-1.5">
                        About Paragraph 1
                      </label>
                      <textarea
                        rows={3}
                        required
                        value={profileForm.aboutParagraph1}
                        onChange={(e) =>
                          setProfileForm({ ...profileForm, aboutParagraph1: e.target.value })
                        }
                        className="w-full px-4 py-2.5 rounded-xl bg-[#EEF3FA]/70 border border-slate-200 text-sm focus:outline-none focus:bg-white focus:border-[#25C77A]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-[#1E293B] mb-1.5">
                        About Paragraph 2
                      </label>
                      <textarea
                        rows={3}
                        value={profileForm.aboutParagraph2}
                        onChange={(e) =>
                          setProfileForm({ ...profileForm, aboutParagraph2: e.target.value })
                        }
                        className="w-full px-4 py-2.5 rounded-xl bg-[#EEF3FA]/70 border border-slate-200 text-sm focus:outline-none focus:bg-white focus:border-[#25C77A]"
                      />
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 space-y-5">
                    <h2 className="text-lg font-bold text-[#1E293B]">Contact Information</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <label className="block text-sm font-semibold text-[#1E293B] mb-1.5">
                          Contact Email
                        </label>
                        <input
                          type="email"
                          required
                          value={profileForm.email}
                          onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                          className="w-full px-4 py-2.5 rounded-xl bg-[#EEF3FA]/70 border border-slate-200 text-sm focus:outline-none focus:bg-white focus:border-[#25C77A]"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-[#1E293B] mb-1.5">Location</label>
                        <input
                          type="text"
                          required
                          value={profileForm.location}
                          onChange={(e) => setProfileForm({ ...profileForm, location: e.target.value })}
                          className="w-full px-4 py-2.5 rounded-xl bg-[#EEF3FA]/70 border border-slate-200 text-sm focus:outline-none focus:bg-white focus:border-[#25C77A]"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-[#1E293B] mb-1.5">
                          WhatsApp Display Number
                        </label>
                        <input
                          type="text"
                          required
                          value={profileForm.whatsappDisplay}
                          onChange={(e) =>
                            setProfileForm({ ...profileForm, whatsappDisplay: e.target.value })
                          }
                          className="w-full px-4 py-2.5 rounded-xl bg-[#EEF3FA]/70 border border-slate-200 text-sm focus:outline-none focus:bg-white focus:border-[#25C77A]"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-[#1E293B] mb-1.5">
                          WhatsApp Link
                        </label>
                        <input
                          type="url"
                          required
                          value={profileForm.whatsappLink}
                          onChange={(e) =>
                            setProfileForm({ ...profileForm, whatsappLink: e.target.value })
                          }
                          className="w-full px-4 py-2.5 rounded-xl bg-[#EEF3FA]/70 border border-slate-200 text-sm focus:outline-none focus:bg-white focus:border-[#25C77A]"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-sm font-semibold text-[#1E293B] mb-1.5">
                          GitHub Profile URL
                        </label>
                        <input
                          type="url"
                          required
                          value={profileForm.githubUrl}
                          onChange={(e) => setProfileForm({ ...profileForm, githubUrl: e.target.value })}
                          className="w-full px-4 py-2.5 rounded-xl bg-[#EEF3FA]/70 border border-slate-200 text-sm focus:outline-none focus:bg-white focus:border-[#25C77A]"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#25C77A] text-white text-sm font-semibold hover:bg-[#2EDB88] disabled:opacity-65 transition-colors cursor-pointer"
                    >
                      {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>Save Changes</span>
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </main>
      </div>

      {/* Delete Confirmation Modals */}
      {confirmDeleteMsg && (
        <ConfirmDialog
          title="Delete Contact Message"
          description={`Are you sure you want to permanently delete the inquiry from ${confirmDeleteMsg.name}?`}
          busy={saving}
          onCancel={() => setConfirmDeleteMsg(null)}
          onConfirm={() => void handleDeleteMessage(confirmDeleteMsg)}
        />
      )}
      {confirmDeleteProj && (
        <ConfirmDialog
          title="Delete Project"
          description={`Remove "${confirmDeleteProj.title}" from your public portfolio?`}
          busy={saving}
          onCancel={() => setConfirmDeleteProj(null)}
          onConfirm={() => void handleDeleteProject(confirmDeleteProj)}
        />
      )}
      {confirmDeleteSkill && (
        <ConfirmDialog
          title="Delete Skill"
          description={`Remove "${confirmDeleteSkill.name}" from your skills grid?`}
          busy={saving}
          onCancel={() => setConfirmDeleteSkill(null)}
          onConfirm={() => void handleDeleteSkill(confirmDeleteSkill)}
        />
      )}
      {confirmDeleteExp && (
        <ConfirmDialog
          title="Delete Experience Entry"
          description={`Remove "${confirmDeleteExp.title}" from your experience timeline?`}
          busy={saving}
          onCancel={() => setConfirmDeleteExp(null)}
          onConfirm={() => void handleDeleteExp(confirmDeleteExp)}
        />
      )}

      {/* Project Create/Edit Modal */}
      {(creatingProject || editingProject) && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl bg-white rounded-2xl p-6 sm:p-7 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-[#1E293B]">
                {editingProject ? 'Edit Project' : 'Add Project'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setCreatingProject(false);
                  setEditingProject(null);
                }}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveProject} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1E293B] mb-1">Project Title</label>
                  <input
                    type="text"
                    required
                    value={projForm.title}
                    onChange={(e) => setProjForm({ ...projForm, title: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#EEF3FA]/70 border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1E293B] mb-1">Category</label>
                  <select
                    value={projForm.category}
                    onChange={(e) =>
                      setProjForm({
                        ...projForm,
                        category: e.target.value === 'game' ? 'game' : 'website',
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#EEF3FA]/70 border border-slate-200 text-sm"
                  >
                    <option value="website">Website Project</option>
                    <option value="game">Game Project</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1E293B] mb-1">GitHub Repo URL</label>
                  <input
                    type="url"
                    required
                    value={projForm.htmlUrl}
                    onChange={(e) => setProjForm({ ...projForm, htmlUrl: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#EEF3FA]/70 border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1E293B] mb-1">Live URL</label>
                  <input
                    type="url"
                    value={projForm.homepageUrl}
                    onChange={(e) => setProjForm({ ...projForm, homepageUrl: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#EEF3FA]/70 border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1E293B] mb-1">Primary Language</label>
                  <input
                    type="text"
                    required
                    value={projForm.primaryLanguage}
                    onChange={(e) => setProjForm({ ...projForm, primaryLanguage: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#EEF3FA]/70 border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                    Tech Stack (comma separated)
                  </label>
                  <input
                    type="text"
                    value={projForm.languagesText}
                    onChange={(e) => setProjForm({ ...projForm, languagesText: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#EEF3FA]/70 border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E293B] mb-1">Image URL</label>
                <input
                  type="text"
                  required
                  value={projForm.imageUrl}
                  onChange={(e) => setProjForm({ ...projForm, imageUrl: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#EEF3FA]/70 border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E293B] mb-1">Description</label>
                <textarea
                  rows={3}
                  required
                  value={projForm.description}
                  onChange={(e) => setProjForm({ ...projForm, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#EEF3FA]/70 border border-slate-200 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setCreatingProject(false);
                    setEditingProject(null);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#EEF3FA] text-[#1E293B] text-sm font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#25C77A] text-white text-sm font-semibold hover:bg-[#2EDB88] disabled:opacity-65 cursor-pointer"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editingProject ? 'Update Project' : 'Create Project'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Skill Create/Edit Modal */}
      {(creatingSkill || editingSkill) && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white rounded-2xl p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-[#1E293B]">
                {editingSkill ? 'Edit Skill' : 'Add Skill'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setCreatingSkill(false);
                  setEditingSkill(null);
                }}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveSkill} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#1E293B] mb-1">Skill Name</label>
                <input
                  type="text"
                  required
                  value={skillForm.name}
                  onChange={(e) => setSkillForm({ ...skillForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#EEF3FA]/70 border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1E293B] mb-1">Category</label>
                <input
                  type="text"
                  required
                  value={skillForm.category}
                  onChange={(e) => setSkillForm({ ...skillForm, category: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#EEF3FA]/70 border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                  Proficiency Level ({skillForm.defaultLevel}%)
                </label>
                <input
                  type="range"
                  min={20}
                  max={100}
                  step={1}
                  value={skillForm.defaultLevel}
                  onChange={(e) => setSkillForm({ ...skillForm, defaultLevel: Number(e.target.value) })}
                  className="w-full accent-[#25C77A]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1E293B] mb-1">Icon</label>
                <select
                  value={skillForm.iconKey}
                  onChange={(e) => setSkillForm({ ...skillForm, iconKey: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#EEF3FA]/70 border border-slate-200 text-sm"
                >
                  {TECH_ICON_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setCreatingSkill(false);
                    setEditingSkill(null);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#EEF3FA] text-[#1E293B] text-sm font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#25C77A] text-white text-sm font-semibold hover:bg-[#2EDB88] disabled:opacity-65 cursor-pointer"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editingSkill ? 'Update Skill' : 'Create Skill'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Experience Create/Edit Modal */}
      {(creatingExp || editingExp) && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-white rounded-2xl p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-[#1E293B]">
                {editingExp ? 'Edit Experience' : 'Add Experience'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setCreatingExp(false);
                  setEditingExp(null);
                }}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveExp} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#1E293B] mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={expForm.title}
                  onChange={(e) => setExpForm({ ...expForm, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#EEF3FA]/70 border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1E293B] mb-1">Focus / Subtitle</label>
                <input
                  type="text"
                  required
                  value={expForm.focus}
                  onChange={(e) => setExpForm({ ...expForm, focus: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#EEF3FA]/70 border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                  Key Points (one per line)
                </label>
                <textarea
                  rows={4}
                  required
                  value={expForm.pointsText}
                  onChange={(e) => setExpForm({ ...expForm, pointsText: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#EEF3FA]/70 border border-slate-200 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setCreatingExp(false);
                    setEditingExp(null);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#EEF3FA] text-[#1E293B] text-sm font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#25C77A] text-white text-sm font-semibold hover:bg-[#2EDB88] disabled:opacity-65 cursor-pointer"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editingExp ? 'Update Entry' : 'Add Entry'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function ConfirmDialog({
  title,
  description,
  busy,
  onCancel,
  onConfirm,
}: {
  title: string;
  description: string;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-sm bg-white rounded-2xl p-6 shadow-xl border border-slate-200">
        <h3 className="text-base font-bold text-[#1E293B]">{title}</h3>
        <p className="mt-2 text-sm text-[#64748B] leading-relaxed">{description}</p>
        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="px-4 py-2 rounded-xl bg-[#EEF3FA] text-[#1E293B] text-sm font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E74C5A] text-white text-sm font-semibold hover:bg-[#d13a48] disabled:opacity-65 cursor-pointer"
          >
            {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Delete</span>
          </button>
        </div>
      </div>
    </div>
  );
}
