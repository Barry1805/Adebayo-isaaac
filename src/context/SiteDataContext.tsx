import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../lib/firebase.ts';
import {
  CAPABILITY_PILLARS,
  CASE_STUDIES,
  CERTIFICATIONS,
  ENGAGEMENT_TIERS,
  TYPICAL_STARTING_POINTS,
} from '../data/content.ts';
import {
  DEFAULT_BOOKING_SETTINGS,
  DEFAULT_CALL_AGENDAS,
  DEFAULT_PROFILE_CONTENT,
} from '../data/defaults.ts';
import {
  BookedSlot,
  BookingRecord,
  BookingSettings,
  BookingStatus,
  CallAgenda,
  CapabilityPillar,
  CaseStudy,
  Certification,
  EngagementTier,
  InquiryRecord,
  InquiryStatus,
  ProfileContent,
  StartingPoint,
} from '../types/index.ts';

function sanitizeId(raw: string, fallbackPrefix = 'item'): string {
  const cleaned = raw
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  if (cleaned.length >= 1) return cleaned;
  return `${fallbackPrefix}-${Date.now()}`;
}

function clampString(val: string | undefined, maxLen: number): string {
  return (val || '').trim().slice(0, maxLen);
}

function cleanStringArray(arr: string[] | undefined, maxItems: number, maxLen = 240): string[] {
  return (arr || [])
    .map((item) => item.trim().slice(0, maxLen))
    .filter((item) => item.length > 0)
    .slice(0, maxItems);
}

export function buildSlotId(date: string, time: string): string {
  return sanitizeId(`${date}__${time.replace(':', '-')}`, 'slot');
}

export interface AdminSecurityStatus {
  totpConfigured: boolean;
  totpSource: 'env' | 'enrolled' | 'unconfigured';
  twoFactorVerified: boolean;
  idleTimeoutMinutes: number;
  remainingSeconds: number;
  lockoutRemainingSeconds: number;
  notificationsConfigured: boolean;
}

export interface TotpSetupPayload {
  qrDataUrl: string;
  manualKey: string;
  issuer: string;
  account: string;
}

interface SiteDataContextValue {
  // Auth & 2FA (in-memory only — never persisted to Web Storage)
  user: User | null;
  authLoading: boolean;
  isAdmin: boolean;
  isTwoFactorVerified: boolean;
  adminSecurityStatus: AdminSecurityStatus | null;
  adminSecurityLoading: boolean;
  adminSecurityError: string | null;
  sessionTimeoutNotice: string | null;
  clearSessionTimeoutNotice: () => void;
  signInAdmin: () => Promise<void>;
  signOutAdmin: (reasonNotice?: string) => Promise<void>;
  lockTwoFactorSession: (reasonNotice?: string) => Promise<void>;
  refreshAdminSecurityStatus: (passive?: boolean) => Promise<AdminSecurityStatus | null>;
  startTotpSetup: () => Promise<TotpSetupPayload>;
  confirmTotpSetup: (code: string) => Promise<void>;
  verifyTotpLogin: (code: string) => Promise<void>;
  sendAdminHeartbeat: () => Promise<{ remainingSeconds: number; idleTimeoutMinutes: number } | null>;
  updateAdminTimeoutMinutes: (minutes: number) => Promise<number>;
  resetTotpEnrollment: (currentCode: string) => Promise<void>;

  // Live portfolio & booking data (automatically falls back to defaults until seeded)
  callAgendas: CallAgenda[];
  bookingSettings: BookingSettings;
  profileContent: ProfileContent;
  caseStudies: CaseStudy[];
  certifications: Certification[];
  pillars: CapabilityPillar[];
  startingPoints: StartingPoint[];
  engagementTiers: EngagementTier[];
  bookedSlots: BookedSlot[];

  // Admin-only collections
  bookings: BookingRecord[];
  inquiries: InquiryRecord[];

  // Sync status flags (whether Firestore docs exist)
  cloudStatus: {
    agendasSeeded: boolean;
    bookingConfigSeeded: boolean;
    profileSeeded: boolean;
    caseStudiesSeeded: boolean;
    certificationsSeeded: boolean;
    pillarsSeeded: boolean;
    startingPointsSeeded: boolean;
    tiersSeeded: boolean;
  };

  // Public mutations
  submitBooking: (payload: {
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
  }) => Promise<string>;
  submitInquiry: (payload: {
    name: string;
    email: string;
    deployment: string;
    scope: string;
    message: string;
  }) => Promise<string>;

  // Admin CRUD actions
  seedAllDefaultsToCloud: (overwriteExisting?: boolean) => Promise<void>;
  saveCallAgenda: (agenda: CallAgenda, isNew?: boolean) => Promise<void>;
  deleteCallAgenda: (id: string) => Promise<void>;
  saveBookingSettings: (settings: BookingSettings) => Promise<void>;
  saveProfileContent: (profile: ProfileContent) => Promise<void>;
  updateBooking: (
    booking: BookingRecord,
    updates: {
      status: BookingStatus;
      adminNotes: string;
      date: string;
      time: string;
      timezone: string;
      agendaId: string;
      agendaTitle: string;
    }
  ) => Promise<void>;
  deleteBooking: (booking: BookingRecord) => Promise<void>;
  updateInquiry: (id: string, status: InquiryStatus, adminNotes: string) => Promise<void>;
  deleteInquiry: (id: string) => Promise<void>;
  saveCaseStudy: (study: CaseStudy, sortOrder: number) => Promise<void>;
  deleteCaseStudy: (id: string) => Promise<void>;
  saveCertification: (cert: Certification, sortOrder: number) => Promise<void>;
  deleteCertification: (id: string) => Promise<void>;
  savePillar: (pillar: CapabilityPillar & { id: string }, sortOrder: number) => Promise<void>;
  deletePillar: (id: string) => Promise<void>;
  saveStartingPoint: (point: StartingPoint, sortOrder: number) => Promise<void>;
  deleteStartingPoint: (id: string) => Promise<void>;
  saveEngagementTier: (tier: EngagementTier & { id: string }, sortOrder: number) => Promise<void>;
  deleteEngagementTier: (id: string) => Promise<void>;
}

const SiteDataContext = createContext<SiteDataContextValue | null>(null);

