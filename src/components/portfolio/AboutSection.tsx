import { useRef } from 'react';
import { MapPin, Upload } from 'lucide-react';
import { motion } from 'motion/react';
import type { AboutTechItem, PortfolioProfile } from '../../types/portfolio.ts';
import { FloatingIconTile } from './FloatingIconTile.tsx';
import { SectionHeading } from './SectionHeading.tsx';
import { TechIcon } from './TechIcon.tsx';

interface AboutSectionProps {
  profile: PortfolioProfile;
  techItems: AboutTechItem[];
  avatarSrc: string;
  onUploadAvatar: (dataUrl: string) => void;
}

export function AboutSection({ profile, techItems, avatarSrc, onUploadAvatar }: AboutSectionProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <section id="about" className="py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          title="About Me"
          subtitle="Learn more about my skills, experience, and passion for technology."
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <motion.div
            initial={{ opacity: 0, x: -32 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 bg-white rounded-2xl p-6 sm:p-9 shadow-sm border border-slate-200/70 flex flex-col justify-between"
          >
            <div>
              <h3 className="text-2xl font-bold text-[#1E293B]">{profile.aboutHeading}</h3>
              <p className="mt-4 text-base text-[#1E293B]/90 leading-relaxed">{profile.aboutParagraph1}</p>
              <p className="mt-4 text-base text-[#64748B] leading-relaxed">{profile.aboutParagraph2}</p>

              <div className="mt-8">
                <h4 className="text-sm font-semibold text-[#1E293B] mb-4">Core Technologies &amp; Capabilities</h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
                  {techItems.map((tech, idx) => (
                    <motion.div
                      key={tech.name}
                      initial={{ opacity: 0, y: 14 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ delay: idx * 0.035, duration: 0.4 }}
                      className="group flex flex-col items-center justify-center text-center gap-2.5 p-3.5 rounded-xl bg-[#EEF3FA]/70 border border-slate-200/70 hover:bg-white hover:border-[#25C77A]/60 hover:shadow-md transition-all duration-250"
                    >
                      <FloatingIconTile size="sm" delayMs={(idx % 4) * 180}>
                        <TechIcon iconKey={tech.iconKey} className="w-5 h-5" />
                      </FloatingIconTile>
                      <span className="text-xs sm:text-sm font-semibold text-[#1E293B] group-hover:text-[#189D5E] transition-colors whitespace-nowrap">
                        {tech.name}
                      </span>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 32 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 flex items-center justify-center"
          >
            <div className="w-full max-w-[330px] bg-white rounded-2xl p-4 shadow-sm border border-slate-200/70 group">
              <div className="relative overflow-hidden rounded-xl bg-[#EEF3FA] aspect-[4/4.3]">
                <img
                  src={avatarSrc}
                  alt={`${profile.name} portrait`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-x-0 bottom-0 p-3.5 bg-gradient-to-t from-slate-900/75 via-slate-900/25 to-transparent flex items-end justify-between gap-2.5">
                  <div className="text-white min-w-0">
                    <p className="font-display font-bold text-base leading-tight">{profile.name}</p>
                    <p className="text-[11px] text-white/85 flex items-center gap-1 mt-0.5 truncate">
                      <MapPin className="w-3 h-3 text-[#25C77A] shrink-0" />
                      <span className="truncate">{profile.location}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/95 text-[#1E293B] text-[11px] font-semibold hover:bg-[#25C77A] hover:text-white transition-colors cursor-pointer shrink-0"
                  >
                    <Upload className="w-3 h-3" />
                    <span>Upload</span>
                  </button>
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
                    aria-label="Upload portrait image"
                  />
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
