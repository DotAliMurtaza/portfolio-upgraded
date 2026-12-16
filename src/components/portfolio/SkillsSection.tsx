import { useState } from 'react';
import { Check, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { motion } from 'motion/react';
import type { PortfolioSkill } from '../../types/portfolio.ts';
import { FloatingIconTile } from './FloatingIconTile.tsx';
import { SectionHeading } from './SectionHeading.tsx';
import { TechIcon } from './TechIcon.tsx';

const SKILL_LEVELS_KEY = 'ali_murtaza_skill_levels_v1';

export function SkillsSection({ skills }: { skills: PortfolioSkill[] }) {
  const [editing, setEditing] = useState(false);
  const [customLevels, setCustomLevels] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem(SKILL_LEVELS_KEY);
      return saved ? (JSON.parse(saved) as Record<string, number>) : {};
    } catch {
      return {};
    }
  });

  const hasCustom = Object.keys(customLevels).length > 0;

  const updateLevel = (id: string, val: number) => {
    const next = { ...customLevels, [id]: val };
    setCustomLevels(next);
    try {
      localStorage.setItem(SKILL_LEVELS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  };

  return (
    <section id="skills" className="py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeading title="My Skills" subtitle="Technologies and Tools I Work With." />

        <div className="flex flex-wrap items-center justify-end gap-3 mb-8">
          {hasCustom && editing && (
            <button
              type="button"
              onClick={() => {
                setCustomLevels({});
                try {
                  localStorage.removeItem(SKILL_LEVELS_KEY);
                } catch {
                  // ignore
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#64748B] text-xs font-semibold border border-slate-200 hover:border-[#E74C5A] hover:text-[#E74C5A] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Defaults</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setEditing((prev) => !prev)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25C77A] ${
              editing
                ? 'bg-[#25C77A] text-white border-[#25C77A] shadow-xs'
                : 'bg-white text-[#1E293B] border-slate-200 hover:border-[#25C77A] hover:text-[#189D5E]'
            }`}
          >
            {editing ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Done Editing</span>
              </>
            ) : (
              <>
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Customize Levels</span>
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {skills.map((skill, idx) => {
            const level = customLevels[skill.id] ?? skill.defaultLevel;
            return (
              <motion.div
                key={skill.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                className="group bg-white rounded-2xl p-6 shadow-sm border border-slate-200/80 hover:border-[#25C77A] hover:-translate-y-1.5 hover:shadow-[0_14px_30px_rgba(37,199,122,0.16)] transition-all duration-300"
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <FloatingIconTile size="md" delayMs={(idx % 5) * 180}>
                      <TechIcon iconKey={skill.iconKey} className="w-5 h-5" />
                    </FloatingIconTile>
                    <div className="min-w-0">
                      <h3 className="text-lg font-bold text-[#1E293B] group-hover:text-[#189D5E] transition-colors truncate">
                        {skill.name}
                      </h3>
                      <p className="text-xs font-medium text-[#64748B]">{skill.category}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-5">
                  <div className="h-2.5 w-full rounded-full bg-[#EEF3FA] overflow-hidden">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      whileInView={{ scaleX: level / 100 }}
                      viewport={{ once: true, amount: 0.3 }}
                      transition={{ duration: 0.9, delay: 0.1 + idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                      style={{ transformOrigin: 'left center' }}
                      className="h-full w-full rounded-full bg-gradient-to-r from-[#25C77A] to-[#2EDB88] shadow-[0_0_10px_rgba(37,199,122,0.45)]"
                    />
                  </div>
                  {editing && (
                    <div className="mt-3 flex items-center gap-3">
                      <label htmlFor={`skill-range-${skill.id}`} className="sr-only">
                        Adjust {skill.name} level
                      </label>
                      <input
                        id={`skill-range-${skill.id}`}
                        type="range"
                        min={20}
                        max={100}
                        step={5}
                        value={level}
                        onChange={(e) => updateLevel(skill.id, Number(e.target.value))}
                        className="w-full accent-[#25C77A] cursor-pointer"
                      />
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
