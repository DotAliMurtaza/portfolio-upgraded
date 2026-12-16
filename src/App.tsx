/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { AdminAuthView } from './components/admin/AdminAuthView.tsx';
import { AdminDashboard } from './components/admin/AdminDashboard.tsx';
import { AboutSection } from './components/portfolio/AboutSection.tsx';
import { ContactSection } from './components/portfolio/ContactSection.tsx';
import { ExperienceSection } from './components/portfolio/ExperienceSection.tsx';
import { Footer } from './components/portfolio/Footer.tsx';
import { HeroSection } from './components/portfolio/HeroSection.tsx';
import { IntroOverlay } from './components/portfolio/IntroOverlay.tsx';
import { Navbar } from './components/portfolio/Navbar.tsx';
import { ProjectsSection } from './components/portfolio/ProjectsSection.tsx';
import { ServicesSection } from './components/portfolio/ServicesSection.tsx';
import { SkillsSection } from './components/portfolio/SkillsSection.tsx';
import { DEFAULT_PORTFOLIO_DATA } from './data/defaultPortfolio.ts';
import type { AdminUser, PortfolioData } from './types/portfolio.ts';

const CUSTOM_AVATAR_KEY = 'ali_murtaza_custom_avatar_v1';
const INTRO_COMPLETED_KEY = 'ali_murtaza_intro_completed_v2';
const SECTION_IDS = ['home', 'about', 'experience', 'projects', 'services', 'skills', 'contact'];

