import { CaseStudy, Certification, CapabilityPillar, EngagementTier } from '../types/index.ts';

export const CASE_STUDIES: CaseStudy[] = [
  {
    id: 'case-01',
    number: '01',
    sector: {
      en: 'Software Delivery · Jira DC & Cloud',
      uk: 'Інженерна розробка · Jira DC та Cloud',
    },
    category: 'migration',
    title: {
      en: 'Cross-functional delivery pipeline and workflow unification (Jira DC to Cloud, and on each)',
      uk: 'Уніфікація міжкомандного пайплайну розробки та процесів (Jira DC і Cloud)',
    },
    context: {
      en: 'Distributed product, platform, and operations squads across Finance and Transportation operated divergent Jira Data Center and Cloud workflows with conflicting status definitions and manual release tracking.',
      uk: 'Розподілені продуктові та інженерні команди працювали в розрізнених процесах Jira Data Center і Cloud із неузгодженими статусами та ручним контролем релізів.',
    },
    intervention: {
      en: 'Standardized core delivery lifecycles across both Jira Data Center and Jira Cloud, unified issue type and field schemes during migration, and linked Git commits, PRs, and CI/CD gates directly to Jira epics.',
      uk: 'Стандартизовано життєві цикли задач у Jira Data Center та Cloud, уніфіковано схеми полів під час міграції й інтегровано Git та CI/CD безпосередньо з епіками Jira.',
    },
    outcome: {
      en: 'End-to-end portfolio visibility across hybrid and Cloud teams, cutting release coordination overhead by 60% without disrupting active sprints.',
      uk: 'Наскрізна прозорість портфоліо та скорочення витрат часу на координацію релізів на 60% без зупинки поточних спринтів.',
    },
    metric: {
      value: '-60%',
      label: {
        en: 'Manual release coordination overhead across squads',
        uk: 'Час на ручну координацію релізів між командами',
      },
    },
    technicalHighlights: {
      en: [
        'Harmonized 35+ divergent team workflows across DC and Cloud into 5 clean enterprise delivery lifecycles',
        'Configured Advanced Roadmaps / Plans hierarchy giving leadership reliable cross-squad capacity forecasting',
        'Integrated GitHub/GitLab webhooks for automated branch, PR, and deployment status transitions',
        'Authored admin governance runbooks so internal Jira leads can onboard new squads consistently'
      ],
      uk: [
        'Уніфіковано понад 35 розрізнених процесів у DC та Cloud до 5 чітких стандартних життєвих циклів',
        'Налаштовано ієрархію в Advanced Roadmaps / Plans для точного прогнозування ресурсів',
        'Інтегровано вебхуки GitHub/GitLab для автопереходів задач за подіями коду',
        'Передано регламенти адміністрування для самостійного підключення нових команд'
      ]
    },
    tools: ['Jira Software Cloud & DC', 'Advanced Roadmaps', 'Automation for Jira', 'GitHub / GitLab', 'Confluence']
  },
  {
    id: 'case-02',
    number: '02',
    sector: {
      en: 'Enterprise Migration · Consolidation',
      uk: 'Корпоративна міграція · Консолідація',
    },
    category: 'migration',
    title: {
      en: 'Jira Enterprise migration and consolidation (Data Center to Atlassian Cloud and each)',
      uk: 'Корпоративна міграція та консолідація Jira (Data Center у Atlassian Cloud)',
    },
    context: {
      en: 'Multiple business units running fragmented legacy Jira Data Center and standalone Cloud sites faced rising infrastructure overhead, duplicated custom fields, and inconsistent compliance reporting.',
      uk: 'Кілька бізнес-підрозділів працювали на окремих інстансах Jira Data Center та Cloud із дублюванням кастомних полів і високими витратами на підтримку.',
    },
    intervention: {
      en: 'Executed full pre-migration schema rationalization, pruned 200+ redundant custom fields, consolidated multi-instance projects into a unified Atlassian Cloud Enterprise topology, and validated every step on staging replicas.',
      uk: 'Проведено аудит і очищення схем, скорочено понад 200 зайвих полів, консолідовано інстанси в єдину архітектуру Atlassian Cloud Enterprise із перевіркою на тестових репліках.',
    },
    outcome: {
      en: 'Zero data loss migration and consolidation of 180,000+ historical issues across business units with zero weekday production disruption.',
      uk: 'Консолідація та міграція понад 180 000 задач без втрати даних і без зупинки робочих процесів у будні дні.',
    },
    metric: {
      value: '180k+',
      label: {
        en: 'Issues consolidated and migrated with zero data loss',
        uk: 'Задач консолідовано та перенесено без жодних втрат',
      },
    },
    technicalHighlights: {
      en: [
        'Executed JCMA dry-run migrations on isolated staging replicas prior to production cutover windows',
        'Consolidated overlapping permission, notification, and field configuration schemes across merged sites',
        'Evaluated Marketplace app parity and replaced legacy Server add-ons with native Cloud Automation & Forge',
        'Delivered Architecture Decision Records (ADRs) and post-migration admin handover sessions'
      ],
      uk: [
        'Виконано тестові прогони JCMA на ізольованих репліках перед фінальним переключенням',
        'Об’єднано дублюючі схеми прав доступу, сповіщень і конфігурацій полів',
        'Замінено застарілі серверні плагіни на нативну автоматизацію Cloud та Forge',
        'Підготовлено ADR-документацію та проведено навчання внутрішніх адміністраторів'
      ]
    },
    tools: ['Atlassian Cloud Enterprise', 'Jira Data Center', 'JCMA', 'Forge', 'Confluence']
  },
  {
    id: 'case-03',
    number: '03',
    sector: {
      en: 'ITSM · Incident Management',
      uk: 'ITSM · Управління інцидентами',
    },
    category: 'itsm',
    title: {
      en: 'Incident Management migration and implementation',
      uk: 'Міграція та впровадження системи управління інцидентами',
    },
    context: {
      en: 'A regulated service organization across Social Services and enterprise IT relied on disconnected ticketing tools and manual email/chat escalations, leaving P1/P2 incidents without clear ownership or post-incident records.',
      uk: 'Регульована організація використовувала розрізнені інструменти й ручну ескалацію через пошту та чати, через що критичні інциденти втрачали відповідальних і аудит-слід.',
    },
    intervention: {
      en: 'Migrated legacy incident workflows into Jira Service Management with structured severity classification, automated on-call paging, calendar-aware SLAs, Assets dependency mapping, and automated Confluence post-mortems.',
      uk: 'Перенесено процеси інцидентів у Jira Service Management із класифікацією критичності, автовикликом чергових, точними SLA, зв’язкою з Assets та автостворенням ретроспектив у Confluence.',
    },
    outcome: {
      en: '40% faster Mean Time to Resolution (MTTR) with full audit traceability from initial alert through root-cause sign-off.',
      uk: 'Прискорення вирішення інцидентів (MTTR) на 40% із повною простежуваністю від первинного алерту до фіксації першопричини.',
    },
    metric: {
      value: '-40%',
      label: {
        en: 'Reduction in Mean Time to Resolution (MTTR)',
        uk: 'Скорочення середнього часу вирішення інцидентів',
      },
    },
    technicalHighlights: {
      en: [
        'Migrated historical incident records and SLA audit logs cleanly into JSM without breaking reporting continuity',
        'Connected monitoring webhooks to trigger automated P1 incident creation, Slack/Teams war-rooms, and on-call alerts',
        'Linked impacted services and infrastructure objects in Assets (CMDB) directly to active incident views',
        'Automated post-incident review templates in Confluence upon major incident closure'
      ],
      uk: [
        'Безпечно перенесено історію інцидентів та журнали SLA у Jira Service Management',
        'Підключено вебхуки моніторингу для автостворення P1-інцидентів і сповіщення чергових',
        'Прив’язано сервіси та інфраструктурні об’єкти з Assets (CMDB) до карток інцидентів',
        'Автоматизовано формування звітів Post-Incident Review у Confluence після закриття інциденту'
      ]
    },
    tools: ['Jira Service Management', 'Opsgenie / On-Call', 'Assets (CMDB)', 'Automation for Jira', 'Confluence']
  },
  {
    id: 'case-04',
    number: '04',
    sector: {
      en: 'Enterprise Support · ITSM & ESM',
      uk: 'Корпоративна підтримка · ITSM та ESM',
    },
    category: 'itsm',
    title: {
      en: 'Multi-tier Jira Service Management optimization',
      uk: 'Оптимізація багаторівневої підтримки в Jira Service Management',
    },
    context: {
      en: 'A growing enterprise needed a unified service portal across IT, Operations, and Finance with clean intake routing, strict SLA accountability, and zero tickets languishing in generic queues.',
      uk: 'Зростаюча компанія потребувала єдиного порталу обслуговування для IT, операцій і фінансів із чіткою маршрутизацією, SLA та прозорими чергами L1–L3.',
    },
    intervention: {
      en: 'Redesigned unified JSM request catalogs and dynamic forms, built Tier 1–3 queue hierarchies, configured business-calendar SLA metrics, and automated specialist assignment backed by Confluence knowledge articles.',
      uk: 'Оновлено каталог запитів і динамічні форми JSM, налаштовано багаторівневі черги L1–L3, таймери SLA за робочим графіком і автопризначення спеціалістів із базою знань Confluence.',
    },
    outcome: {
      en: 'Over 45% reduction in first-response times, eliminating manual triage bottlenecks and surfacing clean service analytics for leadership.',
      uk: 'Скорочення часу першої реакції на понад 45%, усунення вузьких місць під час сортування та надійна звітність для керівництва.',
    },
    metric: {
      value: '-45%',
      label: {
        en: 'First-response time across enterprise service queues',
        uk: 'Час першої реакції у сервісних чергах',
      },
    },
    technicalHighlights: {
      en: [
        'Streamlined 8 fragmented intake channels into a unified, self-service JSM portal with dynamic Forms',
        'Implemented smart triage automation rules routing tickets based on service category, impact, and urgency',
        'Configured Assets object schemas linking employees to assigned hardware, software entitlements, and approvals',
        'Deflected repetitive Tier 1 requests with surfaced Confluence knowledge base articles inside the portal'
      ],
      uk: [
        'Об’єднано 8 розрізнених каналів звернень у єдиний портал самообслуговування JSM',
        'Впроваджено правила автоматичної маршрутизації за категорією сервісу, впливом і терміновістю',
        'Налаштовано схеми Assets для прив’язки працівників до обладнання, ПЗ та ланцюжків узгоджень',
        'Скорочено навантаження на L1 завдяки інтеграції статей бази знань Confluence у портал'
      ]
    },
    tools: ['Jira Service Management', 'JSM Forms', 'Assets (Insight)', 'Automation for Jira', 'Confluence']
  },
  {
    id: 'case-05',
    number: '05',
    sector: {
      en: 'Governance · Security & Licensing',
      uk: 'Управління · Безпека та ліцензії',
    },
    category: 'security',
    title: {
      en: 'Atlassian Guard security hardening & license rationalization',
      uk: 'Посилення безпеки з Atlassian Guard та оптимізація ліцензій',
    },
    context: {
      en: 'An enterprise in a regulated environment faced unmanaged project admin sprawl, overly permissive external access, manual user offboarding, and escalating seat costs across Jira and Confluence.',
      uk: 'Регульоване підприємство зіткнулося з надлишком проєктних адміністраторів, неконтрольованим доступом, ручним відкликанням прав та перевитратами на ліцензії.',
    },
    intervention: {
      en: 'Implemented Atlassian Guard with SAML SSO and automated SCIM user lifecycle provisioning, locked down global/project permission schemes, enforced issue-level security, and reclaimed dormant seats.',
      uk: 'Впроваджено Atlassian Guard із SAML SSO та SCIM-синхронізацією, посилено рольові схеми доступу та Issue Security і автоматизовано відкликання неактивних ліцензій.',
    },
    outcome: {
      en: 'Reclaimed 28% of dormant license spend immediately while achieving audit-ready identity governance across every Atlassian product.',
      uk: 'Звільнено 28% невикористовуваних ліцензій і забезпечено повну відповідність вимогам корпоративного аудиту безпеки.',
    },
    metric: {
      value: '28%',
      label: {
        en: 'Immediate reduction in recurring license waste',
        uk: 'Скорочення щомісячних витрат на невикористані ліцензії',
      },
    },
    technicalHighlights: {
      en: [
        'Configured Atlassian Guard SAML SSO and automated SCIM deprovisioning tied directly to corporate IdP',
        'Replaced ad-hoc user grants with strict role-based permission matrices and least-privilege admin boundaries',
        'Implemented automated 45-day dormancy reviews and Marketplace app usage audits to eliminate subscription waste',
        'Established Issue Security Schemes isolating sensitive Finance and Social Services operational records'
      ],
      uk: [
        'Налаштовано Atlassian Guard SAML SSO та автосинхронізацію життєвого циклу через корпоративний IdP',
        'Замінено персональні права на суворі рольові матриці з принципом найменших привілеїв',
        'Запроваджено регулярний перегляд неактивних акаунтів (45+ днів) та оптимізацію плагінів',
        'Налаштовано схеми Issue Security для ізоляції чутливих записів у фінансових і соціальних проєктах'
      ]
    },
    tools: ['Atlassian Guard', 'SAML SSO / SCIM', 'Jira & JSM', 'Confluence', 'License Analytics']
  }
];