export const SiteDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);

  const [cloudAgendas, setCloudAgendas] = useState<CallAgenda[] | null>(null);
  const [cloudBookingSettings, setCloudBookingSettings] = useState<BookingSettings | null>(null);
  const [cloudProfile, setCloudProfile] = useState<ProfileContent | null>(null);
  const [cloudCaseStudies, setCloudCaseStudies] = useState<CaseStudy[] | null>(null);
  const [cloudCertifications, setCloudCertifications] = useState<Certification[] | null>(null);
  const [cloudPillars, setCloudPillars] = useState<CapabilityPillar[] | null>(null);
  const [cloudStartingPoints, setCloudStartingPoints] = useState<StartingPoint[] | null>(null);
  const [cloudEngagementTiers, setCloudEngagementTiers] = useState<EngagementTier[] | null>(null);
  const [bookedSlots, setBookedSlots] = useState<BookedSlot[]>([]);

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const signInPromiseRef = useRef<Promise<void> | null>(null);

  // In-memory 2FA Bearer token & security status (never written to localStorage/sessionStorage)
  const [twoFactorToken, setTwoFactorToken] = useState<string | null>(null);
  const [adminSecurityStatus, setAdminSecurityStatus] = useState<AdminSecurityStatus | null>(null);
  const [adminSecurityLoading, setAdminSecurityLoading] = useState<boolean>(false);
  const [adminSecurityError, setAdminSecurityError] = useState<string | null>(null);
  const [sessionTimeoutNotice, setSessionTimeoutNotice] = useState<string | null>(null);

  const isAdmin = Boolean(
    user && user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() && user.emailVerified
  );

  const isTwoFactorVerified = Boolean(isAdmin && twoFactorToken);

  const clearSessionTimeoutNotice = () => setSessionTimeoutNotice(null);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setTwoFactorToken(null);
        setAdminSecurityStatus(null);
        setBookings([]);
        setInquiries([]);
      }
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  // Public Firestore listeners
  useEffect(() => {
    const unsubs: (() => void)[] = [];

    unsubs.push(
      onSnapshot(
        query(collection(db, 'callAgendas'), orderBy('sortOrder', 'asc')),
        (snap) => {
          if (snap.empty) {
            setCloudAgendas([]);
          } else {
            setCloudAgendas(
              snap.docs.map((d) => {
                const data = d.data();
                return {
                  id: d.id,
                  title: String(data.title || ''),
                  description: String(data.description || ''),
                  durationMinutes: Number(data.durationMinutes || 30),
                  isActive: Boolean(data.isActive),
                  sortOrder: Number(data.sortOrder || 0),
                  createdAt: data.createdAt,
                  updatedAt: data.updatedAt,
                };
              })
            );
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'callAgendas')
      )
    );

    unsubs.push(
      onSnapshot(
        doc(db, 'siteConfig', 'booking'),
        (snap) => {
          if (!snap.exists()) {
            setCloudBookingSettings(null);
          } else {
            const data = snap.data();
            setCloudBookingSettings({
              availableSlots: Array.isArray(data.availableSlots) ? data.availableSlots : DEFAULT_BOOKING_SETTINGS.availableSlots,
              blockedDates: Array.isArray(data.blockedDates) ? data.blockedDates : [],
              defaultTimezone: String(data.defaultTimezone || DEFAULT_BOOKING_SETTINGS.defaultTimezone),
              allowWeekends: Boolean(data.allowWeekends),
              slotBannerText: String(data.slotBannerText || DEFAULT_BOOKING_SETTINGS.slotBannerText),
              updatedAt: data.updatedAt,
            });
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, 'siteConfig/booking')
      )
    );

    unsubs.push(
      onSnapshot(
        doc(db, 'siteConfig', 'profile'),
        (snap) => {
          if (!snap.exists()) {
            setCloudProfile(null);
          } else {
            const data = snap.data();
            setCloudProfile({
              heroYears: String(data.heroYears || DEFAULT_PROFILE_CONTENT.heroYears),
              heroCertCount: String(data.heroCertCount || DEFAULT_PROFILE_CONTENT.heroCertCount),
              aboutHeadlineEn: String(data.aboutHeadlineEn || DEFAULT_PROFILE_CONTENT.aboutHeadlineEn),
              aboutHeadlineUk: String(data.aboutHeadlineUk || DEFAULT_PROFILE_CONTENT.aboutHeadlineUk),
              aboutLeadEn: String(data.aboutLeadEn || DEFAULT_PROFILE_CONTENT.aboutLeadEn),
              aboutLeadUk: String(data.aboutLeadUk || DEFAULT_PROFILE_CONTENT.aboutLeadUk),
              principles: Array.isArray(data.principles) && data.principles.length > 0
                ? data.principles
                : DEFAULT_PROFILE_CONTENT.principles,
              updatedAt: data.updatedAt,
            });
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, 'siteConfig/profile')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'caseStudies'), orderBy('sortOrder', 'asc')),
        (snap) => {
          if (snap.empty) {
            setCloudCaseStudies([]);
          } else {
            setCloudCaseStudies(
              snap.docs.map((d) => {
                const data = d.data();
                return {
                  id: d.id,
                  number: String(data.number || ''),
                  category: (data.category || 'migration') as CaseStudy['category'],
                  sector: { en: String(data.sectorEn || ''), uk: String(data.sectorUk || '') },
                  title: { en: String(data.titleEn || ''), uk: String(data.titleUk || '') },
                  context: { en: String(data.contextEn || ''), uk: String(data.contextUk || '') },
                  intervention: { en: String(data.interventionEn || ''), uk: String(data.interventionUk || '') },
                  outcome: { en: String(data.outcomeEn || ''), uk: String(data.outcomeUk || '') },
                  metric: data.metricValue
                    ? {
                        value: String(data.metricValue),
                        label: { en: String(data.metricLabelEn || ''), uk: String(data.metricLabelUk || '') },
                      }
                    : undefined,
                  technicalHighlights: {
                    en: Array.isArray(data.highlightsEn) ? data.highlightsEn : [],
                    uk: Array.isArray(data.highlightsUk) ? data.highlightsUk : [],
                  },
                  tools: Array.isArray(data.tools) ? data.tools : [],
                  sortOrder: Number(data.sortOrder || 0),
                };
              })
            );
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'caseStudies')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'certifications'), orderBy('sortOrder', 'asc')),
        (snap) => {
          if (snap.empty) {
            setCloudCertifications([]);
          } else {
            setCloudCertifications(
              snap.docs.map((d) => {
                const data = d.data();
                return {
                  id: d.id,
                  number: String(data.number || ''),
                  title: String(data.title || ''),
                  code: data.code ? String(data.code) : undefined,
                  verifyUrl: data.verifyUrl ? String(data.verifyUrl) : undefined,
                  issuedBy: String(data.issuedBy || 'Atlassian'),
                  skills: Array.isArray(data.skills) ? data.skills : [],
                  sortOrder: Number(data.sortOrder || 0),
                };
              })
            );
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'certifications')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'pillars'), orderBy('sortOrder', 'asc')),
        (snap) => {
          if (snap.empty) {
            setCloudPillars([]);
          } else {
            setCloudPillars(
              snap.docs.map((d) => {
                const data = d.data();
                return {
                  id: d.id,
                  number: String(data.number || ''),
                  title: { en: String(data.titleEn || ''), uk: String(data.titleUk || '') },
                  description: { en: String(data.descriptionEn || ''), uk: String(data.descriptionUk || '') },
                  items: {
                    en: Array.isArray(data.itemsEn) ? data.itemsEn : [],
                    uk: Array.isArray(data.itemsUk) ? data.itemsUk : [],
                  },
                  sortOrder: Number(data.sortOrder || 0),
                };
              })
            );
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'pillars')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'startingPoints'), orderBy('sortOrder', 'asc')),
        (snap) => {
          if (snap.empty) {
            setCloudStartingPoints([]);
          } else {
            setCloudStartingPoints(
              snap.docs.map((d) => {
                const data = d.data();
                return {
                  id: d.id,
                  title: { en: String(data.titleEn || ''), uk: String(data.titleUk || '') },
                  description: { en: String(data.descriptionEn || ''), uk: String(data.descriptionUk || '') },
                  remedy: { en: String(data.remedyEn || ''), uk: String(data.remedyUk || '') },
                  sortOrder: Number(data.sortOrder || 0),
                };
              })
            );
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'startingPoints')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'engagementTiers'), orderBy('sortOrder', 'asc')),
        (snap) => {
          if (snap.empty) {
            setCloudEngagementTiers([]);
          } else {
            setCloudEngagementTiers(
              snap.docs.map((d) => {
                const data = d.data();
                return {
                  id: d.id,
                  number: String(data.number || ''),
                  title: { en: String(data.titleEn || ''), uk: String(data.titleUk || '') },
                  description: { en: String(data.descriptionEn || ''), uk: String(data.descriptionUk || '') },
                  idealFor: { en: String(data.idealForEn || ''), uk: String(data.idealForUk || '') },
                  deliverables: {
                    en: Array.isArray(data.deliverablesEn) ? data.deliverablesEn : [],
                    uk: Array.isArray(data.deliverablesUk) ? data.deliverablesUk : [],
                  },
                  sortOrder: Number(data.sortOrder || 0),
                };
              })
            );
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'engagementTiers')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'bookedSlots'),
        (snap) => {
          setBookedSlots(
            snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                date: String(data.date || ''),
                time: String(data.time || ''),
                createdAt: data.createdAt,
              };
            })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'bookedSlots')
      )
    );

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, []);

  // Admin-only listeners for PII collections — strictly gated on BOTH verified admin identity AND 2FA unlock
  useEffect(() => {
    if (!isAdmin || !twoFactorToken) {
      setBookings([]);
      setInquiries([]);
      return;
    }

    const unsubBookings = onSnapshot(
      query(collection(db, 'bookings'), orderBy('createdAt', 'desc')),
      (snap) => {
        setBookings(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              referenceCode: String(data.referenceCode || ''),
              clientName: String(data.clientName || ''),
              clientEmail: String(data.clientEmail || ''),
              company: String(data.company || ''),
              environment: String(data.environment || ''),
              agendaId: String(data.agendaId || ''),
              agendaTitle: String(data.agendaTitle || ''),
              date: String(data.date || ''),
              time: String(data.time || ''),
              timezone: String(data.timezone || ''),
              notes: String(data.notes || ''),
              status: (data.status || 'pending') as BookingStatus,
              adminNotes: String(data.adminNotes || ''),
              createdAt: data.createdAt,
              updatedAt: data.updatedAt,
            };
          })
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'bookings')
    );

    const unsubInquiries = onSnapshot(
      query(collection(db, 'inquiries'), orderBy('createdAt', 'desc')),
      (snap) => {
        setInquiries(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              referenceCode: String(data.referenceCode || ''),
              name: String(data.name || ''),
              email: String(data.email || ''),
              deployment: String(data.deployment || ''),
              scope: String(data.scope || ''),
              message: String(data.message || ''),
              status: (data.status || 'new') as InquiryStatus,
              adminNotes: String(data.adminNotes || ''),
              createdAt: data.createdAt,
              updatedAt: data.updatedAt,
            };
          })
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'inquiries')
    );

    return () => {
      unsubBookings();
      unsubInquiries();
    };
  }, [isAdmin, twoFactorToken]);

  // Resolved public data (Firestore if populated, otherwise static fallback)
  const callAgendas = useMemo(
    () => (cloudAgendas && cloudAgendas.length > 0 ? cloudAgendas : DEFAULT_CALL_AGENDAS),
    [cloudAgendas]
  );

  const bookingSettings = useMemo(
    () => cloudBookingSettings || DEFAULT_BOOKING_SETTINGS,
    [cloudBookingSettings]
  );

  const profileContent = useMemo(
    () => cloudProfile || DEFAULT_PROFILE_CONTENT,
    [cloudProfile]
  );

  const caseStudies = useMemo(
    () =>
      cloudCaseStudies && cloudCaseStudies.length > 0
        ? cloudCaseStudies
        : CASE_STUDIES.map((c, idx) => ({ ...c, sortOrder: idx + 1 })),
    [cloudCaseStudies]
  );

  const certifications = useMemo(
    () =>
      cloudCertifications && cloudCertifications.length > 0
        ? cloudCertifications
        : CERTIFICATIONS.map((c, idx) => ({ ...c, sortOrder: idx + 1 })),
    [cloudCertifications]
  );

  const pillars = useMemo(
    () =>
      cloudPillars && cloudPillars.length > 0
        ? cloudPillars
        : CAPABILITY_PILLARS.map((p, idx) => ({ ...p, id: `pillar-${p.number}`, sortOrder: idx + 1 })),
    [cloudPillars]
  );

  const startingPoints = useMemo(
    () =>
      cloudStartingPoints && cloudStartingPoints.length > 0
        ? cloudStartingPoints
        : TYPICAL_STARTING_POINTS.map((s, idx) => ({ ...s, sortOrder: idx + 1 })),
    [cloudStartingPoints]
  );

  const engagementTiers = useMemo(
    () =>
      cloudEngagementTiers && cloudEngagementTiers.length > 0
        ? cloudEngagementTiers
        : ENGAGEMENT_TIERS.map((t, idx) => ({ ...t, id: `tier-${t.number}`, sortOrder: idx + 1 })),
    [cloudEngagementTiers]
  );

  const cloudStatus = useMemo(
    () => ({
      agendasSeeded: Boolean(cloudAgendas && cloudAgendas.length > 0),
      bookingConfigSeeded: Boolean(cloudBookingSettings),
      profileSeeded: Boolean(cloudProfile),
      caseStudiesSeeded: Boolean(cloudCaseStudies && cloudCaseStudies.length > 0),
      certificationsSeeded: Boolean(cloudCertifications && cloudCertifications.length > 0),
      pillarsSeeded: Boolean(cloudPillars && cloudPillars.length > 0),
      startingPointsSeeded: Boolean(cloudStartingPoints && cloudStartingPoints.length > 0),
      tiersSeeded: Boolean(cloudEngagementTiers && cloudEngagementTiers.length > 0),
    }),
    [
      cloudAgendas,
      cloudBookingSettings,
      cloudProfile,
      cloudCaseStudies,
      cloudCertifications,
      cloudPillars,
      cloudStartingPoints,
      cloudEngagementTiers,
    ]
  );

  const signInAdmin = async () => {
    if (signInPromiseRef.current) {
      return signInPromiseRef.current;
    }

    const pending = (async () => {
      setSessionTimeoutNotice(null);
      await signInWithPopup(auth, googleProvider);
    })();

    signInPromiseRef.current = pending;
    try {
      await pending;
    } finally {
      signInPromiseRef.current = null;
    }
  };

  const revokeServerSession = async (tokenOverride?: string | null) => {
    const activeTwoFactor = tokenOverride ?? twoFactorToken;
    if (!user) return;
    try {
      const idToken = await user.getIdToken();
      await fetch('/api/admin/auth/logout', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${idToken}`,
          ...(activeTwoFactor ? { 'X-Admin-2FA-Token': activeTwoFactor } : {}),
        },
      });
    } catch {
      // Best-effort server revocation
    }
  };

  const lockTwoFactorSession = async (reasonNotice?: string) => {
    const prevToken = twoFactorToken;
    setTwoFactorToken(null);
    setBookings([]);
    setInquiries([]);
    if (reasonNotice) {
      setSessionTimeoutNotice(reasonNotice);
    }
    await revokeServerSession(prevToken);
  };

  const signOutAdmin = async (reasonNotice?: string) => {
    const prevToken = twoFactorToken;
    setTwoFactorToken(null);
    setAdminSecurityStatus(null);
    setBookings([]);
    setInquiries([]);
    if (reasonNotice) {
      setSessionTimeoutNotice(reasonNotice);
    }
    await revokeServerSession(prevToken);
    await firebaseSignOut(auth);
  };

  const refreshAdminSecurityStatus = async (
    passive = true
  ): Promise<AdminSecurityStatus | null> => {
    if (!user || !isAdmin) {
      setAdminSecurityStatus(null);
      setAdminSecurityError(null);
      return null;
    }
    setAdminSecurityLoading(true);
    setAdminSecurityError(null);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch(`/api/admin/auth/status?passive=${passive ? '1' : '0'}`, {
        headers: {
          Authorization: `Bearer ${idToken}`,
          ...(twoFactorToken ? { 'X-Admin-2FA-Token': twoFactorToken } : {}),
        },
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setAdminSecurityError(
          `Admin authentication API is not reachable on this host (HTTP ${res.status}). Ensure this deployment runs the Node backend ("npm start").`
        );
        return null;
      }
      const data = (await res.json().catch(() => null)) as
        | (AdminSecurityStatus & { ok?: boolean; sessionTimedOut?: boolean; error?: string })
        | null;
      if (!res.ok || !data?.ok) {
        setAdminSecurityError(
          data?.error || `Failed to verify 2FA security status (HTTP ${res.status}).`
        );
        return null;
      }
      if (twoFactorToken && !data.twoFactorVerified) {
        setTwoFactorToken(null);
        setBookings([]);
        setInquiries([]);
        if (data.sessionTimedOut) {
          setSessionTimeoutNotice(
            `Session locked after ${data.idleTimeoutMinutes} minutes of inactivity.`
          );
        }
      }
      setAdminSecurityStatus(data);
      return data;
    } catch {
      setAdminSecurityError('Unable to reach authentication server. Please check your connection and retry.');
      return null;
    } finally {
      setAdminSecurityLoading(false);
    }
  };

  const startTotpSetup = async (): Promise<TotpSetupPayload> => {
    if (!user || !isAdmin) {
      throw new Error('Verified owner Google sign-in required first.');
    }
    const idToken = await user.getIdToken();
    const res = await fetch('/api/admin/auth/totp/setup', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });
    const data = (await res.json().catch(() => ({}))) as Partial<TotpSetupPayload> & {
      ok?: boolean;
      error?: string;
    };
    if (!res.ok || !data.ok || !data.qrDataUrl || !data.manualKey) {
      throw new Error(data.error || 'Failed to generate Google Authenticator setup QR.');
    }
    return {
      qrDataUrl: data.qrDataUrl,
      manualKey: data.manualKey,
      issuer: data.issuer || 'Isaac Adebayo Admin',
      account: data.account || user.email || ADMIN_EMAIL,
    };
  };

  const confirmTotpSetup = async (code: string): Promise<void> => {
    if (!user || !isAdmin) {
      throw new Error('Verified owner Google sign-in required first.');
    }
    const idToken = await user.getIdToken();
    const res = await fetch('/api/admin/auth/totp/confirm-setup', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ code }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      twoFactorToken?: string;
      idleTimeoutMinutes?: number;
      remainingSeconds?: number;
      error?: string;
    };
    if (!res.ok || !data.ok || !data.twoFactorToken) {
      throw new Error(data.error || 'Could not confirm Google Authenticator code.');
    }
    setSessionTimeoutNotice(null);
    setTwoFactorToken(data.twoFactorToken);
    await refreshAdminSecurityStatus(true);
  };

  const verifyTotpLogin = async (code: string): Promise<void> => {
    if (!user || !isAdmin) {
      throw new Error('Verified owner Google sign-in required first.');
    }
    const idToken = await user.getIdToken();
    const res = await fetch('/api/admin/auth/totp/verify', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ code }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      twoFactorToken?: string;
      idleTimeoutMinutes?: number;
      remainingSeconds?: number;
      error?: string;
    };
    if (!res.ok || !data.ok || !data.twoFactorToken) {
      throw new Error(data.error || 'Invalid Google Authenticator verification code.');
    }
    setSessionTimeoutNotice(null);
    setTwoFactorToken(data.twoFactorToken);
    setAdminSecurityStatus((prev) =>
      prev
        ? {
            ...prev,
            twoFactorVerified: true,
            idleTimeoutMinutes: data.idleTimeoutMinutes ?? prev.idleTimeoutMinutes,
            remainingSeconds: data.remainingSeconds ?? prev.remainingSeconds,
          }
        : prev
    );
  };

  const sendAdminHeartbeat = async (): Promise<{
    remainingSeconds: number;
    idleTimeoutMinutes: number;
  } | null> => {
    if (!user || !isAdmin || !twoFactorToken) return null;
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/admin/auth/heartbeat', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${idToken}`,
          'X-Admin-2FA-Token': twoFactorToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        code?: string;
        twoFactorToken?: string;
        remainingSeconds?: number;
        idleTimeoutMinutes?: number;
      };
      if (res.status === 401) {
        const timeoutMins = adminSecurityStatus?.idleTimeoutMinutes ?? 15;
        await signOutAdmin(
          data.code === 'SESSION_TIMEOUT'
            ? `Admin session timed out after ${timeoutMins} minutes of inactivity.`
            : 'Admin 2FA session expired. Please sign in again.'
        );
        return null;
      }
      if (res.ok && data.ok) {
        if (data.twoFactorToken) {
          setTwoFactorToken(data.twoFactorToken);
        }
        setAdminSecurityStatus((prev) =>
          prev
            ? {
                ...prev,
                idleTimeoutMinutes: data.idleTimeoutMinutes ?? prev.idleTimeoutMinutes,
                remainingSeconds: data.remainingSeconds ?? prev.remainingSeconds,
              }
            : prev
        );
        return {
          remainingSeconds: data.remainingSeconds ?? 900,
          idleTimeoutMinutes: data.idleTimeoutMinutes ?? 15,
        };
      }
      return null;
    } catch {
      return null;
    }
  };

  const updateAdminTimeoutMinutes = async (minutes: number): Promise<number> => {
    if (!user || !isAdmin || !twoFactorToken) {
      throw new Error('Active 2FA admin session required.');
    }
    const idToken = await user.getIdToken();
    const res = await fetch('/api/admin/settings/security', {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'X-Admin-2FA-Token': twoFactorToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ idleTimeoutMinutes: minutes }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      idleTimeoutMinutes?: number;
      remainingSeconds?: number;
      error?: string;
    };
    if (!res.ok || !data.ok || typeof data.idleTimeoutMinutes !== 'number') {
      throw new Error(data.error || 'Failed to update inactivity timeout.');
    }
    setAdminSecurityStatus((prev) =>
      prev
        ? {
            ...prev,
            idleTimeoutMinutes: data.idleTimeoutMinutes!,
            remainingSeconds: data.remainingSeconds ?? data.idleTimeoutMinutes! * 60,
          }
        : prev
    );
    return data.idleTimeoutMinutes;
  };

  const resetTotpEnrollment = async (currentCode: string): Promise<void> => {
    if (!user || !isAdmin || !twoFactorToken) {
      throw new Error('Active 2FA admin session required.');
    }
    const idToken = await user.getIdToken();
    const res = await fetch('/api/admin/settings/security', {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'X-Admin-2FA-Token': twoFactorToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ action: 'reset-totp', currentCode }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
    };
    if (!res.ok || !data.ok) {
      throw new Error(data.error || 'Failed to reset Google Authenticator.');
    }
    setTwoFactorToken(null);
    setBookings([]);
    setInquiries([]);
    await refreshAdminSecurityStatus(true);
  };

  const submitBooking: SiteDataContextValue['submitBooking'] = async (payload) => {
    const referenceCode = `DISC-${Math.floor(100000 + Math.random() * 900000)}`;
    const bookingId = sanitizeId(`${referenceCode}-${Date.now()}`, 'booking');
    const slotId = buildSlotId(payload.date, payload.time);

    // Reserve non-PII slot lock first to guard against concurrent double-booking
    try {
      await setDoc(doc(db, 'bookedSlots', slotId), {
        date: clampString(payload.date, 20),
        time: clampString(payload.time, 10),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `bookedSlots/${slotId}`);
    }

    const cleanClientName = clampString(payload.clientName, 120) || 'Visitor';
    const cleanClientEmail = clampString(payload.clientEmail, 180);
    const cleanCompany = clampString(payload.company, 140);
    const cleanEnvironment = clampString(payload.environment, 100) || 'Atlassian Cloud';
    const cleanAgendaId = clampString(payload.agendaId, 128);
    const cleanAgendaTitle = clampString(payload.agendaTitle, 160) || 'Discovery Call';
    const cleanDate = clampString(payload.date, 20);
    const cleanTime = clampString(payload.time, 10);
    const cleanTimezone = clampString(payload.timezone, 80) || 'UTC (GMT+0)';
    const cleanNotes = clampString(payload.notes, 2000);

    try {
      await setDoc(doc(db, 'bookings', bookingId), {
        referenceCode,
        clientName: cleanClientName,
        clientEmail: cleanClientEmail,
        company: cleanCompany,
        environment: cleanEnvironment,
        agendaId: cleanAgendaId,
        agendaTitle: cleanAgendaTitle,
        date: cleanDate,
        time: cleanTime,
        timezone: cleanTimezone,
        notes: cleanNotes,
        status: 'pending',
        adminNotes: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `bookings/${bookingId}`);
    }

    try {
      await fetch('/api/notify-booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referenceCode,
          clientName: cleanClientName,
          clientEmail: cleanClientEmail,
          company: cleanCompany,
          environment: cleanEnvironment,
          agendaTitle: cleanAgendaTitle,
          date: cleanDate,
          time: cleanTime,
          timezone: cleanTimezone,
          notes: cleanNotes,
        }),
      });
    } catch (notifyErr) {
      console.warn('Booking email notification skipped or failed:', notifyErr);
    }

    return referenceCode;
  };

  const submitInquiry: SiteDataContextValue['submitInquiry'] = async (payload) => {
    const referenceCode = `IA-${Math.floor(100000 + Math.random() * 900000)}`;
    const inquiryId = sanitizeId(`${referenceCode}-${Date.now()}`, 'inquiry');
    const cleanName = clampString(payload.name, 120) || 'Visitor';
    const cleanEmail = clampString(payload.email, 180);
    const cleanDeployment = clampString(payload.deployment, 80) || 'Cloud';
    const cleanScope = clampString(payload.scope, 160);
    const cleanMessage = clampString(payload.message, 3000);

    try {
      await setDoc(doc(db, 'inquiries', inquiryId), {
        referenceCode,
        name: cleanName,
        email: cleanEmail,
        deployment: cleanDeployment,
        scope: cleanScope,
        message: cleanMessage,
        status: 'new',
        adminNotes: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `inquiries/${inquiryId}`);
    }

    try {
      await fetch('/api/notify-inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referenceCode,
          name: cleanName,
          email: cleanEmail,
          deployment: cleanDeployment,
          scope: cleanScope,
          message: cleanMessage,
        }),
      });
    } catch (notifyErr) {
      console.warn('Inquiry email notification skipped or failed:', notifyErr);
    }

    return referenceCode;
  };

  const saveCallAgenda: SiteDataContextValue['saveCallAgenda'] = async (agenda, isNew) => {
    const docId = sanitizeId(agenda.id, 'agenda');
    const ref = doc(db, 'callAgendas', docId);
    const payload = {
      title: clampString(agenda.title, 140),
      description: clampString(agenda.description, 400),
      durationMinutes: Math.min(120, Math.max(15, Math.round(Number(agenda.durationMinutes) || 30))),
      isActive: Boolean(agenda.isActive),
      sortOrder: Math.min(999, Math.max(0, Math.round(Number(agenda.sortOrder) || 0))),
      updatedAt: serverTimestamp(),
    };

    try {
      const existingSnap = isNew ? null : await getDoc(ref);
      if (!existingSnap || !existingSnap.exists()) {
        await setDoc(ref, {
          ...payload,
          createdAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, payload);
      }
    } catch (err) {
      handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, `callAgendas/${docId}`);
    }
  };

  const deleteCallAgenda = async (id: string) => {
    const docId = sanitizeId(id, 'agenda');
    try {
      await deleteDoc(doc(db, 'callAgendas', docId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `callAgendas/${docId}`);
    }
  };

  const saveBookingSettings = async (settings: BookingSettings) => {
    const slots = cleanStringArray(settings.availableSlots, 24, 10);
    const blocked = cleanStringArray(settings.blockedDates, 100, 20);
    try {
      await setDoc(doc(db, 'siteConfig', 'booking'), {
        availableSlots: slots.length > 0 ? slots : ['09:30', '14:00'],
        blockedDates: blocked,
        defaultTimezone: clampString(settings.defaultTimezone, 80) || 'UTC (GMT+0)',
        allowWeekends: Boolean(settings.allowWeekends),
        slotBannerText: clampString(settings.slotBannerText, 120),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'siteConfig/booking');
    }
  };

  const saveProfileContent = async (profile: ProfileContent) => {
    const headlineEn = clampString(profile.aboutHeadlineEn, 180);
    const leadEn = clampString(profile.aboutLeadEn, 800);
    const principles = (profile.principles || []).slice(0, 6).map((p) => {
      const titleEn = clampString(p.titleEn, 160);
      const descEn = clampString(p.descEn, 400);
      return {
        titleEn,
        titleUk: clampString(p.titleUk, 160) || titleEn,
        descEn,
        descUk: clampString(p.descUk, 400) || descEn,
      };
    });
    try {
      await setDoc(doc(db, 'siteConfig', 'profile'), {
        heroYears: clampString(profile.heroYears, 20) || '6+',
        heroCertCount: clampString(profile.heroCertCount, 20) || '4',
        aboutHeadlineEn: headlineEn,
        aboutHeadlineUk: clampString(profile.aboutHeadlineUk, 180) || headlineEn,
        aboutLeadEn: leadEn,
        aboutLeadUk: clampString(profile.aboutLeadUk, 800) || leadEn,
        principles: principles.length > 0 ? principles : DEFAULT_PROFILE_CONTENT.principles,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'siteConfig/profile');
    }
  };

  const updateBooking: SiteDataContextValue['updateBooking'] = async (booking, updates) => {
    const docId = sanitizeId(booking.id, 'booking');
    try {
      await updateDoc(doc(db, 'bookings', docId), {
        status: updates.status,
        adminNotes: clampString(updates.adminNotes, 2000),
        date: clampString(updates.date, 20),
        time: clampString(updates.time, 10),
        timezone: clampString(updates.timezone, 80),
        agendaId: clampString(updates.agendaId, 128),
        agendaTitle: clampString(updates.agendaTitle, 160),
        updatedAt: serverTimestamp(),
      });

      // Free the slot lock if cancelled or rescheduled
      const oldSlotId = buildSlotId(booking.date, booking.time);
      const newSlotId = buildSlotId(updates.date, updates.time);
      if (updates.status === 'cancelled' || oldSlotId !== newSlotId) {
        try {
          await deleteDoc(doc(db, 'bookedSlots', oldSlotId));
        } catch {
          // Ignore if already absent
        }
      }
      if (updates.status !== 'cancelled' && oldSlotId !== newSlotId) {
        await setDoc(doc(db, 'bookedSlots', newSlotId), {
          date: clampString(updates.date, 20),
          time: clampString(updates.time, 10),
          createdAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `bookings/${docId}`);
    }
  };

  const deleteBooking = async (booking: BookingRecord) => {
    const docId = sanitizeId(booking.id, 'booking');
    try {
      await deleteDoc(doc(db, 'bookings', docId));
      const slotId = buildSlotId(booking.date, booking.time);
      try {
        await deleteDoc(doc(db, 'bookedSlots', slotId));
      } catch {
        // Ignore if absent
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `bookings/${docId}`);
    }
  };

  const updateInquiry = async (id: string, status: InquiryStatus, adminNotes: string) => {
    const docId = sanitizeId(id, 'inquiry');
    try {
      await updateDoc(doc(db, 'inquiries', docId), {
        status,
        adminNotes: clampString(adminNotes, 2000),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `inquiries/${docId}`);
    }
  };

  const deleteInquiry = async (id: string) => {
    const docId = sanitizeId(id, 'inquiry');
    try {
      await deleteDoc(doc(db, 'inquiries', docId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `inquiries/${docId}`);
    }
  };

  const saveCaseStudy = async (study: CaseStudy, sortOrder: number) => {
    const docId = sanitizeId(study.id, 'case');
    const highlightsEn = cleanStringArray(study.technicalHighlights.en, 10, 400);
    const cleanedHighlightsUk = cleanStringArray(study.technicalHighlights.uk, 10, 400);
    try {
      await setDoc(doc(db, 'caseStudies', docId), {
        number: clampString(study.number, 10) || '01',
        category: study.category,
        sectorEn: clampString(study.sector.en, 120),
        sectorUk: clampString(study.sector.uk, 120) || clampString(study.sector.en, 120),
        titleEn: clampString(study.title.en, 220),
        titleUk: clampString(study.title.uk, 220) || clampString(study.title.en, 220),
        contextEn: clampString(study.context.en, 1000),
        contextUk: clampString(study.context.uk, 1000) || clampString(study.context.en, 1000),
        interventionEn: clampString(study.intervention.en, 1000),
        interventionUk: clampString(study.intervention.uk, 1000) || clampString(study.intervention.en, 1000),
        outcomeEn: clampString(study.outcome.en, 1000),
        outcomeUk: clampString(study.outcome.uk, 1000) || clampString(study.outcome.en, 1000),
        metricValue: clampString(study.metric?.value, 40),
        metricLabelEn: clampString(study.metric?.label.en, 200),
        metricLabelUk: clampString(study.metric?.label.uk, 200) || clampString(study.metric?.label.en, 200),
        highlightsEn,
        highlightsUk: cleanedHighlightsUk.length > 0 ? cleanedHighlightsUk : highlightsEn,
        tools: cleanStringArray(study.tools, 12, 80),
        sortOrder: Math.min(999, Math.max(0, Math.round(sortOrder))),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `caseStudies/${docId}`);
    }
  };

  const deleteCaseStudy = async (id: string) => {
    const docId = sanitizeId(id, 'case');
    try {
      await deleteDoc(doc(db, 'caseStudies', docId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `caseStudies/${docId}`);
    }
  };

  const saveCertification = async (cert: Certification, sortOrder: number) => {
    const docId = sanitizeId(cert.id, 'cert');
    const rawVerify = clampString(cert.verifyUrl, 400);
    const safeVerify = /^https?:\/\/[^\s<>"]+$/i.test(rawVerify) ? rawVerify : '';
    try {
      await setDoc(doc(db, 'certifications', docId), {
        number: clampString(cert.number, 10) || '01',
        title: clampString(cert.title, 200),
        code: clampString(cert.code, 40),
        verifyUrl: safeVerify,
        issuedBy: clampString(cert.issuedBy, 120) || 'Atlassian',
        skills: cleanStringArray(cert.skills, 10, 120),
        sortOrder: Math.min(999, Math.max(0, Math.round(sortOrder))),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `certifications/${docId}`);
    }
  };

  const deleteCertification = async (id: string) => {
    const docId = sanitizeId(id, 'cert');
    try {
      await deleteDoc(doc(db, 'certifications', docId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `certifications/${docId}`);
    }
  };

  const savePillar = async (pillar: CapabilityPillar & { id: string }, sortOrder: number) => {
    const docId = sanitizeId(pillar.id, 'pillar');
    const itemsEn = cleanStringArray(pillar.items.en, 10, 240);
    const cleanedItemsUk = cleanStringArray(pillar.items.uk, 10, 240);
    try {
      await setDoc(doc(db, 'pillars', docId), {
        number: clampString(pillar.number, 10) || '01',
        titleEn: clampString(pillar.title.en, 180),
        titleUk: clampString(pillar.title.uk, 180) || clampString(pillar.title.en, 180),
        descriptionEn: clampString(pillar.description.en, 600),
        descriptionUk: clampString(pillar.description.uk, 600) || clampString(pillar.description.en, 600),
        itemsEn,
        itemsUk: cleanedItemsUk.length > 0 ? cleanedItemsUk : itemsEn,
        sortOrder: Math.min(999, Math.max(0, Math.round(sortOrder))),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `pillars/${docId}`);
    }
  };

  const deletePillar = async (id: string) => {
    const docId = sanitizeId(id, 'pillar');
    try {
      await deleteDoc(doc(db, 'pillars', docId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `pillars/${docId}`);
    }
  };

  const saveStartingPoint = async (point: StartingPoint, sortOrder: number) => {
    const docId = sanitizeId(point.id, 'point');
    try {
      await setDoc(doc(db, 'startingPoints', docId), {
        titleEn: clampString(point.title.en, 200),
        titleUk: clampString(point.title.uk, 200) || clampString(point.title.en, 200),
        descriptionEn: clampString(point.description.en, 800),
        descriptionUk: clampString(point.description.uk, 800) || clampString(point.description.en, 800),
        remedyEn: clampString(point.remedy.en, 800),
        remedyUk: clampString(point.remedy.uk, 800) || clampString(point.remedy.en, 800),
        sortOrder: Math.min(999, Math.max(0, Math.round(sortOrder))),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `startingPoints/${docId}`);
    }
  };

  const deleteStartingPoint = async (id: string) => {
    const docId = sanitizeId(id, 'point');
    try {
      await deleteDoc(doc(db, 'startingPoints', docId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `startingPoints/${docId}`);
    }
  };

  const saveEngagementTier = async (tier: EngagementTier & { id: string }, sortOrder: number) => {
    const docId = sanitizeId(tier.id, 'tier');
    const deliverablesEn = cleanStringArray(tier.deliverables.en, 10, 200);
    const cleanedDeliverablesUk = cleanStringArray(tier.deliverables.uk, 10, 200);
    try {
      await setDoc(doc(db, 'engagementTiers', docId), {
        number: clampString(tier.number, 10) || '01',
        titleEn: clampString(tier.title.en, 160),
        titleUk: clampString(tier.title.uk, 160) || clampString(tier.title.en, 160),
        descriptionEn: clampString(tier.description.en, 600),
        descriptionUk: clampString(tier.description.uk, 600) || clampString(tier.description.en, 600),
        idealForEn: clampString(tier.idealFor.en, 600),
        idealForUk: clampString(tier.idealFor.uk, 600) || clampString(tier.idealFor.en, 600),
        deliverablesEn,
        deliverablesUk: cleanedDeliverablesUk.length > 0 ? cleanedDeliverablesUk : deliverablesEn,
        sortOrder: Math.min(999, Math.max(0, Math.round(sortOrder))),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `engagementTiers/${docId}`);
    }
  };

  const deleteEngagementTier = async (id: string) => {
    const docId = sanitizeId(id, 'tier');
    try {
      await deleteDoc(doc(db, 'engagementTiers', docId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `engagementTiers/${docId}`);
    }
  };

  const seedAllDefaultsToCloud = async (overwriteExisting = false) => {
    if (!isAdmin) return;
    try {
      const batch = writeBatch(db);
      const now = serverTimestamp();

      if (overwriteExisting || !cloudStatus.agendasSeeded) {
        DEFAULT_CALL_AGENDAS.forEach((agenda) => {
          batch.set(doc(db, 'callAgendas', agenda.id), {
            title: agenda.title,
            description: agenda.description,
            durationMinutes: agenda.durationMinutes,
            isActive: agenda.isActive,
            sortOrder: agenda.sortOrder,
            createdAt: now,
            updatedAt: now,
          });
        });
      }

      if (overwriteExisting || !cloudStatus.bookingConfigSeeded) {
        batch.set(doc(db, 'siteConfig', 'booking'), {
          ...DEFAULT_BOOKING_SETTINGS,
          updatedAt: now,
        });
      }

      if (overwriteExisting || !cloudStatus.profileSeeded) {
        batch.set(doc(db, 'siteConfig', 'profile'), {
          ...DEFAULT_PROFILE_CONTENT,
          updatedAt: now,
        });
      }

      if (overwriteExisting || !cloudStatus.caseStudiesSeeded) {
        CASE_STUDIES.forEach((cs, idx) => {
          batch.set(doc(db, 'caseStudies', sanitizeId(cs.id, 'case')), {
            number: cs.number,
            category: cs.category,
            sectorEn: cs.sector.en,
            sectorUk: cs.sector.uk,
            titleEn: cs.title.en,
            titleUk: cs.title.uk,
            contextEn: cs.context.en,
            contextUk: cs.context.uk,
            interventionEn: cs.intervention.en,
            interventionUk: cs.intervention.uk,
            outcomeEn: cs.outcome.en,
            outcomeUk: cs.outcome.uk,
            metricValue: cs.metric?.value || '',
            metricLabelEn: cs.metric?.label.en || '',
            metricLabelUk: cs.metric?.label.uk || '',
            highlightsEn: cs.technicalHighlights.en,
            highlightsUk: cs.technicalHighlights.uk,
            tools: cs.tools,
            sortOrder: idx + 1,
            updatedAt: now,
          });
        });
      }

      if (overwriteExisting || !cloudStatus.certificationsSeeded) {
        CERTIFICATIONS.forEach((cert, idx) => {
          batch.set(doc(db, 'certifications', sanitizeId(cert.id, 'cert')), {
            number: cert.number,
            title: cert.title,
            code: cert.code || '',
            verifyUrl: cert.verifyUrl || '',
            issuedBy: cert.issuedBy,
            skills: cert.skills,
            sortOrder: idx + 1,
            updatedAt: now,
          });
        });
      }

      if (overwriteExisting || !cloudStatus.pillarsSeeded) {
        CAPABILITY_PILLARS.forEach((p, idx) => {
          batch.set(doc(db, 'pillars', `pillar-${p.number}`), {
            number: p.number,
            titleEn: p.title.en,
            titleUk: p.title.uk,
            descriptionEn: p.description.en,
            descriptionUk: p.description.uk,
            itemsEn: p.items.en,
            itemsUk: p.items.uk,
            sortOrder: idx + 1,
            updatedAt: now,
          });
        });
      }

      if (overwriteExisting || !cloudStatus.startingPointsSeeded) {
        TYPICAL_STARTING_POINTS.forEach((sp, idx) => {
          batch.set(doc(db, 'startingPoints', sanitizeId(sp.id, 'point')), {
            titleEn: sp.title.en,
            titleUk: sp.title.uk,
            descriptionEn: sp.description.en,
            descriptionUk: sp.description.uk,
            remedyEn: sp.remedy.en,
            remedyUk: sp.remedy.uk,
            sortOrder: idx + 1,
            updatedAt: now,
          });
        });
      }

      if (overwriteExisting || !cloudStatus.tiersSeeded) {
        ENGAGEMENT_TIERS.forEach((tier, idx) => {
          batch.set(doc(db, 'engagementTiers', `tier-${tier.number}`), {
            number: tier.number,
            titleEn: tier.title.en,
            titleUk: tier.title.uk,
            descriptionEn: tier.description.en,
            descriptionUk: tier.description.uk,
            idealForEn: tier.idealFor.en,
            idealForUk: tier.idealFor.uk,
            deliverablesEn: tier.deliverables.en,
            deliverablesUk: tier.deliverables.uk,
            sortOrder: idx + 1,
            updatedAt: now,
          });
        });
      }

      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'batchSeedDefaults');
    }
  };

  const value: SiteDataContextValue = {
    user,
    authLoading,
    isAdmin,
    isTwoFactorVerified,
    adminSecurityStatus,
    adminSecurityLoading,
    adminSecurityError,
    sessionTimeoutNotice,
    clearSessionTimeoutNotice,
    signInAdmin,
    signOutAdmin,
    lockTwoFactorSession,
    refreshAdminSecurityStatus,
    startTotpSetup,
    confirmTotpSetup,
    verifyTotpLogin,
    sendAdminHeartbeat,
    updateAdminTimeoutMinutes,
    resetTotpEnrollment,
    callAgendas,
    bookingSettings,
    profileContent,
    caseStudies,
    certifications,
    pillars,
    startingPoints,
    engagementTiers,
    bookedSlots,
    bookings,
    inquiries,
    cloudStatus,
    submitBooking,
    submitInquiry,
    seedAllDefaultsToCloud,
    saveCallAgenda,
    deleteCallAgenda,
    saveBookingSettings,
    saveProfileContent,
    updateBooking,
    deleteBooking,
    updateInquiry,
    deleteInquiry,
    saveCaseStudy,
    deleteCaseStudy,
    saveCertification,
    deleteCertification,
    savePillar,
    deletePillar,
    saveStartingPoint,
    deleteStartingPoint,
    saveEngagementTier,
    deleteEngagementTier,
  };

  return <SiteDataContext.Provider value={value}>{children}</SiteDataContext.Provider>;
};

export function useSiteData(): SiteDataContextValue {
  const ctx = useContext(SiteDataContext);
  if (!ctx) {
    throw new Error('useSiteData must be used within SiteDataProvider');
  }
  return ctx;
}
