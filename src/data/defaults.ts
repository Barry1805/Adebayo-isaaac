import {
  BookingSettings,
  CallAgenda,
  ProfileContent,
} from '../types/index.ts';

export const DEFAULT_CALL_AGENDAS: CallAgenda[] = [
  {
    id: 'agenda-architecture-discovery',
    title: 'Architecture & Health Discovery (System audit)',
    description:
      'Review Jira/JSM configuration sprawl, custom field debt, permission hygiene, and immediate stability priorities.',
    durationMinutes: 30,
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'agenda-jsm-itsm',
    title: 'JSM & ITSM Service Desk Overhaul (SLAs, Queues)',
    description:
      'Scope multi-tier queues, request portal taxonomy, incident severity workflows, and Assets CMDB linking.',
    durationMinutes: 30,
    isActive: true,
    sortOrder: 2,
  },
  {
    id: 'agenda-cloud-migration',
    title: 'Server to Cloud Migration Strategy & Scoping',
    description:
      'Assess Jira Data Center to Atlassian Cloud Enterprise readiness, app parity, JCMA dry-runs, and cutover windows.',
    durationMinutes: 45,
    isActive: true,
    sortOrder: 3,
  },
  {
    id: 'agenda-license-audit',
    title: 'License Optimization & Seat Reclamation',
    description:
      'Identify dormant seats, Marketplace subscription overlap, and Atlassian Guard SAML/SCIM governance controls.',
    durationMinutes: 30,
    isActive: true,
    sortOrder: 4,
  },
  {
    id: 'agenda-automation-forge',
    title: 'Custom Automation & Forge App Scoping',
    description:
      'Architect native Automation for Jira rules, REST/webhook pipelines, or targeted Atlassian Forge extensions.',
    durationMinutes: 30,
    isActive: true,
    sortOrder: 5,
  },
];

export const DEFAULT_BOOKING_SETTINGS: BookingSettings = {
  availableSlots: ['09:30', '10:30', '11:30', '14:00', '15:00', '16:00', '17:00'],
  blockedDates: [],
  defaultTimezone: 'UTC (GMT+0)',
  allowWeekends: false,
  slotBannerText: 'Slots Available This Week',
};

export const DEFAULT_PROFILE_CONTENT: ProfileContent = {
  heroYears: '6+',
  heroCertCount: '4',
  aboutHeadlineEn: 'Operable by your team, long after I leave.',
  aboutHeadlineUk: 'Керована вашою командою, навіть після завершення проєкту.',
  aboutLeadEn:
    "I'm Isaac, an Atlassian systems & enterprise consultant. I've spent 6 years designing Jira, JSM, Confluence, Assets, and the wider Atlassian stack for organisations across Finance, Social Services, Transportation, and other enterprise industries — and I build every system so your own admins can run it without me.",
  aboutLeadUk:
    'Я Ісаак, консультант із систем та корпоративної архітектури Atlassian. Я вже 6 років проєктую Jira, JSM, Confluence, Assets та інші продукти Atlassian для організацій у сферах фінансів, соціальних сервісів, транспорту та великого бізнесу — і будую кожну систему так, щоб ваші адміністратори могли легко підтримувати її без мене.',
  principles: [
    {
      titleEn: 'Explicit constraints over sprawl',
      titleUk: 'Чіткі обмеження замість розростання',
      descEn: 'Disciplined boundaries keep platforms fast and legible.',
      descUk: 'Дисципліновані межі зберігають платформу швидкою та зрозумілою.',
    },
    {
      titleEn: 'Ownership by your team',
      titleUk: 'Легка підтримка вашою командою',
      descEn: 'Every configuration ships with runbooks and decision records.',
      descUk: 'Кожне налаштування супроводжується інструкціями та журналом рішень (ADR).',
    },
    {
      titleEn: 'Risk-mitigated change',
      titleUk: 'Керовані зміни без ризику',
      descEn: 'Changes are tested on staging replicas before production.',
      descUk: 'Зміни тестуються на тестових репліках до виходу в продакшн.',
    },
    {
      titleEn: 'Clean data over band-aids',
      titleUk: 'Чисті дані замість тимчасових латок',
      descEn: 'Native Cloud and Automation first, light Forge where needed.',
      descUk: 'Спочатку нативний Cloud та автоматизація, легкий Forge там, де це справді потрібно.',
    },
  ],
};