export const CERTIFICATIONS: Certification[] = [
  {
    id: 'aca-jsmae',
    number: '01',
    title: 'Atlassian Certified in Jira Service Management Agent Essentials',
    code: 'ACA-JSMAE',
    issuedBy: 'Atlassian',
    skills: ['JSM queues & triage', 'SLA & incident execution', 'Customer portal workflows', 'Knowledge base deflection']
  },
  {
    id: 'acp-mjcp',
    number: '02',
    title: 'Atlassian Certified in Managing Jira Projects for Cloud',
    code: 'ACP-MJCP',
    verifyUrl: 'https://cp.certmetrics.com/atlassian/en/public/verify/credential/HBL75T1K11R41Y9B',
    issuedBy: 'Atlassian',
    skills: ['Jira Cloud project management', 'Scrum & Kanban boards', 'Workflows & permissions', 'Release & sprint reporting']
  },
  {
    id: 'acp-oa',
    number: '03',
    title: 'Atlassian Certified in Cloud Organization Administration',
    code: 'ACP-OA',
    verifyUrl: 'https://cp.certmetrics.com/atlassian/en/public/verify/credential/97CH5MGK2MFEQLWP',
    issuedBy: 'Atlassian',
    skills: ['Organization-level administration', 'Atlassian Guard & SAML SSO', 'SCIM user lifecycle provisioning', 'Security & domain governance']
  },
  {
    id: 'acp-jca',
    number: '04',
    title: 'Atlassian Certified Jira Administration for Cloud',
    code: 'ACP-JCA',
    verifyUrl: 'https://cp.certmetrics.com/atlassian/en/public/verify/credential/B2MX6G4C11RE1MKD',
    issuedBy: 'Atlassian',
    skills: ['Global & project schemes', 'Complex workflows & validators', 'Field configurations', 'Enterprise governance']
  }
];

