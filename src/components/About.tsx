import React from 'react';
import { ShieldCheck, Compass, CheckCircle2, ExternalLink, Globe } from 'lucide-react';
import { Language } from '../types/index.ts';

interface AboutProps {
  lang: Language;
}

export const About: React.FC<AboutProps> = ({ lang }) => {
  const isEn = lang === 'en';

  const principles = [
    {
      title: isEn ? 'Explicit constraints over sprawl' : 'Чіткі обмеження замість розростання',
      desc: isEn
        ? 'Disciplined boundaries keep platforms fast and legible.'
        : 'Дисципліновані межі зберігають платформу швидкою та зрозумілою.'
    },
    {
      title: isEn ? 'Ownership by your team' : 'Легка підтримка вашою командою',
      desc: isEn
        ? 'Every configuration ships with runbooks and decision records.'
        : 'Кожне налаштування супроводжується інструкціями та журналом рішень (ADR).'
    },
    {
      title: isEn ? 'Risk-mitigated change' : 'Керовані зміни без ризику',
      desc: isEn
        ? 'Changes are tested on staging replicas before production.'
        : 'Зміни тестуються на тестових репліках до виходу в продакшн.'
    },
    {
      title: isEn ? 'Clean data over band-aids' : 'Чисті дані замість тимчасових латок',
      desc: isEn
        ? 'Native Cloud and Automation first, light Forge where needed.'
        : 'Спочатку нативний Cloud та автоматизація, легкий Forge там, де це справді потрібно.'
    }
  ];

  return (
    <section id="about" className="py-16 md:py-24 border-b border-neutral-200/80 dark:border-neutral-800/80 bg-white/55 dark:bg-[#101218]/55">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-3xl mb-10 md:mb-14">
          <div className="text-xs font-mono uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-2">
            {isEn ? 'ABOUT & PHILOSOPHY' : 'ПРО МЕНЕ ТА ПІДХІД'}
          </div>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-semibold text-neutral-900 dark:text-neutral-100 tracking-tight">
            {isEn ? 'Operable by your team, long after I leave.' : 'Керована вашою командою, навіть після завершення проєкту.'}
          </h2>
        </div>

        {/* 2-Column Split: Consultant Profile & Bio */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-10 items-start mb-12 md:mb-16">
          
          {/* Portrait & Core Identity */}
          <div className="md:col-span-5 lg:col-span-4 w-full max-w-sm mx-auto md:mx-0 space-y-4">
            <div className="relative rounded-lg overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900 aspect-square w-full shadow-sm">
              <img
                src="/assets/aistudio/image_94c47ce0.png"
                alt="Isaac Adebayo — Jira Expert & Atlassian Systems Consultant"
                className="w-full h-full object-cover object-top"
                referrerPolicy="no-referrer"
              />
              <div className="absolute bottom-3 left-3 right-3 bg-neutral-950/90 border border-neutral-800 px-3 py-2 rounded text-xs text-neutral-200 flex items-center justify-between">
                <span>Isaac Adebayo</span>
                <span className="font-mono text-neutral-400 text-[11px]">Alluvium Engineering</span>
              </div>
            </div>

            <div className="w-full p-4 rounded border border-neutral-200 dark:border-neutral-800 bg-white/92 dark:bg-[#15171e]/92 space-y-2 text-xs">
              <div className="flex items-center justify-between text-neutral-500">
                <span>{isEn ? 'Role' : 'Посада'}:</span>
                <span className="font-medium text-neutral-800 dark:text-neutral-200">Jira Expert</span>
              </div>
              <div className="flex items-center justify-between text-neutral-500">
                <span>{isEn ? 'Affiliation' : 'Компанія'}:</span>
                <a
                  href="https://alluvium.net/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                >
                  Alluvium Solutions <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <div className="flex items-center justify-between text-neutral-500">
                <span>{isEn ? 'Focus' : 'Спеціалізація'}:</span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400 font-semibold">ITSM · Cloud Migration</span>
              </div>
            </div>
          </div>

          {/* Detailed Narrative Bio */}
          <div className="md:col-span-7 lg:col-span-8 space-y-6 text-sm sm:text-base text-neutral-700 dark:text-neutral-300 leading-relaxed">
            <p className="text-base sm:text-lg font-medium text-neutral-900 dark:text-neutral-100 leading-normal">
              {isEn
                ? "I'm Isaac, an Atlassian systems & enterprise consultant. I've spent 6 years designing Jira, JSM, Confluence, Assets, and the wider Atlassian stack for organisations across Finance, Social Services, Transportation, and other enterprise industries — and I build every system so your own admins can run it without me."
                : 'Я Ісаак, консультант із систем та корпоративної архітектури Atlassian. Я вже 6 років проєктую Jira, JSM, Confluence, Assets та інші продукти Atlassian для організацій у сферах фінансів, соціальних сервісів, транспорту та великого бізнесу — і будую кожну систему так, щоб ваші адміністратори могли легко підтримувати її без мене.'}
            </p>

            <p>
              {isEn
                ? 'My focus is the operating model behind the configuration: fewer manual steps, cleaner data, lower license waste, and a platform your team can maintain after the engagement ends. As part of Alluvium, I guide organizations through Jira Service Management deployments, Server-to-Cloud migrations, custom automation rules, and governance hardening.'
                : 'Мій фокус — операційна модель, що стоїть за налаштуваннями: мінімум ручних операцій, чисті дані, оптимізовані витрати на ліцензії та платформа, яку команда може підтримувати самостійно. Разом із Alluvium я допомагаю впроваджувати JSM, проводити міграції в Cloud та вибудовувати стандарти безпеки.'}
            </p>

            <p>
              {isEn
                ? 'Too many Atlassian setups degenerate into tool sprawl where engineers fight confusing validation rules and managers struggle to extract a coherent report. By aligning Jira and JSM with practical delivery rhythms, Atlassian becomes a catalyst for momentum rather than an administrative tax.'
                : 'Занадто часто системи Atlassian перетворюються на лабіринт, де інженери змушені боротися із заплутаними екранами, а лідери не можуть отримати достовірні звіти. Налагоджуючи Jira та JSM відповідно до реальних ритмів розробки, ми робимо платформу надійним двигуном робочих процесів.'}
            </p>

            {/* Principles Checklist */}
            <div className="pt-6 border-t border-neutral-200 dark:border-neutral-800 space-y-4">
              <div className="text-xs font-mono uppercase tracking-wider text-neutral-400">
                {isEn ? 'Operating Principles' : 'Операційні принципи'}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {principles.map((p, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded border border-neutral-200 dark:border-neutral-800 bg-neutral-50/40 dark:bg-[#161619]"
                  >
                    <div className="flex items-start gap-2 mb-1.5">
                      <CheckCircle2 className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                      <h4 className="text-xs sm:text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                        {p.title}
                      </h4>
                    </div>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-normal pl-6">
                      {p.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
};
