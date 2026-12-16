import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  Briefcase,
  Code2,
  Download,
  FileCode,
  Github,
  Globe,
  Mail,
  MessageCircle,
  RotateCcw,
  Send,
  Upload,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { PortfolioProfile } from '../../types/portfolio.ts';
import { FloatingIconTile } from './FloatingIconTile.tsx';

interface HeroSectionProps {
  profile: PortfolioProfile;
  typingRoles: string[];
  avatarSrc: string;
  isCustomAvatar: boolean;
  introDone: boolean;
  onUploadAvatar: (dataUrl: string) => void;
  onResetAvatar: () => void;
  onHireClick: () => void;
}

export function HeroSection({
  profile,
  typingRoles,
  avatarSrc,
  isCustomAvatar,
  introDone,
  onUploadAvatar,
  onResetAvatar,
  onHireClick,
}: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const leftColRef = useRef<HTMLDivElement>(null);
  const rightColRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLSpanElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [roleIndex, setRoleIndex] = useState(0);
  const [typedText, setTypedText] = useState(typingRoles[0] || '');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!introDone || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      gsap
        .timeline({ defaults: { ease: 'power3.out' } })
        .fromTo(leftColRef.current, { opacity: 0, x: -52 }, { opacity: 1, x: 0, duration: 0.85 })
        .fromTo(
          nameRef.current,
          { clipPath: 'inset(0 100% 0 0)', opacity: 0.4 },
          { clipPath: 'inset(0 0% 0 0)', opacity: 1, duration: 0.9, ease: 'power4.out' },
          '-=0.5'
        )
        .fromTo(
          ctaRef.current ? Array.from(ctaRef.current.children) : [],
          { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 0.5, stagger: 0.12 },
          '-=0.45'
        )
        .fromTo(
          rightColRef.current,
          { opacity: 0, x: 52, scale: 0.86 },
          { opacity: 1, x: 0, scale: 1, duration: 0.95 },
          0.12
        );
    }, sectionRef);
    return () => ctx.revert();
  }, [introDone]);

  useEffect(() => {
    const roles = typingRoles.length > 0 ? typingRoles : [profile.title];
    const currentRole = roles[roleIndex % roles.length] || '';
    let timer: ReturnType<typeof setTimeout>;
    if (!deleting && typedText === currentRole) {
      timer = setTimeout(() => setDeleting(true), 1700);
    } else if (deleting && typedText === '') {
      setDeleting(false);
      setRoleIndex((prev) => (prev + 1) % roles.length);
    } else {
      timer = setTimeout(
        () => {
          const nextLength = deleting ? typedText.length - 1 : typedText.length + 1;
          setTypedText(currentRole.slice(0, nextLength));
        },
        deleting ? 34 : 62
      );
    }
    return () => clearTimeout(timer);
  }, [typedText, deleting, roleIndex, typingRoles, profile.title]);

  return (
    <section
      id="home"
      ref={sectionRef}
      className="relative overflow-hidden pt-12 pb-20 sm:pt-16 sm:pb-24 lg:pt-20 lg:pb-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          <div ref={leftColRef} className="lg:col-span-7 space-y-6">
            <p className="text-sm font-semibold tracking-wide text-[#189D5E]">{profile.title}</p>
            <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight text-[#1E293B] leading-[1.12] text-balance">
              Hello, I&apos;m{' '}
              <span ref={nameRef} className="inline-block text-[#25C77A]">
                {profile.name}
              </span>
            </h1>

            <div className="flex items-center gap-2 min-h-[2.25rem]">
              <span className="text-xl sm:text-2xl font-semibold text-[#E74C5A]">{typedText}</span>
              <span aria-hidden="true" className="inline-block w-0.5 h-6 bg-[#25C77A] animate-pulse" />
            </div>

            <p className="max-w-xl text-base sm:text-lg text-[#64748B] leading-relaxed">
              {profile.heroBio}
            </p>

            <div ref={ctaRef} className="flex flex-wrap items-center gap-4 pt-2">
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={onHireClick}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#25C77A] text-white font-semibold text-base shadow-[0_8px_22px_rgba(37,199,122,0.28)] hover:bg-[#2EDB88] hover:shadow-[0_12px_28px_rgba(37,199,122,0.36)] transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25C77A] focus-visible:ring-offset-2"
              >
                <Send className="w-4 h-4" />
                <span>Hire Me</span>
              </motion.button>

              <motion.a
                href="/api/cv"
                download="Ali_Murtaza_CV.pdf"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#25C77A] text-white font-semibold text-base shadow-[0_8px_22px_rgba(37,199,122,0.28)] hover:bg-[#2EDB88] hover:shadow-[0_12px_28px_rgba(37,199,122,0.36)] transition-all duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25C77A] focus-visible:ring-offset-2"
              >
                <Download className="w-4 h-4" />
                <span>Download CV</span>
              </motion.a>
            </div>

            <div className="pt-3 flex items-center gap-4">
              <a
                href={profile.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${profile.name} GitHub profile`}
                title="GitHub"
              >
                <FloatingIconTile size="md" delayMs={0}>
                  <Github className="w-5 h-5" />
                </FloatingIconTile>
              </a>
              <a
                href={`mailto:${profile.email}`}
                aria-label={`Send email to ${profile.name}`}
                title="Email"
              >
                <FloatingIconTile size="md" delayMs={250}>
                  <Mail className="w-5 h-5" />
                </FloatingIconTile>
              </a>
              <a
                href={profile.whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Chat with ${profile.name} on WhatsApp`}
                title="WhatsApp"
              >
                <FloatingIconTile size="md" delayMs={500}>
                  <MessageCircle className="w-5 h-5" />
                </FloatingIconTile>
              </a>
            </div>
          </div>

          <div ref={rightColRef} className="lg:col-span-5 flex flex-col items-center justify-center relative py-6">
            <div className="animate-float-slow relative flex items-center justify-center w-72 h-72 sm:w-84 sm:h-84 lg:w-96 lg:h-96">
              <div
                aria-hidden="true"
                className="absolute -top-6 left-1/2 -translate-x-1/2 w-56 h-72 bg-gradient-to-b from-white/75 via-[#25C77A]/18 to-transparent blur-xl rounded-full"
              />
              <div aria-hidden="true" className="absolute inset-4 rounded-full bg-[#25C77A]/25 blur-2xl" />
              <div
                aria-hidden="true"
                className="animate-spin-slow absolute inset-0 rounded-full border-2 border-dashed border-[#25C77A]/55"
              />
              <div
                aria-hidden="true"
                className="animate-spin-reverse-slow absolute inset-3 rounded-full border-2 border-transparent border-t-[#25C77A] border-r-[#25C77A]/40"
              />

              <div className="relative z-10 w-56 h-56 sm:w-68 sm:h-68 lg:w-76 lg:h-76 rounded-full p-1.5 bg-white shadow-[0_14px_40px_rgba(37,199,122,0.28)] ring-4 ring-[#25C77A]/80 group overflow-hidden">
                <img
                  src={avatarSrc}
                  alt={`${profile.name} — ${profile.title}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full rounded-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-x-0 bottom-0 pb-4 pt-8 bg-gradient-to-t from-slate-900/75 via-slate-900/35 to-transparent opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-[#1E293B] text-xs font-semibold shadow-sm hover:bg-[#25C77A] hover:text-white transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Replace Photo</span>
                  </button>
                  {isCustomAvatar && (
                    <button
                      type="button"
                      onClick={onResetAvatar}
                      aria-label="Reset to GitHub profile avatar"
                      title="Reset to GitHub avatar"
                      className="inline-flex items-center justify-center p-1.5 rounded-lg bg-white/90 text-[#1E293B] hover:bg-[#E74C5A] hover:text-white transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file || !file.type.startsWith('image/')) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      if (typeof reader.result === 'string') {
                        onUploadAvatar(reader.result);
                      }
                    };
                    reader.readAsDataURL(file);
                  }}
                  className="hidden"
                  aria-label="Upload custom profile portrait"
                />
              </div>

              <div className="absolute top-3 left-4 z-20">
                <FloatingIconTile size="sm" delayMs={0}>
                  <Code2 className="w-4 h-4" />
                </FloatingIconTile>
              </div>
              <div className="absolute top-6 right-2 z-20">
                <FloatingIconTile size="sm" delayMs={350}>
                  <Briefcase className="w-4 h-4" />
                </FloatingIconTile>
              </div>
              <div className="absolute bottom-6 left-2 z-20">
                <FloatingIconTile size="sm" delayMs={650}>
                  <FileCode className="w-4 h-4" />
                </FloatingIconTile>
              </div>
              <div className="absolute bottom-3 right-5 z-20">
                <FloatingIconTile size="sm" delayMs={950}>
                  <Globe className="w-4 h-4" />
                </FloatingIconTile>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