export const CAPABILITY_PILLARS: CapabilityPillar[] = [
  {
    number: '01',
    title: {
      en: 'ITSM & Enterprise Service Desks / Portals',
      uk: 'ITSM та корпоративні сервіс-дески / портали',
    },
    description: {
      en: 'Service management portals and multi-tier queues structured around predictable response times, clean triage, and reliable incident governance.',
      uk: 'Сервісні портали та багаторівневі черги, побудовані навколо прогнозованого часу реакції, чіткого сортування та надійного управління інцидентами.',
    },
    items: {
      en: [
        'Enterprise JSM portals, dynamic request catalogs, and Tier 1–3 queue routing',
        'Incident, problem, change, and service request lifecycles with calendar SLAs',
        'Assets / CMDB dependency mapping and Confluence knowledge base deflection'
      ],
      uk: [
        'Корпоративні портали JSM, динамічні каталоги послуг і маршрутизація черг L1–L3',
        'Процеси інцидентів, проблем, змін та запитів із точними бізнес-SLA',
        'Карта активів Assets / CMDB та інтеграція бази знань Confluence'
      ]
    }
  },
  {
    number: '02',
    title: {
      en: 'Automation & Integration Engineering',
      uk: 'Інженерна автоматизація та інтеграції',
    },
    description: {
      en: 'Eliminate repetitive manual handoffs and connect Jira, JSM, and Assets directly into your DevOps, identity, and enterprise SaaS stack.',
      uk: 'Усунення ручних операцій та безшовне поєднання Jira, JSM і Assets із вашим DevOps, IdP та корпоративним SaaS-стеком.',
    },
    items: {
      en: [
        'Native Automation for Jira, REST API pipelines, and webhook orchestration',
        'DevOps, monitoring, and HR/CRM connectors across CI/CD and service workflows',
        'Lightweight Atlassian Forge extensions where native rules need targeted capability'
      ],
      uk: [
        'Нативна Automation for Jira, REST API пайплайни та оркестрація вебхуків',
        'Конектори до DevOps, моніторингу, HR та CRM у процесах розробки й підтримки',
        'Легкі додатки на Atlassian Forge там, де стандартних правил недостатньо'
      ]
    }
  },
  {
    number: '03',
    title: {
      en: 'Software Delivery (Migrations / Implementations) & Architecture / Planning',
      uk: 'Розробка (міграції / впровадження) та архітектура / планування',
    },
    description: {
      en: 'Risk-mitigated Data Center to Cloud migrations, instance consolidations, and cross-functional delivery planning architectures that scale cleanly.',
      uk: 'Безпечні міграції з Data Center у Cloud, консолідація інстансів та архітектура планування для крос-функціональних команд.',
    },
    items: {
      en: [
        'Data Center to Atlassian Cloud migrations, site consolidations, and staging dry-runs',
        'Clean Jira Software implementations with standardized workflows and field hygiene',
        'Advanced Roadmaps / Plans portfolio architecture and dependency planning'
      ],
      uk: [
        'Міграції з Data Center у Atlassian Cloud, об’єднання інстансів і тестові прогони',
        'Впровадження Jira Software зі стандартизованими процесами та чистими полями',
        'Архітектура портфельного планування та залежностей у Advanced Roadmaps / Plans'
      ]
    }
  },
  {
    number: '04',
    title: {
      en: 'Governance & License Optimisation',
      uk: 'Управління доступом та оптимізація ліцензій',
    },
    description: {
      en: 'Disciplined permission boundaries, Atlassian Guard identity controls, and continuous seat rationalization that eliminate configuration sprawl and waste.',
      uk: 'Чіткі межі прав доступу, контроль ідентичності через Atlassian Guard і постійна оптимізація ліцензій без хаосу та переплат.',
    },
    items: {
      en: [
        'Atlassian Guard, SAML SSO, automated SCIM provisioning, and audit readiness',
        'Least-privilege role schemes, issue security, and admin boundary guardrails',
        'Seat utilization audits, dormant account reclamation, and Marketplace rationalization'
      ],
      uk: [
        'Atlassian Guard, SAML SSO, автоматизація SCIM і готовність до аудитів',
        'Рольові матриці найменших привілеїв, Issue Security та контроль адмін-прав',
        'Аудит використання ліцензій, звільнення неактивних місць і оптимізація плагінів'
      ]
    }
  }
];

