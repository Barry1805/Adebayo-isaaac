import React from 'react';
import { ArrowDown, ArrowUpRight, ShieldCheck, Layers, Award, Terminal, Calendar, MessageSquare } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext.tsx';
import { Language } from '../types/index.ts';

interface HeroProps {
  lang: Language;
  onOpenContact: () => void;
  onOpenBooking: () => void;
}

export const Hero: React.FC<HeroProps> = ({ lang, onOpenContact, onOpenBooking }) => {
  const isEn = lang === 'en';
  const { profileContent } = useSiteData();

  return (
    <section id="top" className="pt-24 pb-12 sm:pt-28 sm:pb-16 md:pt-36 md:pb-20 border-b border-neutral-200 dark:border-neutral-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Hero Intro Column — Leaves clear visual stage on top-right for 3D scene on desktop */}
        <div className="max-w-3xl lg:max-w-[44rem]">
          {/* Editorial Subdued Kicker (Zero-Pill Discipline) */}
          <div className="flex flex-wrap items-center gap-2 text-[11px] sm:text-xs font-mono uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-5 sm:mb-6">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Jira Expert & Atlassian Consultant</span>
            <span className="text-neutral-400 dark:text-neutral-600">/</span>
            <span className="text-neutral-500 dark:text-neutral-400">Alluvium Engineering Team</span>
          </div>

          {/* Main Headline */}
          <h1 className="text-3xl sm:text-5xl lg:text-[3.35rem] font-semibold tracking-tight text-neutral-950 dark:text-neutral-100 leading-[1.12] sm:leading-[1.1] mb-5 sm:mb-6 text-balance">
            {isEn ? (
              <>
                I design Atlassian systems that{' '}
                <span className="text-blue-600 dark:text-blue-400 font-normal">stay useful</span> as teams scale.
              </>
            ) : (
              <>
                Системи Atlassian, які{' '}
                <span className="text-blue-600 dark:text-blue-400 font-normal">залишаються керованими</span> зі зростанням команд.
              </>
            )}
          </h1>

          {/* Lead Prose */}
          <p className="text-base sm:text-lg lg:text-xl text-neutral-600 dark:text-neutral-400 leading-relaxed mb-8 sm:mb-10">
            {isEn
              ? 'I turn Jira, JSM, Confluence, and Assets into an operating system for delivery — with clearer ownership, less manual work, and reporting leaders can trust.'
              : 'Я перетворюю Jira, JSM, Confluence та Assets на операційну систему для розробки — з чіткою відповідальністю, мінімумом ручної праці та прозорою звітністю для керівництва.'}
          </p>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 sm:gap-4 mb-12 sm:mb-16">
            <button
              onClick={onOpenBooking}
              type="button"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 rounded transition-colors shadow-sm cursor-pointer group whitespace-nowrap shrink-0"
            >
              <Calendar className="w-4 h-4 text-blue-200 group-hover:scale-110 transition-transform shrink-0" />
              <span>{isEn ? 'Book a Discovery Call' : 'Забронювати дзвінок'}</span>
              <span className="text-[11px] font-mono text-blue-200 bg-blue-700/60 px-1.5 py-0.5 rounded ml-1">30 min</span>
            </button>

            <button
              onClick={onOpenContact}
              type="button"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-neutral-800 dark:text-neutral-200 bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-900 dark:hover:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MessageSquare className="w-4 h-4 text-neutral-500 shrink-0" />
              <span>{isEn ? 'Send Architecture Brief' : 'Надіслати бриф'}</span>
            </button>

            <div className="flex flex-wrap items-center gap-4 pt-1 sm:pt-0">
              <a
                href="#work"
                className="inline-flex items-center gap-1.5 py-2 sm:px-3 sm:py-3 text-xs font-mono text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                <span>{isEn ? 'See selected work ↓' : 'Переглянути кейси ↓'}</span>
              </a>

              <a
                href="#assessment"
                className="inline-flex items-center gap-1.5 py-2 sm:px-3 sm:py-3 text-xs font-mono text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                <span>{isEn ? 'Run health assessment →' : 'Швидка діагностика →'}</span>
              </a>
            </div>
          </div>
        </div>

        {/* Credibility Grid (4-Column strip strictly formatted) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5 pt-6 sm:pt-8 border-t border-neutral-200/80 dark:border-neutral-800/80 text-left">
          <div className="p-3.5 sm:p-5 rounded border border-neutral-200/90 dark:border-neutral-800/90 bg-white/88 dark:bg-[#15171e]/88 flex flex-col justify-between h-full">
            <div className="flex items-center gap-1.5 sm:gap-2 text-neutral-400 dark:text-neutral-500 mb-2">
              <Layers className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-500 shrink-0" />
              <span className="text-[11px] sm:text-xs font-mono">{isEn ? 'EXPERIENCE' : 'ДОСВІД'}</span>
            </div>
            <div>
              <div className="text-xl sm:text-2xl lg:text-3xl font-mono font-semibold text-neutral-900 dark:text-neutral-100 tabular-nums">
                {profileContent.heroYears}
              </div>
              <div className="text-[11px] sm:text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                {isEn ? 'years of hands-on delivery' : 'років практичної реалізації'}
              </div>
            </div>
          </div>

          <div className="p-3.5 sm:p-5 rounded border border-neutral-200/90 dark:border-neutral-800/90 bg-white/88 dark:bg-[#15171e]/88 flex flex-col justify-between h-full">
            <div className="flex items-center gap-1.5 sm:gap-2 text-neutral-400 dark:text-neutral-500 mb-2">
              <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-500 shrink-0" />
              <span className="text-[11px] sm:text-xs font-mono">{isEn ? 'STANDARDS' : 'СТАНДАРТИ'}</span>
            </div>
            <div>
              <div className="text-xl sm:text-2xl lg:text-3xl font-mono font-semibold text-neutral-900 dark:text-neutral-100 tabular-nums">
                {profileContent.heroCertCount}
              </div>
              <div className="text-[11px] sm:text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                {isEn ? 'Atlassian certifications' : 'сертифікацій Atlassian'}
              </div>
            </div>
          </div>

          <div className="p-3.5 sm:p-5 rounded border border-neutral-200/90 dark:border-neutral-800/90 bg-white/88 dark:bg-[#15171e]/88 flex flex-col justify-between h-full">
            <div className="flex items-center gap-1.5 sm:gap-2 text-neutral-400 dark:text-neutral-500 mb-2">
              <Terminal className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-500 shrink-0" />
              <span className="text-[11px] sm:text-xs font-mono">{isEn ? 'DEPLOYMENT' : 'ДЕПЛОЙМЕНТ'}</span>
            </div>
            <div>
              <div className="text-lg sm:text-2xl lg:text-3xl font-mono font-semibold text-neutral-900 dark:text-neutral-100">
                Cloud + DC
              </div>
              <div className="text-[11px] sm:text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                {isEn ? 'platform experience' : 'досвід на обох платформах'}
              </div>
            </div>
          </div>

          <div className="p-3.5 sm:p-5 rounded border border-neutral-200/90 dark:border-neutral-800/90 bg-white/88 dark:bg-[#15171e]/88 flex flex-col justify-between h-full">
            <div className="flex items-center gap-1.5 sm:gap-2 text-neutral-400 dark:text-neutral-500 mb-2">
              <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-500 shrink-0" />
              <span className="text-[11px] sm:text-xs font-mono">{isEn ? 'GOVERNANCE' : 'БЕЗПЕКА'}</span>
            </div>
            <div>
              <div className="text-lg sm:text-2xl lg:text-3xl font-mono font-semibold text-neutral-900 dark:text-neutral-100">
                Enterprise
              </div>
              <div className="text-[11px] sm:text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                {isEn ? 'security & compliance focus' : 'фокус на аудиті та надійності'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
