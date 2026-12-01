export type Language = 'en' | 'uk';

export type DeploymentType = 'Cloud' | 'Data Center' | 'Hybrid / Migration' | 'Evaluating';

export interface CaseStudy {
  id: string;
  number: string;
  sector: {
    en: string;
    uk: string;
  };
  category: 'security' | 'itsm' | 'multiclient' | 'migration';
  title: {
    en: string;
    uk: string;
  };
  context: {
    en: string;
    uk: string;
  };
  intervention: {
    en: string;
    uk: string;
  };
  outcome: {
    en: string;
    uk: string;
  };
  metric?: {
    value: string;
    label: {
      en: string;
      uk: string;
    };
  };
  technicalHighlights: {
    en: string[];
    uk: string[];
  };
  tools: string[];
  sortOrder?: number;
}

export interface Certification {
  id: string;
  number: string;
  title: string;
  code?: string;
  verifyUrl?: string;
  issuedBy: string;
  skills: string[];
  sortOrder?: number;
}

export interface CapabilityPillar {
  id?: string;
  number: string;
  title: {
    en: string;
    uk: string;
  };
  description: {
    en: string;
    uk: string;
  };
  items: {
    en: string[];
    uk: string[];
  };
  sortOrder?: number;
}

export interface StartingPoint {
  id: string;
  title: {
    en: string;
    uk: string;
  };
  description: {
    en: string;
    uk: string;
  };
  remedy: {
    en: string;
    uk: string;
  };
  sortOrder?: number;
}

export interface EngagementTier {
  id?: string;
  number: string;
  title: {
    en: string;
    uk: string;
  };
  description: {
    en: string;
    uk: string;
  };
  idealFor: {
    en: string;
    uk: string;
  };
  deliverables: {
    en: string[];
    uk: string[];
  };
  sortOrder?: number;
}

export interface CallAgenda {
  id: string;
  title: string;
  description: string;
  durationMinutes: number;
  isActive: boolean;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BookingSettings {
  availableSlots: string[];
  blockedDates: string[];
  defaultTimezone: string;
  allowWeekends: boolean;
  slotBannerText: string;
  updatedAt?: unknown;
}

export interface PrincipleItem {
  titleEn: string;
  titleUk: string;
  descEn: string;
  descUk: string;
}

export interface ProfileContent {
  heroYears: string;
  heroCertCount: string;
  aboutHeadlineEn: string;
  aboutHeadlineUk: string;
  aboutLeadEn: string;
  aboutLeadUk: string;
  principles: PrincipleItem[];
  updatedAt?: unknown;
}

export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export interface BookingRecord {
  id: string;
  referenceCode: string;
  clientName: string;
  clientEmail: string;
  company: string;
  environment: string;
  agendaId: string;
  agendaTitle: string;
  date: string;
  time: string;
  timezone: string;
  notes: string;
  status: BookingStatus;
  adminNotes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BookedSlot {
  id: string;
  date: string;
  time: string;
  createdAt?: unknown;
}

export type InquiryStatus = 'new' | 'replied' | 'archived';

export interface InquiryRecord {
  id: string;
  referenceCode: string;
  name: string;
  email: string;
  deployment: string;
  scope: string;
  message: string;
  status: InquiryStatus;
  adminNotes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}