export const ENGAGEMENT_TIERS: EngagementTier[] = [
  {
    number: '01',
    title: {
      en: 'JSM & ITSM Optimization',
      uk: 'Оптимізація JSM та ITSM',
    },
    description: {
      en: 'Practical service desk restructuring, SLA design, and triage automation for teams looking to dramatically improve response metrics.',
      uk: 'Практичне переналаштування сервіс-деску, дизайн SLA та автоматизація маршрутизації для підвищення швидкості реакції.',
    },
    idealFor: {
      en: 'Support, IT, and operations teams struggling with slow response times, ticket chaos, or unorganized email intake.',
      uk: 'Команди підтримки та IT, які страждають від повільної обробки звернень, хаосу в чергах та пропущених дедлайнів.',
    },
    deliverables: {
      en: [
        'JSM portal & request catalog redesign',
        'Business-calendar SLA configurations',
        'Tier 1–3 queue hierarchy setup',
        'Automated ticket routing rules'
      ],
      uk: [
        'Оновлення порталу JSM та каталогу послуг',
        'Налаштування SLA за робочими графіками',
        'Ієрархія черг підтримки L1–L3',
        'Правила автоматичної маршрутизації'
      ]
    }
  },
  {
    number: '02',
    title: {
      en: 'Atlassian Cloud Migration',
      uk: 'Міграція в Atlassian Cloud',
    },
    description: {
      en: 'End-to-end migration execution from Server or Data Center to Cloud with meticulous pre-migration cleanup and zero data loss.',
      uk: 'Повний супровід міграції із Server/Data Center у Cloud із попереднім очищенням бази та без втрати даних.',
    },
    idealFor: {
      en: 'Organizations preparing to move from on-premise Jira/Confluence to modern Atlassian Cloud Enterprise.',
      uk: 'Організації, які планують перехід із локальних серверів у сучасне середовище Atlassian Cloud.',
    },
    deliverables: {
      en: [
        'Pre-migration database & app audit',
        'Field & workflow scheme consolidation',
        'Staging dry-run test execution',
        'Cutover execution & post-launch support'
      ],
      uk: [
        'Аудит бази даних та плагінів перед міграцією',
        'Консолідація полів та схем процесів',
        'Тестова міграція на копії середовища',
        'Фінальне перенесення та пост-міграційна підтримка'
      ]
    }
  },
  {
    number: '03',
    title: {
      en: 'Architecture & Health Audit',
      uk: 'Технічний та архітектурний аудит',
    },
    description: {
      en: 'A structured evaluation of system performance, permission schemes, custom field bloat, and license spend with prioritized fixes.',
      uk: 'Структурований аналіз продуктивності, прав доступу, надлишковості налаштувань та ліцензійних витрат.',
    },
    idealFor: {
      en: 'Engineering and IT leadership seeking an objective evaluation of Atlassian technical debt, compliance risk, and cost savings.',
      uk: 'Керівники IT та інженерії, яким потрібна незалежна оцінка технічного боргу, безпеки та оптимізації бюджету.',
    },
    deliverables: {
      en: [
        'Comprehensive health & risk scorecard',
        'Custom field & scheme bloat report',
        'License optimization & seat recovery plan',
        'Prioritized architectural roadmap'
      ],
      uk: [
        'Детальний звіт стану системи та матриця ризиків',
        'Аналіз надлишковості кастомних полів',
        'План скорочення витрат на ліцензії',
        'Пріоритизована дорожня карта покращень'
      ]
    }
  },
  {
    number: '04',
    title: {
      en: 'Custom Automation & Forge Delivery',
      uk: 'Кастомна автоматизація та Forge',
    },
    description: {
      en: 'Turnkey automation pipelines, REST API connectors, and bespoke Forge applications for unique business workflows.',
      uk: 'Розробка складних пайплайнів автоматизації, інтеграцій через REST API та спеціалізованих додатків Forge.',
    },
    idealFor: {
      en: 'Teams requiring complex multi-system sync (CRM, HR, Git, CI/CD) beyond out-of-the-box configuration.',
      uk: 'Команди, яким необхідна двостороння синхронізація із зовнішніми системами (CRM, HR, Git, CI/CD).',
    },
    deliverables: {
      en: [
        'Custom Automation for Jira rule suites',
        'ScriptRunner / Python automation scripts',
        'Atlassian Forge bespoke plugins',
        'System architecture documentation & handover'
      ],
      uk: [
        'Комплекси правил Automation for Jira',
        'Скрипти автоматизації на ScriptRunner / Python',
        'Розробка додатків Atlassian Forge',
        'Архітектурна документація та інструкції'
      ]
    }
  }
];