export default function App() {
  const [route, setRoute] = useState<'portfolio' | 'admin'>(() =>
    window.location.pathname.startsWith('/admin') ? 'admin' : 'portfolio'
  );

  // Portfolio state seeded immediately with canonical defaults so zero layout shift occurs
  const [portfolio, setPortfolio] = useState<PortfolioData>(DEFAULT_PORTFOLIO_DATA);
  const [projectsLoading, setProjectsLoading] = useState(false);

  // Intro & active section state (identical to original portfolio)
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    if (window.location.pathname.startsWith('/admin')) return false;
    try {
      return sessionStorage.getItem(INTRO_COMPLETED_KEY) !== 'true';
    } catch {
      return true;
    }
  });
  const [activeSection, setActiveSection] = useState('home');
  const [customAvatar, setCustomAvatar] = useState<string | null>(() => {
    try {
      return localStorage.getItem(CUSTOM_AVATAR_KEY);
    } catch {
      return null;
    }
  });

  // Admin auth state (held in React memory + server HttpOnly cookie, never localStorage)
  const [adminStatusLoading, setAdminStatusLoading] = useState(true);
  const [hasAdmin, setHasAdmin] = useState(false);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const authTokenRef = useRef<string | null>(null);
  authTokenRef.current = authToken;

  const avatarSrc = customAvatar || portfolio.profile.defaultAvatarUrl;

  const fetchPortfolio = useCallback(async () => {
    try {
      const res = await fetch('/api/portfolio');
      if (!res.ok) return;
      const payload = (await res.json()) as { ok?: boolean; data?: PortfolioData };
      if (payload.ok && payload.data) {
        setPortfolio(payload.data);
      }
    } catch {
      // Keep default data on transient network failure
    } finally {
      setProjectsLoading(false);
    }
  }, []);

  const fetchAdminStatus = useCallback(async (tokenOverride?: string | null) => {
    setAdminStatusLoading(true);
    try {
      const headers: Record<string, string> = {};
      const tokenToUse = tokenOverride ?? authTokenRef.current;
      if (tokenToUse) {
        headers.Authorization = `Bearer ${tokenToUse}`;
      }
      const res = await fetch('/api/admin/status', { headers });
      if (!res.ok) return;
      const data = (await res.json()) as {
        ok?: boolean;
        hasAdmin?: boolean;
        authenticated?: boolean;
        admin?: AdminUser | null;
      };
      if (data.ok) {
        setHasAdmin(Boolean(data.hasAdmin));
        if (data.authenticated && data.admin) {
          setAdminUser(data.admin);
        } else {
          setAdminUser(null);
          setAuthToken(null);
        }
      }
    } catch {
      // ignore
    } finally {
      setAdminStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchPortfolio();
  }, [fetchPortfolio]);

  useEffect(() => {
    if (route === 'admin') {
      void fetchAdminStatus();
    }
  }, [route, fetchAdminStatus]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(window.location.pathname.startsWith('/admin') ? 'admin' : 'portfolio');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (route !== 'portfolio') return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            if (SECTION_IDS.includes(id)) {
              setActiveSection(id);
            }
          }
        }
      },
      { rootMargin: '-40% 0px -45% 0px', threshold: 0.05 }
    );
    for (const id of SECTION_IDS) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [route]);

  const navigateToSection = (sectionId: string) => {
    setActiveSection(sectionId);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const openAdminPortal = () => {
    if (!window.location.pathname.startsWith('/admin')) {
      window.history.pushState({}, '', '/admin');
    }
    setRoute('admin');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const backToPortfolio = () => {
    if (window.location.pathname.startsWith('/admin')) {
      window.history.pushState({}, '', '/');
    }
    setRoute('portfolio');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleIntroComplete = () => {
    setShowIntro(false);
    try {
      sessionStorage.setItem(INTRO_COMPLETED_KEY, 'true');
    } catch {
      // ignore
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleReplayIntro = () => {
    try {
      sessionStorage.removeItem(INTRO_COMPLETED_KEY);
    } catch {
      // ignore
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    setShowIntro(true);
  };

  const handleUploadAvatar = (dataUrl: string) => {
    setCustomAvatar(dataUrl);
    try {
      localStorage.setItem(CUSTOM_AVATAR_KEY, dataUrl);
    } catch {
      // ignore
    }
  };

  const handleResetAvatar = () => {
    setCustomAvatar(null);
    try {
      localStorage.removeItem(CUSTOM_AVATAR_KEY);
    } catch {
      // ignore
    }
  };

  const handleLogout = async () => {
    try {
      const headers: Record<string, string> = { 'X-Requested-With': 'XMLHttpRequest' };
      if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
      }
      await fetch('/api/admin/logout', { method: 'POST', headers });
    } catch {
      // ignore
    } finally {
      setAdminUser(null);
      setAuthToken(null);
    }
  };

  if (route === 'admin') {
    if (adminStatusLoading) {
      return (
        <div className="min-h-screen bg-[#EEF3FA] text-[#1E293B] flex items-center justify-center gap-3">
          <Loader2 className="w-5 h-5 animate-spin text-[#25C77A]" />
          <span className="text-sm font-medium text-[#64748B]">Verifying administrator access...</span>
        </div>
      );
    }

    if (adminUser) {
      return (
        <AdminDashboard
          admin={adminUser}
          authToken={authToken}
          portfolio={portfolio}
          onPortfolioUpdated={fetchPortfolio}
          onLogout={handleLogout}
          onBackToPortfolio={backToPortfolio}
        />
      );
    }

    return (
      <AdminAuthView
        hasAdmin={hasAdmin}
        onRegistered={() => setHasAdmin(true)}
        onLoginSuccess={(token, admin) => {
          setAuthToken(token);
          setAdminUser(admin);
          setHasAdmin(true);
        }}
        onBackToPortfolio={backToPortfolio}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#EEF3FA] text-[#1E293B] overflow-x-clip">
      <AnimatePresence>
        {showIntro && <IntroOverlay avatarSrc={avatarSrc} onComplete={handleIntroComplete} />}
      </AnimatePresence>

      <Navbar
        activeSection={activeSection}
        avatarSrc={avatarSrc}
        name={portfolio.profile.name}
        onNavigate={navigateToSection}
        onOpenAdmin={openAdminPortal}
      />

      <main>
        <HeroSection
          profile={portfolio.profile}
          typingRoles={portfolio.typingRoles}
          avatarSrc={avatarSrc}
          isCustomAvatar={Boolean(customAvatar)}
          introDone={!showIntro}
          onUploadAvatar={handleUploadAvatar}
          onResetAvatar={handleResetAvatar}
          onHireClick={() => navigateToSection('contact')}
        />
        <AboutSection
          profile={portfolio.profile}
          techItems={portfolio.aboutTechItems}
          avatarSrc={avatarSrc}
          onUploadAvatar={handleUploadAvatar}
        />
        <ExperienceSection experience={portfolio.experience} />
        <ProjectsSection projects={portfolio.projects} loading={projectsLoading} />
        <ServicesSection services={portfolio.services} />
        <SkillsSection skills={portfolio.skills} />
        <ContactSection profile={portfolio.profile} />
      </main>

      <Footer
        profile={portfolio.profile}
        onNavigate={navigateToSection}
        onReplayIntro={handleReplayIntro}
      />
    </div>
  );
}