export const TYPICAL_STARTING_POINTS = [
  {
    id: 'jsm-portals',
    title: {
      en: 'Slow service triage, cluttered portals & missed SLAs',
      uk: 'Повільна обробка звернень, перевантажені портали та порушення SLA',
    },
    description: {
      en: 'Employees or external clients struggle to find the right request form, tickets sit unassigned in generic queues, and P1/P2 incidents escalate through ad-hoc chat messages.',
      uk: 'Користувачі не знаходять потрібних форм на порталі, тікети зависають без відповідальних, а критичні інциденти ескалюються вручну в чатах.',
    },
    remedy: {
      en: 'Clean JSM portal taxonomies, calendar-aware SLA timers, automated Tier 1–3 queue routing, and incident runbooks linked to Assets CMDB.',
      uk: 'Чітка структура порталу JSM, точні таймери SLA, автоматична маршрутизація черг L1–L3 та інцидент-процеси зі зв’язкою з Assets.',
    }
  },
  {
    id: 'delivery-workflows',
    title: {
      en: 'Fragmented delivery workflows & unreliable leadership reporting',
      uk: 'Фрагментовані процеси розробки та недостовірна звітність',
    },
    description: {
      en: 'Every department defines statuses, issue types, and estimation scales differently — making cross-team roadmaps, release tracking, and executive rollups impossible to trust.',
      uk: 'Кожен підрозділ по-різному використовує статуси й типи задач, через що неможливо побудувати надійні дорожні карти та зведені звіти.',
    },
    remedy: {
      en: 'Normalized Jira Software workflow & field schemes, cross-project release governance, and structured Advanced Roadmaps planning hierarchies.',
      uk: 'Стандартизовані схеми процесів і полів Jira Software, наскрізний контроль релізів та структуроване планування в Advanced Roadmaps.',
    }
  },
  {
    id: 'migrations-consolidation',
    title: {
      en: 'Data Center to Cloud migration risk & multi-instance sprawl',
      uk: 'Ризики міграції з Data Center у Cloud та роздробленість інстансів',
    },
    description: {
      en: 'Legacy Jira Data Center or acquired Cloud sites carry years of custom field bloat, conflicting plugins, and fragile configurations that stall migration timelines.',
      uk: 'Застарілі інстанси Data Center або окремі сайти Cloud накопичили сотні зайвих полів і конфліктних плагінів, що блокують міграцію.',
    },
    remedy: {
      en: 'Pre-migration schema rationalization, Marketplace parity audits, and repeatable JCMA dry-runs validated on staging replicas before cutover.',
      uk: 'Попереднє очищення схем, аудит плагінів і серія тестових міграцій на ізольованих репліках перед переходом у продакшн.',
    }
  },
  {
    id: 'automation-integration',
    title: {
      en: 'Manual handoffs, brittle scripts & disconnected tools',
      uk: 'Ручні переноси даних, крихкі скрипти та ізольовані інструменти',
    },
    description: {
      en: 'Teams copy-paste updates between Jira, JSM, Git pipelines, HR/onboarding tools, and monitoring systems — or rely on undocumented legacy scripts nobody dares touch.',
      uk: 'Команди вручну дублюють оновлення між Jira, JSM, Git, HR та моніторингом або залежать від застарілих скриптів без документації.',
    },
    remedy: {
      en: 'Maintainable Automation for Jira rules, clean REST API / webhook pipelines, and lightweight Forge apps backed by clear admin runbooks.',
      uk: 'Прозорі правила Automation for Jira, надійні інтеграції через REST API / вебхуки та легкі Forge-рішення з документацією.',
    }
  },
  {
    id: 'governance-licensing',
    title: {
      en: 'Admin sprawl, Atlassian Guard gaps & rising license costs',
      uk: 'Надлишок адмінів, прогалини безпеки та перевитрати на ліцензії',
    },
    description: {
      en: 'Too many project admins create unvetted fields and permissive access rules, offboarded staff retain seats, and recurring Cloud/Marketplace bills keep climbing.',
      uk: 'Занадто багато користувачів мають розширені права, звільнені працівники зберігають ліцензії, а рахунки за Cloud та плагіни постійно зростають.',
    },
    remedy: {
      en: 'Atlassian Guard SAML SSO & SCIM lifecycle enforcement, least-privilege role schemes, and automated 45-day seat reclamation.',
      uk: 'Налаштування Atlassian Guard SAML SSO та SCIM, рольові матриці найменших привілеїв і автоматичне звільнення неактивних ліцензій.',
    }
  }
];
