import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  CloudUpload,
  Copy,
  Inbox,
  KeyRound,
  Layers,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Moon,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  UserCheck,
  Briefcase,
  Award,
  ExternalLink,
  X,
  Eye,
  EyeOff,
} from 'lucide-react';
import { TotpSetupPayload, useSiteData } from '../context/SiteDataContext.tsx';
import { ADMIN_EMAIL, checkAuthEnvironment, prewarmAuthPopup } from '../lib/firebase.ts';
import {
  BookingRecord,
  BookingSettings,
  BookingStatus,
  CallAgenda,
  InquiryRecord,
  InquiryStatus,
} from '../types/index.ts';
import {
  CaseStudiesEditor,
  CredentialsEditor,
  EngagementTiersEditor,
  ExpertiseEditor,
  ProfileContentEditor,
} from './AdminContentEditors.tsx';

type AdminTab =
  | 'overview'
  | 'agendas'
  | 'calendar'
  | 'bookings'
  | 'inquiries'
  | 'work'
  | 'expertise'
  | 'tiers'
  | 'credentials'
  | 'profile'
  | 'security';

interface AdminPageProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onBackToSite: () => void;
}

const inputCls =
  'w-full px-3 py-2 text-sm rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0f1117] text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 transition-colors';

const labelCls = 'block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1.5';

const bookingStatusStyles: Record<BookingStatus, string> = {
  pending: 'text-amber-600 dark:text-amber-400',
  confirmed: 'text-emerald-600 dark:text-emerald-400',
  completed: 'text-blue-600 dark:text-blue-400',
  cancelled: 'text-neutral-400 dark:text-neutral-500',
};

const inquiryStatusStyles: Record<InquiryStatus, string> = {
  new: 'text-blue-600 dark:text-blue-400',
  replied: 'text-emerald-600 dark:text-emerald-400',
  archived: 'text-neutral-400 dark:text-neutral-500',
};

export const AdminPage: React.FC<AdminPageProps> = ({
  isDark,
  onToggleTheme,
  onBackToSite,
}) => {
  const {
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
    caseStudies,
    certifications,
    bookings,
    inquiries,
    cloudStatus,
    seedAllDefaultsToCloud,
    saveCallAgenda,
    deleteCallAgenda,
    saveBookingSettings,
    updateBooking,
    deleteBooking,
    updateInquiry,
    deleteInquiry,
  } = useSiteData();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [toast, setToast] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Google Authenticator (TOTP 2FA) UI state
  const [totpCode, setTotpCode] = useState('');
  const [totpError, setTotpError] = useState<string | null>(null);
  const [verifyingTotp, setVerifyingTotp] = useState(false);
  const [setupPayload, setSetupPayload] = useState<TotpSetupPayload | null>(null);
  const [loadingSetupQr, setLoadingSetupQr] = useState(false);
  const [copiedManualKey, setCopiedManualKey] = useState(false);

  // Security & Timeout tab state
  const [timeoutDraft, setTimeoutDraft] = useState<number>(15);
  const [savingTimeout, setSavingTimeout] = useState(false);
  const [resetTotpCode, setResetTotpCode] = useState('');
  const [resettingTotp, setResettingTotp] = useState(false);
  const [securityError, setSecurityError] = useState<string | null>(null);

  // Inactivity countdown state
  const idleTimeoutMinutes = adminSecurityStatus?.idleTimeoutMinutes ?? 15;
  const [idleRemainingSeconds, setIdleRemainingSeconds] = useState<number>(idleTimeoutMinutes * 60);
  const lastActivityRef = useRef<number>(Date.now());
  const lastHeartbeatSentAtRef = useRef<number>(Date.now());
  const timedOutHandledRef = useRef<boolean>(false);

  // Call Agenda editor state
  const [editingAgenda, setEditingAgenda] = useState<CallAgenda | null>(null);
  const [agendaIsNew, setAgendaIsNew] = useState(false);
  const [savingAgenda, setSavingAgenda] = useState(false);
  const [confirmDeleteAgendaId, setConfirmDeleteAgendaId] = useState<string | null>(null);

  // Calendar settings state
  const [calendarDraft, setCalendarDraft] = useState<BookingSettings>(bookingSettings);
  const [newSlotInput, setNewSlotInput] = useState('');
  const [newBlockedDateInput, setNewBlockedDateInput] = useState('');
  const [savingCalendar, setSavingCalendar] = useState(false);

  // Bookings inbox state
  const [bookingFilter, setBookingFilter] = useState<'all' | BookingStatus>('all');
  const [bookingSearch, setBookingSearch] = useState('');
  const [selectedBooking, setSelectedBooking] = useState<BookingRecord | null>(null);
  const [bookingDraftStatus, setBookingDraftStatus] = useState<BookingStatus>('pending');
  const [bookingDraftNotes, setBookingDraftNotes] = useState('');
  const [bookingDraftDate, setBookingDraftDate] = useState('');
  const [bookingDraftTime, setBookingDraftTime] = useState('');
  const [savingBooking, setSavingBooking] = useState(false);
  const [confirmDeleteBookingId, setConfirmDeleteBookingId] = useState<string | null>(null);

  // Inquiries inbox state
  const [inquiryFilter, setInquiryFilter] = useState<'all' | InquiryStatus>('all');
  const [inquirySearch, setInquirySearch] = useState('');
  const [selectedInquiry, setSelectedInquiry] = useState<InquiryRecord | null>(null);
  const [inquiryDraftStatus, setInquiryDraftStatus] = useState<InquiryStatus>('new');
  const [inquiryDraftNotes, setInquiryDraftNotes] = useState('');
  const [savingInquiry, setSavingInquiry] = useState(false);
  const [confirmDeleteInquiryId, setConfirmDeleteInquiryId] = useState<string | null>(null);

  useEffect(() => {
    setCalendarDraft(bookingSettings);
  }, [bookingSettings]);

  useEffect(() => {
    if (adminSecurityStatus?.idleTimeoutMinutes) {
      setTimeoutDraft(adminSecurityStatus.idleTimeoutMinutes);
    }
  }, [adminSecurityStatus?.idleTimeoutMinutes]);

  // Fetch TOTP enrollment status whenever verified owner Google account signs in
  useEffect(() => {
    if (!user || !isAdmin) {
      setSetupPayload(null);
      setTotpCode('');
      setTotpError(null);
      return;
    }

    let cancelled = false;
    void refreshAdminSecurityStatus(true).then(async (status) => {
      if (cancelled || !status) return;
      if (!status.totpConfigured && !status.twoFactorVerified) {
        setLoadingSetupQr(true);
        try {
          const qr = await startTotpSetup();
          if (!cancelled) setSetupPayload(qr);
        } catch (err) {
          if (!cancelled) {
            setTotpError(err instanceof Error ? err.message : 'Could not load Authenticator setup.');
          }
        } finally {
          if (!cancelled) setLoadingSetupQr(false);
        }
      } else {
        setSetupPayload(null);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [user, isAdmin]);

  const markUserActivity = useCallback(() => {
    const now = Date.now();
    if (now - lastActivityRef.current >= 1000) {
      lastActivityRef.current = now;
      setIdleRemainingSeconds(idleTimeoutMinutes * 60);
    }
  }, [idleTimeoutMinutes]);

  // Inactivity timeout monitor (frontend event listener + backend sliding heartbeat)
  useEffect(() => {
    if (!isAdmin || !isTwoFactorVerified) {
      timedOutHandledRef.current = false;
      return;
    }

    const now = Date.now();
    lastActivityRef.current = now;
    lastHeartbeatSentAtRef.current = now;
    timedOutHandledRef.current = false;
    setIdleRemainingSeconds(idleTimeoutMinutes * 60);

    const events: (keyof WindowEventMap)[] = [
      'mousemove',
      'mousedown',
      'keydown',
      'scroll',
      'touchstart',
      'click',
    ];

    events.forEach((evt) => window.addEventListener(evt, markUserActivity, { passive: true }));

    const interval = window.setInterval(() => {
      const current = Date.now();
      const totalMs = idleTimeoutMinutes * 60_000;
      const elapsedMs = current - lastActivityRef.current;
      const remaining = Math.max(0, Math.ceil((totalMs - elapsedMs) / 1000));
      setIdleRemainingSeconds(remaining);

      // Sync activity heartbeat to backend every 30s if user was recently active
      if (
        remaining > 0 &&
        current - lastHeartbeatSentAtRef.current >= 30_000 &&
        lastActivityRef.current > lastHeartbeatSentAtRef.current
      ) {
        lastHeartbeatSentAtRef.current = current;
        void sendAdminHeartbeat();
      }

      if (remaining <= 0 && !timedOutHandledRef.current) {
        timedOutHandledRef.current = true;
        void signOutAdmin(
          `Admin console automatically signed out after ${idleTimeoutMinutes} minutes of inactivity.`
        );
      }
    }, 1000);

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, markUserActivity));
      window.clearInterval(interval);
    };
  }, [isAdmin, isTwoFactorVerified, idleTimeoutMinutes, markUserActivity]);

  useEffect(() => {
    if (!user) {
      void prewarmAuthPopup();
      void checkAuthEnvironment().then((issue) => {
        if (issue) {
          setAuthError((prev) => prev || issue);
        }
      });
    }
  }, [user]);

  const isEmbedded =
    typeof window !== 'undefined' &&
    (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();

  const adminStandaloneUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/admin`
      : '/admin';

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  const formatAuthError = (err: unknown): string => {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code || '')
        : '';
    const msg = err instanceof Error ? err.message : String(err || '');

    if (code === 'auth/popup-blocked') {
      return 'Sign-in popup was blocked by your browser (common inside embedded previews). Allow popups or open the Admin Console in a new tab to sign in.';
    }
    if (code === 'auth/popup-closed-by-user') {
      return 'Sign-in window closed before completing authentication. If the popup showed "The requested action is invalid.", turn off Brave Shields / tracker blockers for this site and elevated-guru-gklwk.firebaseapp.com (or verify this domain is authorized in Firebase Auth), then try again.';
    }
    if (code === 'auth/cancelled-popup-request') {
      return 'Another sign-in popup was already open. Please try again.';
    }
    if (code === 'auth/web-storage-unsupported' || code === 'auth/internal-error') {
      return 'Browser third-party storage or privacy shields blocked popup authentication. Lower Brave Shields / allow third-party cookies for elevated-guru-gklwk.firebaseapp.com or open the Admin Console in Chrome.';
    }
    if (code === 'auth/operation-not-allowed') {
      return 'Google Sign-In is currently disabled for this Firebase project. Enable Google under Firebase Console > Authentication > Sign-in method.';
    }
    if (code === 'auth/unauthorized-domain') {
      return 'This domain is not authorized for Google Sign-In in Firebase Auth settings.';
    }
    if (code === 'auth/network-request-failed') {
      return 'Unable to reach Google authentication servers. Please check your network connection and retry.';
    }
    if (msg.includes('Pending promise was never set')) {
      return 'Sign-in was interrupted before completing. Please try again or open the Admin Console in a new tab.';
    }
    return msg || 'Sign-in failed. Please try again.';
  };

  const handleGoogleSignIn = async () => {
    if (signingIn) return;
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInAdmin();
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setSigningIn(false);
    }
  };

  const syncRows = useMemo(
    () => [
      { label: 'Call Agendas', ok: cloudStatus.agendasSeeded },
      { label: 'Booking Calendar', ok: cloudStatus.bookingConfigSeeded },
      { label: 'Hero & About', ok: cloudStatus.profileSeeded },
      { label: 'Selected Work', ok: cloudStatus.caseStudiesSeeded },
      { label: 'Expertise Pillars', ok: cloudStatus.pillarsSeeded },
      { label: 'Starting Points', ok: cloudStatus.startingPointsSeeded },
      { label: 'Engagement Tiers', ok: cloudStatus.tiersSeeded },
      { label: 'Credentials', ok: cloudStatus.certificationsSeeded },
    ],
    [cloudStatus]
  );

  const syncedCount = syncRows.filter((r) => r.ok).length;
  const allSeeded = syncedCount === syncRows.length;

  const pendingCallsCount = bookings.filter((b) => b.status === 'pending').length;
  const newInquiriesCount = inquiries.filter((i) => i.status === 'new').length;
  const activeAgendasCount = callAgendas.filter((a) => a.isActive).length;

  const navGroups: {
    group: string;
    items: { id: AdminTab; label: string; icon: React.ReactNode; count?: number; alert?: boolean }[];
  }[] = [
    {
      group: 'Workspace',
      items: [
        { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
        { id: 'security', label: 'Security & Timeout', icon: <KeyRound className="w-4 h-4" /> },
      ],
    },
    {
      group: 'Scheduling & Inbox',
      items: [
        { id: 'bookings', label: 'Bookings', icon: <Calendar className="w-4 h-4" />, count: pendingCallsCount || undefined, alert: pendingCallsCount > 0 },
        { id: 'inquiries', label: 'Inquiries', icon: <Inbox className="w-4 h-4" />, count: newInquiriesCount || undefined, alert: newInquiriesCount > 0 },
        { id: 'agendas', label: 'Call Agenda', icon: <ClipboardList className="w-4 h-4" />, count: activeAgendasCount },
        { id: 'calendar', label: 'Calendar & Slots', icon: <CalendarClock className="w-4 h-4" /> },
      ],
    },
    {
      group: 'Portfolio CMS',
      items: [
        { id: 'work', label: 'Selected Work', icon: <Briefcase className="w-4 h-4" />, count: caseStudies.length },
        { id: 'expertise', label: 'Expertise', icon: <Layers className="w-4 h-4" /> },
        { id: 'tiers', label: 'Engagements', icon: <Sparkles className="w-4 h-4" /> },
        { id: 'credentials', label: 'Credentials', icon: <Award className="w-4 h-4" />, count: certifications.length },
        { id: 'profile', label: 'Hero & About', icon: <UserCheck className="w-4 h-4" /> },
      ],
    },
  ];

  const allNavItems = navGroups.flatMap((g) => g.items);
  const currentTabLabel = allNavItems.find((t) => t.id === activeTab)?.label || 'Overview';

  const openBookingEditor = (b: BookingRecord) => {
    setConfirmDeleteBookingId(null);
    setSelectedBooking(b);
    setBookingDraftStatus(b.status);
    setBookingDraftNotes(b.adminNotes);
    setBookingDraftDate(b.date);
    setBookingDraftTime(b.time);
  };

  const openInquiryEditor = (inq: InquiryRecord) => {
    setConfirmDeleteInquiryId(null);
    setSelectedInquiry(inq);
    setInquiryDraftStatus(inq.status);
    setInquiryDraftNotes(inq.adminNotes);
  };

  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    return bookings.filter((b) => {
      if (bookingFilter !== 'all' && b.status !== bookingFilter) return false;
      if (!q) return true;
      return (
        b.referenceCode.toLowerCase().includes(q) ||
        b.clientName.toLowerCase().includes(q) ||
        b.clientEmail.toLowerCase().includes(q) ||
        b.company.toLowerCase().includes(q) ||
        b.agendaTitle.toLowerCase().includes(q)
      );
    });
  }, [bookings, bookingFilter, bookingSearch]);

  const filteredInquiries = useMemo(() => {
    const q = inquirySearch.trim().toLowerCase();
    return inquiries.filter((inq) => {
      if (inquiryFilter !== 'all' && inq.status !== inquiryFilter) return false;
      if (!q) return true;
      return (
        inq.referenceCode.toLowerCase().includes(q) ||
        inq.name.toLowerCase().includes(q) ||
        inq.email.toLowerCase().includes(q) ||
        inq.scope.toLowerCase().includes(q) ||
        inq.message.toLowerCase().includes(q)
      );
    });
  }, [inquiries, inquiryFilter, inquirySearch]);

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f6fa] dark:bg-[#0d0f14] text-neutral-900 dark:text-neutral-100">
      {/* Top Admin Header Bar */}
      <header className="sticky top-0 z-40 h-16 border-b border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-[#111319]/95 backdrop-blur-sm px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1440px] mx-auto h-full flex items-center justify-between gap-6">
          {/* Left: Back & Context Breadcrumb */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-neutral-200 dark:border-neutral-700 rounded-md hover:border-blue-500 text-neutral-700 dark:text-neutral-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Public Site</span>
            </button>

            <span className="hidden sm:inline-block h-4 w-px bg-neutral-200 dark:bg-neutral-800 shrink-0" aria-hidden="true" />

            <div className="hidden sm:flex items-center gap-2 text-sm min-w-0">
              <span className="font-semibold text-neutral-900 dark:text-neutral-100 whitespace-nowrap">
                Admin Console
              </span>
              {user && isAdmin && isTwoFactorVerified && (
                <>
                  <span className="text-neutral-400" aria-hidden="true">/</span>
                  <span className="text-neutral-600 dark:text-neutral-400 truncate">
                    {currentTabLabel}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Right: Signed-in Account, Idle Countdown, & Controls */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            {isAdmin && isTwoFactorVerified && (
              <div
                className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-mono tabular-nums ${
                  idleRemainingSeconds <= 60
                    ? 'border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                    : 'border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#14171f] text-neutral-600 dark:text-neutral-300'
                }`}
                title="Automatic inactivity sign-out timer"
              >
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {String(Math.floor(idleRemainingSeconds / 60)).padStart(2, '0')}:
                  {String(idleRemainingSeconds % 60).padStart(2, '0')}
                </span>
              </div>
            )}
            {user && (
              <span className="hidden lg:inline text-xs font-mono text-neutral-500 truncate max-w-[210px]">
                {user.email}
              </span>
            )}
            <button
              type="button"
              onClick={onToggleTheme}
              className="p-2 rounded-md border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer"
              aria-label="Toggle color theme"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            {isAdmin && isTwoFactorVerified && (
              <button
                type="button"
                onClick={() => void lockTwoFactorSession('Admin session locked manually.')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-neutral-200 dark:border-neutral-700 rounded-md hover:border-amber-500 text-neutral-700 dark:text-neutral-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="Lock 2FA session immediately"
              >
                <Lock className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Lock</span>
              </button>
            )}
            {user && (
              <button
                type="button"
                onClick={() => void signOutAdmin()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-neutral-200 dark:border-neutral-700 rounded-md hover:border-red-500 text-neutral-700 dark:text-neutral-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      {authLoading ? (
        <div className="flex-1 flex items-center justify-center py-24 text-sm font-mono text-neutral-500">
          Verifying session...
        </div>
      ) : !user || !isAdmin ? (
        <div className="flex-1 flex items-center justify-center px-4 py-12">
          <div className="max-w-md w-full p-8 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#14171f] shadow-sm space-y-6">
            <div className="flex items-center gap-3.5">
              <div className="p-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900/50">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg font-semibold">Admin Console</h1>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Protected with Google Sign-In + Google Authenticator 2FA.
                </p>
              </div>
            </div>

            {sessionTimeoutNotice && (
              <div className="p-3.5 rounded-md border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-800 dark:text-amber-300 flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <Clock className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{sessionTimeoutNotice}</span>
                </div>
                <button
                  type="button"
                  onClick={clearSessionTimeoutNotice}
                  className="text-amber-700 dark:text-amber-300 hover:opacity-75 cursor-pointer"
                  aria-label="Dismiss notice"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {user && !isAdmin && (
              <div className="p-3.5 rounded-md border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-800 dark:text-amber-300 space-y-1">
                <div className="font-semibold">Unauthorized Google Account</div>
                <div>
                  Signed in as <span className="font-mono">{user.email}</span>. Please sign in with the authorized owner email (<span className="font-mono">{ADMIN_EMAIL}</span>).
                </div>
              </div>
            )}

            {authError && (
              <div className="p-3.5 rounded-md border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300 space-y-2">
                <p>{authError}</p>
                {isEmbedded && (
                  <a
                    href={adminStandaloneUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-medium underline hover:no-underline"
                  >
                    <span>Open Admin Console in New Tab</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            )}

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={signingIn}
                onClick={handleGoogleSignIn}
                className="w-full py-2.5 px-4 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed rounded-md transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{signingIn ? 'Opening Google Sign-In...' : 'Continue with Google'}</span>
              </button>

              {isEmbedded && (
                <a
                  href={adminStandaloneUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 px-4 text-xs font-medium border border-neutral-200 dark:border-neutral-700 hover:border-blue-500 text-neutral-700 dark:text-neutral-200 rounded-md transition-colors flex items-center justify-center gap-2"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Admin in New Tab</span>
                </a>
              )}
            </div>

            {isEmbedded && (
              <p className="text-xs text-neutral-500 leading-relaxed">
                Tip: Embedded preview frames often restrict third-party Google Sign-In popups. If Sign-In does not complete here, open the Admin Console in its own tab above.
              </p>
            )}
          </div>
        </div>
      ) : !isTwoFactorVerified ? (
        <div className="flex-1 flex items-center justify-center px-4 py-12">
          <div className="max-w-md w-full p-8 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#14171f] shadow-sm space-y-6">
            <div className="flex items-center gap-3.5">
              <div className="p-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900/50">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg font-semibold">
                  {adminSecurityStatus && !adminSecurityStatus.totpConfigured
                    ? 'Set Up Google Authenticator'
                    : 'Two-Factor Verification'}
                </h1>
                <p className="text-xs text-neutral-500 mt-0.5 font-mono truncate">
                  {user.email}
                </p>
              </div>
            </div>

            {sessionTimeoutNotice && (
              <div className="p-3.5 rounded-md border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                <Clock className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{sessionTimeoutNotice}</span>
              </div>
            )}

            {(totpError || adminSecurityError) && (
              <div className="p-3.5 rounded-md border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300">
                {totpError || adminSecurityError}
              </div>
            )}

            {adminSecurityLoading && !adminSecurityStatus ? (
              <div className="py-10 text-center text-xs font-mono text-neutral-500">
                Checking Authenticator enrollment...
              </div>
            ) : !adminSecurityStatus ? (
              <div className="space-y-4">
                <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  Could not verify two-factor enrollment status with the authentication server.
                </p>
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => void refreshAdminSecurityStatus(true)}
                    className="w-full py-2.5 px-4 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors cursor-pointer flex items-center justify-center gap-2"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Retry Verification Check</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void signOutAdmin()}
                    className="w-full py-2 px-4 text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                  >
                    Switch Account / Sign Out
                  </button>
                </div>
              </div>
            ) : !adminSecurityStatus.totpConfigured ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setTotpError(null);
                  setVerifyingTotp(true);
                  try {
                    await confirmTotpSetup(totpCode.trim());
                    setTotpCode('');
                    setSetupPayload(null);
                  } catch (err) {
                    setTotpError(
                      err instanceof Error ? err.message : 'Unable to confirm 6-digit code.'
                    );
                  } finally {
                    setVerifyingTotp(false);
                  }
                }}
                className="space-y-5"
              >
                <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  Scan this QR code in your <strong>Google Authenticator</strong> app, then enter the 6-digit code below to activate two-factor login protection.
                </p>

                {loadingSetupQr || !setupPayload ? (
                  <div className="py-8 text-center text-xs font-mono text-neutral-500 border border-dashed border-neutral-300 dark:border-neutral-700 rounded-lg">
                    {loadingSetupQr ? 'Generating QR setup key...' : 'Setup QR unavailable.'}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex justify-center p-4 bg-white rounded-lg border border-neutral-200">
                      <img
                        src={setupPayload.qrDataUrl}
                        alt="Google Authenticator QR Code"
                        className="w-44 h-44"
                      />
                    </div>
                    <div className="p-3 rounded-md bg-neutral-50 dark:bg-[#0f1117] border border-neutral-200 dark:border-neutral-800 space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-neutral-500">
                        <span>Manual setup key</span>
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard.writeText(setupPayload.manualKey);
                            setCopiedManualKey(true);
                            setTimeout(() => setCopiedManualKey(false), 2000);
                          }}
                          className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                          <span>{copiedManualKey ? 'Copied' : 'Copy key'}</span>
                        </button>
                      </div>
                      <div className="font-mono text-xs break-all select-all text-neutral-800 dark:text-neutral-200">
                        {setupPayload.manualKey}
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <label className={labelCls}>6-Digit Authenticator Code</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    required
                    value={totpCode}
                    onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    className={`${inputCls} font-mono text-center text-lg tracking-[0.35em]`}
                  />
                </div>

                <div className="space-y-2">
                  <button
                    type="submit"
                    disabled={verifyingTotp || totpCode.length !== 6 || !setupPayload}
                    className="w-full py-2.5 px-4 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-md transition-colors cursor-pointer flex items-center justify-center gap-2"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>{verifyingTotp ? 'Activating 2FA...' : 'Activate & Unlock Admin'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void signOutAdmin()}
                    className="w-full py-2 px-4 text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                  >
                    Cancel &amp; Sign Out
                  </button>
                </div>
              </form>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setTotpError(null);
                  setVerifyingTotp(true);
                  try {
                    await verifyTotpLogin(totpCode.trim());
                    setTotpCode('');
                  } catch (err) {
                    setTotpError(
                      err instanceof Error ? err.message : 'Invalid verification code.'
                    );
                  } finally {
                    setVerifyingTotp(false);
                  }
                }}
                className="space-y-5"
              >
                <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  Enter the current 6-digit code from <strong>Google Authenticator</strong> to unlock client bookings, briefs, and CMS controls. Auto-locks after <span className="font-mono font-semibold">{idleTimeoutMinutes} min</span> of inactivity.
                </p>

                <div>
                  <label className={labelCls}>Google Authenticator Code</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    autoFocus
                    required
                    value={totpCode}
                    onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    className={`${inputCls} font-mono text-center text-lg tracking-[0.35em]`}
                  />
                </div>

                <div className="space-y-2">
                  <button
                    type="submit"
                    disabled={verifyingTotp || totpCode.length !== 6}
                    className="w-full py-2.5 px-4 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-md transition-colors cursor-pointer flex items-center justify-center gap-2"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>{verifyingTotp ? 'Verifying Code...' : 'Verify & Unlock Console'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void signOutAdmin()}
                    className="w-full py-2 px-4 text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                  >
                    Switch Account / Sign Out
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : (
        <div className="flex-1 max-w-[1440px] w-full mx-auto flex flex-col lg:flex-row">
          {/* Desktop Left Sidebar */}
          <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 border-r border-neutral-200 dark:border-neutral-800 bg-white/70 dark:bg-[#111319]/70">
            <div className="sticky top-16 flex flex-col justify-between h-[calc(100vh-4rem)] p-4 overflow-y-auto">
              <nav className="space-y-6" aria-label="Admin sections">
                {navGroups.map((group) => (
                  <div key={group.group} className="space-y-1">
                    <div className="px-3 pb-1 text-xs font-medium text-neutral-400 dark:text-neutral-500">
                      {group.group}
                    </div>
                    {group.items.map((item) => {
                      const isActive = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setActiveTab(item.id)}
                          className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-sm rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                            isActive
                              ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 font-medium'
                              : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800/60'
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <span className={isActive ? 'text-blue-600 dark:text-blue-400' : 'text-neutral-400'}>
                              {item.icon}
                            </span>
                            <span className="truncate">{item.label}</span>
                          </span>
                          {item.count !== undefined && (
                            <span
                              className={`font-mono tabular-nums text-xs ${
                                item.alert
                                  ? 'text-blue-600 dark:text-blue-400 font-semibold'
                                  : 'text-neutral-400 dark:text-neutral-500'
                              }`}
                            >
                              {item.count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </nav>

              {/* Sidebar Footer: Cloud Sync Status */}
              <div className="pt-4 mt-6 border-t border-neutral-200 dark:border-neutral-800 px-3 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-neutral-500">Firestore Sync</span>
                  <span className="font-mono tabular-nums text-neutral-700 dark:text-neutral-300">
                    {syncedCount}/{syncRows.length}
                  </span>
                </div>
                {!allSeeded && (
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={async () => {
                      setSeeding(true);
                      try {
                        await seedAllDefaultsToCloud(false);
                        notify('Missing portfolio defaults synced to Firestore.');
                      } finally {
                        setSeeding(false);
                      }
                    }}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer disabled:opacity-50"
                  >
                    <CloudUpload className="w-3.5 h-3.5" />
                    <span>{seeding ? 'Syncing...' : 'Sync Defaults'}</span>
                  </button>
                )}
              </div>
            </div>
          </aside>

          {/* Mobile / Tablet Compact Nav Strip */}
          <div className="lg:hidden border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111319] px-4 py-2.5 overflow-x-auto">
            <div className="flex items-center gap-1.5">
              {allNavItems.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-blue-600 text-white'
                        : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                    {tab.count !== undefined && tab.count > 0 && (
                      <span className="font-mono tabular-nums opacity-80">({tab.count})</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Main Workspace Area */}
          <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6">
            {/* Seed prompt banner if defaults aren't initialized yet */}
            {!allSeeded && (
              <div className="p-4 rounded-lg border border-blue-200 dark:border-blue-900/50 bg-blue-50/70 dark:bg-blue-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                    Cloud CMS Initialization
                  </div>
                  <p className="text-xs text-neutral-700 dark:text-neutral-300">
                    Some portfolio sections are currently displaying local defaults. Initialize them into Firestore so edits sync immediately for all visitors.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={seeding}
                  onClick={async () => {
                    setSeeding(true);
                    try {
                      await seedAllDefaultsToCloud(false);
                      notify('All missing portfolio & agenda defaults synced to Firestore.');
                    } finally {
                      setSeeding(false);
                    }
                  }}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors shrink-0 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  <CloudUpload className="w-3.5 h-3.5" />
                  <span>{seeding ? 'Syncing...' : 'Sync Defaults to Cloud'}</span>
                </button>
              </div>
            )}

            {/* Inactivity Timeout Warning Banner (Final 60 seconds) */}
            {idleRemainingSeconds <= 60 && (
              <div className="p-4 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-2.5 text-amber-900 dark:text-amber-200">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                  <div className="text-xs space-y-0.5">
                    <div className="font-semibold">
                      Session locking in{' '}
                      <span className="font-mono tabular-nums">{idleRemainingSeconds}s</span> due to inactivity
                    </div>
                    <p className="text-amber-800/90 dark:text-amber-300/90">
                      For client data protection, your admin session automatically signs out when idle.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      markUserActivity();
                      void sendAdminHeartbeat();
                      notify('Session extended.');
                    }}
                    className="px-3.5 py-1.5 text-xs font-medium bg-amber-600 hover:bg-amber-700 text-white rounded-md cursor-pointer whitespace-nowrap"
                  >
                    Stay Signed In
                  </button>
                  <button
                    type="button"
                    onClick={() => void signOutAdmin()}
                    className="px-3 py-1.5 text-xs font-medium border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 rounded-md hover:bg-amber-100 dark:hover:bg-amber-900/40 cursor-pointer whitespace-nowrap"
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            )}

            {/* Toast Notification */}
            {toast && (
              <div className="p-3.5 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 text-xs flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 font-medium">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{toast}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setToast(null)}
                  className="text-emerald-600 hover:text-emerald-800 cursor-pointer"
                  aria-label="Dismiss message"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* TAB: OVERVIEW */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
                    Workspace Overview
                  </h1>
                  <p className="text-sm text-neutral-500 mt-0.5">
                    Live bookings, client briefs, call agendas, and Firestore synchronization summary.
                  </p>
                </div>

                {/* 4-Column KPI Strip */}
                <div className="grid grid-cols-2 xl:grid-cols-4 gap-px bg-neutral-200 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-lg overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setActiveTab('bookings')}
                    className="p-5 text-left bg-white dark:bg-[#14171f] hover:bg-neutral-50 dark:hover:bg-neutral-900/60 transition-colors cursor-pointer"
                  >
                    <div className="text-xs font-medium text-neutral-500">Pending Calls</div>
                    <div className="text-2xl font-mono tabular-nums font-semibold mt-1.5 text-neutral-900 dark:text-neutral-100">
                      {pendingCallsCount}
                    </div>
                    <div className="text-xs text-blue-600 dark:text-blue-400 mt-2 inline-flex items-center gap-1">
                      <span>{bookings.length} total bookings</span>
                      <ArrowRight className="w-3 h-3" />
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('inquiries')}
                    className="p-5 text-left bg-white dark:bg-[#14171f] hover:bg-neutral-50 dark:hover:bg-neutral-900/60 transition-colors cursor-pointer"
                  >
                    <div className="text-xs font-medium text-neutral-500">New Inquiries</div>
                    <div className="text-2xl font-mono tabular-nums font-semibold mt-1.5 text-neutral-900 dark:text-neutral-100">
                      {newInquiriesCount}
                    </div>
                    <div className="text-xs text-blue-600 dark:text-blue-400 mt-2 inline-flex items-center gap-1">
                      <span>{inquiries.length} total briefs</span>
                      <ArrowRight className="w-3 h-3" />
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('agendas')}
                    className="p-5 text-left bg-white dark:bg-[#14171f] hover:bg-neutral-50 dark:hover:bg-neutral-900/60 transition-colors cursor-pointer"
                  >
                    <div className="text-xs font-medium text-neutral-500">Active Call Agendas</div>
                    <div className="text-2xl font-mono tabular-nums font-semibold mt-1.5 text-neutral-900 dark:text-neutral-100">
                      {activeAgendasCount}
                    </div>
                    <div className="text-xs text-neutral-500 mt-2 inline-flex items-center gap-1">
                      <span>{callAgendas.length} configured topics</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('work')}
                    className="p-5 text-left bg-white dark:bg-[#14171f] hover:bg-neutral-50 dark:hover:bg-neutral-900/60 transition-colors cursor-pointer"
                  >
                    <div className="text-xs font-medium text-neutral-500">Published Portfolio</div>
                    <div className="text-2xl font-mono tabular-nums font-semibold mt-1.5 text-neutral-900 dark:text-neutral-100">
                      {caseStudies.length} / {certifications.length}
                    </div>
                    <div className="text-xs text-neutral-500 mt-2">
                      Case Studies / Credentials
                    </div>
                  </button>
                </div>

                {/* Desktop 2-Column Split: Recent Activity + Cloud Sync */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                  {/* Recent Bookings & Inquiries */}
                  <div className="xl:col-span-7 border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-[#14171f] overflow-hidden">
                    <div className="px-5 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                      <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                        Recent Bookings
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('bookings')}
                        className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        View all bookings
                      </button>
                    </div>
                    {bookings.length === 0 ? (
                      <div className="p-8 text-center text-xs text-neutral-500">
                        No discovery calls booked yet.
                      </div>
                    ) : (
                      <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
                        {bookings.slice(0, 5).map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => {
                              openBookingEditor(b);
                              setActiveTab('bookings');
                            }}
                            className="w-full px-5 py-3.5 text-left flex items-center justify-between gap-4 hover:bg-neutral-50 dark:hover:bg-neutral-900/40 transition-colors cursor-pointer"
                          >
                            <div className="min-w-0">
                              <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate">
                                {b.clientName} {b.company ? `· ${b.company}` : ''}
                              </div>
                              <div className="text-xs text-neutral-500 mt-0.5 truncate">
                                <span className="font-mono tabular-nums">{b.referenceCode}</span>
                                <span aria-hidden="true"> · </span>
                                <span className="font-mono tabular-nums">{b.date} {b.time}</span>
                                <span aria-hidden="true"> · </span>
                                <span>{b.agendaTitle}</span>
                              </div>
                            </div>
                            <span className={`text-xs font-medium capitalize shrink-0 ${bookingStatusStyles[b.status]}`}>
                              {b.status}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Firestore Cloud Sync Matrix */}
                  <div className="xl:col-span-5 border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-[#14171f] overflow-hidden">
                    <div className="px-5 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-3">
                      <div>
                        <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                          Firestore Cloud Sync
                        </h2>
                        <p className="text-xs text-neutral-500 mt-0.5">
                          Collections marked Synced load live from Firestore.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={seeding}
                        onClick={async () => {
                          setSeeding(true);
                          try {
                            await seedAllDefaultsToCloud(false);
                            notify('Missing collections seeded to Firestore.');
                          } finally {
                            setSeeding(false);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                      >
                        <CloudUpload className="w-3.5 h-3.5" />
                        <span>{seeding ? 'Syncing...' : 'Seed Missing'}</span>
                      </button>
                    </div>
                    <div className="divide-y divide-neutral-200 dark:divide-neutral-800 text-xs">
                      {syncRows.map((row) => (
                        <div key={row.label} className="px-5 py-2.5 flex items-center justify-between">
                          <span className="text-neutral-700 dark:text-neutral-300">{row.label}</span>
                          <span
                            className={`font-medium ${
                              row.ok
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            {row.ok ? 'Synced' : 'Default'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB: CALL AGENDAS */}
            {activeTab === 'agendas' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h1 className="text-xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
                      Discovery Call Agendas
                    </h1>
                    <p className="text-sm text-neutral-500 mt-0.5">
                      Visitors choose from active call agendas in the Discovery Call booking modal.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAgendaIsNew(true);
                      setEditingAgenda({
                        id: `agenda-${Date.now()}`,
                        title: '',
                        description: '',
                        durationMinutes: 30,
                        isActive: true,
                        sortOrder: callAgendas.length + 1,
                      });
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Call Agenda</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                  <div
                    className={`${
                      editingAgenda ? 'xl:col-span-7' : 'xl:col-span-12'
                    } border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-[#14171f] overflow-hidden`}
                  >
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-500 bg-neutral-50/80 dark:bg-[#111319]">
                            <th className="py-2.5 px-4 w-14">Order</th>
                            <th className="py-2.5 px-4">Topic & Talking Points</th>
                            <th className="py-2.5 px-4 w-24 whitespace-nowrap">Duration</th>
                            <th className="py-2.5 px-4 w-24">Visibility</th>
                            <th className="py-2.5 px-4 text-right w-48">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800 text-sm">
                          {callAgendas.map((agenda) => {
                            const isSelected = editingAgenda?.id === agenda.id;
                            return (
                              <tr
                                key={agenda.id}
                                className={`transition-colors ${
                                  isSelected
                                    ? 'bg-blue-50/60 dark:bg-blue-950/20'
                                    : 'hover:bg-neutral-50/80 dark:hover:bg-neutral-900/40'
                                }`}
                              >
                                <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-neutral-500 align-top">
                                  #{agenda.sortOrder}
                                </td>
                                <td className="py-3.5 px-4 align-top">
                                  <div className="font-medium text-neutral-900 dark:text-neutral-100">
                                    {agenda.title}
                                  </div>
                                  {agenda.description && (
                                    <p className="text-xs text-neutral-500 mt-0.5 line-clamp-2">
                                      {agenda.description}
                                    </p>
                                  )}
                                </td>
                                <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-neutral-600 dark:text-neutral-400 align-top whitespace-nowrap">
                                  {agenda.durationMinutes} min
                                </td>
                                <td className="py-3.5 px-4 text-xs align-top whitespace-nowrap">
                                  <span
                                    className={`font-medium ${
                                      agenda.isActive
                                        ? 'text-emerald-600 dark:text-emerald-400'
                                        : 'text-neutral-400'
                                    }`}
                                  >
                                    {agenda.isActive ? 'Active' : 'Hidden'}
                                  </span>
                                </td>
                                <td className="py-3.5 px-4 text-right align-top">
                                  <div className="inline-flex items-center justify-end gap-1.5">
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        await saveCallAgenda({ ...agenda, isActive: !agenda.isActive }, false);
                                        notify(`Agenda "${agenda.title}" ${agenda.isActive ? 'hidden' : 'activated'}.`);
                                      }}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-neutral-200 dark:border-neutral-700 rounded-md hover:border-blue-500 cursor-pointer whitespace-nowrap"
                                      title={agenda.isActive ? 'Hide from booking modal' : 'Show in booking modal'}
                                    >
                                      {agenda.isActive ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                                      <span>{agenda.isActive ? 'Hide' : 'Show'}</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setConfirmDeleteAgendaId(null);
                                        setAgendaIsNew(false);
                                        setEditingAgenda(agenda);
                                      }}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-neutral-200 dark:border-neutral-700 rounded-md hover:border-blue-500 cursor-pointer whitespace-nowrap"
                                    >
                                      <Pencil className="w-3 h-3" />
                                      <span>Edit</span>
                                    </button>
                                    {confirmDeleteAgendaId === agenda.id ? (
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          await deleteCallAgenda(agenda.id);
                                          if (editingAgenda?.id === agenda.id) setEditingAgenda(null);
                                          setConfirmDeleteAgendaId(null);
                                          notify('Call agenda deleted.');
                                        }}
                                        className="px-2.5 py-1.5 text-xs font-medium bg-red-600 text-white rounded-md cursor-pointer"
                                      >
                                        Confirm
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteAgendaId(agenda.id)}
                                        className="p-1.5 text-neutral-400 hover:text-red-500 rounded-md cursor-pointer"
                                        title="Delete agenda"
                                        aria-label="Delete agenda"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {editingAgenda && (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        setSavingAgenda(true);
                        try {
                          await saveCallAgenda(editingAgenda, agendaIsNew);
                          notify('Call agenda saved.');
                          setEditingAgenda(null);
                        } finally {
                          setSavingAgenda(false);
                        }
                      }}
                      className="xl:col-span-5 xl:sticky xl:top-24 p-6 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#14171f] space-y-4"
                    >
                      <div className="flex items-center justify-between pb-3 border-b border-neutral-200 dark:border-neutral-800">
                        <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                          {agendaIsNew ? 'New Call Agenda' : 'Edit Call Agenda'}
                        </h3>
                        <button
                          type="button"
                          onClick={() => setEditingAgenda(null)}
                          className="p-1 text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                          aria-label="Close editor"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div>
                        <label className={labelCls}>Agenda Title *</label>
                        <input
                          type="text"
                          required
                          minLength={3}
                          maxLength={140}
                          value={editingAgenda.title}
                          onChange={(e) => setEditingAgenda({ ...editingAgenda, title: e.target.value })}
                          placeholder="e.g. Server to Cloud Migration Strategy"
                          className={inputCls}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className={labelCls}>Duration</label>
                          <select
                            value={editingAgenda.durationMinutes}
                            onChange={(e) =>
                              setEditingAgenda({ ...editingAgenda, durationMinutes: Number(e.target.value) })
                            }
                            className={inputCls}
                          >
                            <option value={15}>15 min</option>
                            <option value={30}>30 min</option>
                            <option value={45}>45 min</option>
                            <option value={60}>60 min</option>
                            <option value={90}>90 min</option>
                          </select>
                        </div>
                        <div>
                          <label className={labelCls}>Sort Order</label>
                          <input
                            type="number"
                            min={0}
                            max={999}
                            value={editingAgenda.sortOrder}
                            onChange={(e) =>
                              setEditingAgenda({ ...editingAgenda, sortOrder: Number(e.target.value) })
                            }
                            className={`${inputCls} font-mono tabular-nums`}
                          />
                        </div>
                      </div>

                      <div>
                        <label className={labelCls}>Agenda Overview / Talking Points</label>
                        <textarea
                          rows={3}
                          maxLength={400}
                          value={editingAgenda.description}
                          onChange={(e) => setEditingAgenda({ ...editingAgenda, description: e.target.value })}
                          placeholder="Brief summary shown when the visitor selects this agenda..."
                          className={inputCls}
                        />
                      </div>

                      <label className="inline-flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editingAgenda.isActive}
                          onChange={(e) => setEditingAgenda({ ...editingAgenda, isActive: e.target.checked })}
                          className="rounded border-neutral-300"
                        />
                        <span>Visible in public Booking Modal</span>
                      </label>

                      <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200 dark:border-neutral-800">
                        <button
                          type="button"
                          onClick={() => setEditingAgenda(null)}
                          className="px-4 py-2 text-xs font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={savingAgenda}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer disabled:opacity-50"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>{savingAgenda ? 'Saving...' : 'Save Agenda'}</span>
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            )}

            {/* TAB: CALENDAR & SLOTS */}
            {activeTab === 'calendar' && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setSavingCalendar(true);
                  try {
                    await saveBookingSettings(calendarDraft);
                    notify('Calendar slots & availability saved.');
                  } finally {
                    setSavingCalendar(false);
                  }
                }}
                className="space-y-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h1 className="text-xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
                      Calendar & Time Slots
                    </h1>
                    <p className="text-sm text-neutral-500 mt-0.5">
                      Configure selectable daily hours, blackout dates, default timezone, and Contact banner text.
                    </p>
                  </div>
                  <button
                    type="submit"
                    disabled={savingCalendar}
                    className="inline-flex items-center gap-2 px-5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savingCalendar ? 'Saving...' : 'Save Calendar Settings'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  {/* Left Column: General Availability */}
                  <div className="lg:col-span-5 p-6 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#14171f] space-y-5">
                    <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 pb-3 border-b border-neutral-200 dark:border-neutral-800">
                      General Preferences
                    </h2>

                    <div>
                      <label className={labelCls}>Default Timezone</label>
                      <select
                        value={calendarDraft.defaultTimezone}
                        onChange={(e) => setCalendarDraft({ ...calendarDraft, defaultTimezone: e.target.value })}
                        className={inputCls}
                      >
                        <option value="UTC (GMT+0)">UTC (GMT+0)</option>
                        <option value="London (GMT+0)">London (GMT+0)</option>
                        <option value="Lagos (WAT, GMT+1)">Lagos (WAT, GMT+1)</option>
                        <option value="Berlin / Paris (CET, GMT+1)">Berlin / Paris (CET, GMT+1)</option>
                        <option value="New York (EST, GMT-5)">New York (EST, GMT-5)</option>
                      </select>
                    </div>

                    <div>
                      <label className={labelCls}>Availability Banner Text</label>
                      <input
                        type="text"
                        maxLength={120}
                        value={calendarDraft.slotBannerText}
                        onChange={(e) => setCalendarDraft({ ...calendarDraft, slotBannerText: e.target.value })}
                        placeholder="Slots Available This Week"
                        className={inputCls}
                      />
                    </div>

                    <div className="pt-2 border-t border-neutral-200 dark:border-neutral-800">
                      <label className="inline-flex items-center gap-2.5 text-sm text-neutral-700 dark:text-neutral-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={calendarDraft.allowWeekends}
                          onChange={(e) => setCalendarDraft({ ...calendarDraft, allowWeekends: e.target.checked })}
                          className="rounded border-neutral-300"
                        />
                        <span>Allow Saturday & Sunday bookings</span>
                      </label>
                    </div>
                  </div>

                  {/* Right Column: Daily Slots & Blackout Dates */}
                  <div className="lg:col-span-7 p-6 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#14171f] space-y-6">
                    {/* Available Slots */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                          Available Daily Time Slots (<span className="font-mono tabular-nums">{calendarDraft.availableSlots.length}</span>)
                        </h2>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {calendarDraft.availableSlots.map((slot) => (
                          <button
                            key={slot}
                            type="button"
                            onClick={() =>
                              setCalendarDraft({
                                ...calendarDraft,
                                availableSlots: calendarDraft.availableSlots.filter((s) => s !== slot),
                              })
                            }
                            title={`Remove ${slot}`}
                            className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-mono tabular-nums rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 hover:border-red-400 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
                          >
                            <span>{slot}</span>
                            <X className="w-3 h-3 opacity-60" />
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-2 max-w-xs pt-1">
                        <input
                          type="text"
                          value={newSlotInput}
                          onChange={(e) => setNewSlotInput(e.target.value)}
                          placeholder="e.g. 13:00"
                          className={`${inputCls} font-mono tabular-nums`}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const val = newSlotInput.trim();
                            if (val && !calendarDraft.availableSlots.includes(val)) {
                              setCalendarDraft({
                                ...calendarDraft,
                                availableSlots: [...calendarDraft.availableSlots, val].sort(),
                              });
                              setNewSlotInput('');
                            }
                          }}
                          className="px-3.5 py-2 text-xs font-medium bg-neutral-900 dark:bg-neutral-800 hover:bg-neutral-800 dark:hover:bg-neutral-700 text-white rounded-md cursor-pointer whitespace-nowrap shrink-0"
                        >
                          Add Slot
                        </button>
                      </div>
                    </div>

                    {/* Blocked Dates */}
                    <div className="space-y-3 pt-5 border-t border-neutral-200 dark:border-neutral-800">
                      <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                        Blocked / Blackout Dates (<span className="font-mono tabular-nums">{calendarDraft.blockedDates.length}</span>)
                      </h2>
                      <div className="flex flex-wrap gap-2">
                        {calendarDraft.blockedDates.length === 0 ? (
                          <span className="text-xs text-neutral-500">No blackout dates configured.</span>
                        ) : (
                          calendarDraft.blockedDates.map((d) => (
                            <button
                              key={d}
                              type="button"
                              onClick={() =>
                                setCalendarDraft({
                                  ...calendarDraft,
                                  blockedDates: calendarDraft.blockedDates.filter((x) => x !== d),
                                })
                              }
                              title={`Unblock ${d}`}
                              className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-mono tabular-nums rounded-md border border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 hover:border-red-400 transition-colors cursor-pointer"
                            >
                              <span>{d}</span>
                              <X className="w-3 h-3 opacity-70" />
                            </button>
                          ))
                        )}
                      </div>
                      <div className="flex items-center gap-2 max-w-xs pt-1">
                        <input
                          type="date"
                          value={newBlockedDateInput}
                          onChange={(e) => setNewBlockedDateInput(e.target.value)}
                          className={`${inputCls} font-mono tabular-nums`}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (newBlockedDateInput && !calendarDraft.blockedDates.includes(newBlockedDateInput)) {
                              setCalendarDraft({
                                ...calendarDraft,
                                blockedDates: [...calendarDraft.blockedDates, newBlockedDateInput].sort(),
                              });
                              setNewBlockedDateInput('');
                            }
                          }}
                          className="px-3.5 py-2 text-xs font-medium bg-neutral-900 dark:bg-neutral-800 hover:bg-neutral-800 dark:hover:bg-neutral-700 text-white rounded-md cursor-pointer whitespace-nowrap shrink-0"
                        >
                          Block Date
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </form>
            )}

            {/* TAB: BOOKINGS INBOX (Desktop Master-Detail Split) */}
            {activeTab === 'bookings' && (
              <div className="space-y-5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h1 className="text-xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
                      Scheduled Discovery Calls (<span className="font-mono tabular-nums">{bookings.length}</span>)
                    </h1>
                    <p className="text-sm text-neutral-500 mt-0.5">
                      Select any booking row to inspect client details, reschedule, or update status.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={bookingSearch}
                        onChange={(e) => setBookingSearch(e.target.value)}
                        placeholder="Search client, company, ref..."
                        className="pl-8 pr-3 py-1.5 text-xs rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#14171f] text-neutral-900 dark:text-neutral-100 w-56 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                      />
                    </div>
                    <div className="inline-flex items-center p-1 rounded-lg bg-neutral-200/70 dark:bg-neutral-800/70">
                      {(['all', 'pending', 'confirmed', 'completed', 'cancelled'] as const).map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setBookingFilter(status)}
                          className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer whitespace-nowrap ${
                            bookingFilter === status
                              ? 'bg-white dark:bg-[#14171f] text-neutral-900 dark:text-neutral-100 shadow-xs'
                              : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                  {/* Left: Bookings Table */}
                  <div className="xl:col-span-7 border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-[#14171f] overflow-hidden">
                    {filteredBookings.length === 0 ? (
                      <div className="p-12 text-center text-sm text-neutral-500">
                        No bookings match your current filter.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-500 bg-neutral-50/80 dark:bg-[#111319]">
                              <th className="py-2.5 px-4">Client & Ref</th>
                              <th className="py-2.5 px-4 whitespace-nowrap">Schedule</th>
                              <th className="py-2.5 px-4 hidden md:table-cell">Topic</th>
                              <th className="py-2.5 px-4 text-right">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800 text-sm">
                            {filteredBookings.map((b) => {
                              const isSelected = selectedBooking?.id === b.id;
                              return (
                                <tr
                                  key={b.id}
                                  onClick={() => openBookingEditor(b)}
                                  className={`cursor-pointer transition-colors ${
                                    isSelected
                                      ? 'bg-blue-50/70 dark:bg-blue-950/25'
                                      : 'hover:bg-neutral-50/80 dark:hover:bg-neutral-900/40'
                                  }`}
                                >
                                  <td className="py-3.5 px-4 align-top">
                                    <div className="font-medium text-neutral-900 dark:text-neutral-100">
                                      {b.clientName}
                                      {b.company && (
                                        <span className="text-neutral-500 font-normal"> · {b.company}</span>
                                      )}
                                    </div>
                                    <div className="text-xs text-neutral-500 mt-0.5 font-mono tabular-nums">
                                      {b.referenceCode} · {b.clientEmail}
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-4 align-top whitespace-nowrap">
                                    <div className="font-mono tabular-nums text-xs font-medium text-neutral-900 dark:text-neutral-100">
                                      {b.date} · {b.time}
                                    </div>
                                    <div className="text-xs text-neutral-500 mt-0.5">{b.timezone}</div>
                                  </td>
                                  <td className="py-3.5 px-4 hidden md:table-cell text-xs text-neutral-600 dark:text-neutral-300 align-top">
                                    <div className="line-clamp-1">{b.agendaTitle}</div>
                                    <div className="text-neutral-500 mt-0.5">{b.environment}</div>
                                  </td>
                                  <td className="py-3.5 px-4 text-right align-top whitespace-nowrap">
                                    <span className={`text-xs font-medium capitalize ${bookingStatusStyles[b.status]}`}>
                                      {b.status}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* Right: Booking Inspector */}
                  <div className="xl:col-span-5 xl:sticky xl:top-24">
                    {selectedBooking ? (
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          setSavingBooking(true);
                          try {
                            await updateBooking(selectedBooking, {
                              status: bookingDraftStatus,
                              adminNotes: bookingDraftNotes,
                              date: bookingDraftDate,
                              time: bookingDraftTime,
                              timezone: selectedBooking.timezone,
                              agendaId: selectedBooking.agendaId,
                              agendaTitle: selectedBooking.agendaTitle,
                            });
                            notify(`Booking ${selectedBooking.referenceCode} updated.`);
                            setSelectedBooking(null);
                          } finally {
                            setSavingBooking(false);
                          }
                        }}
                        className="p-6 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#14171f] space-y-5"
                      >
                        <div className="flex items-start justify-between gap-3 pb-3 border-b border-neutral-200 dark:border-neutral-800">
                          <div>
                            <div className="text-xs font-mono tabular-nums text-blue-600 dark:text-blue-400 font-semibold">
                              {selectedBooking.referenceCode}
                            </div>
                            <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100 mt-0.5">
                              {selectedBooking.clientName}
                            </h2>
                            <p className="text-xs text-neutral-500 mt-0.5">
                              {selectedBooking.clientEmail}
                              {selectedBooking.company ? ` · ${selectedBooking.company}` : ''}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedBooking(null)}
                            className="p-1 text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                            aria-label="Close booking inspector"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-xs">
                          <div>
                            <div className="text-neutral-500">Agenda</div>
                            <div className="font-medium text-neutral-900 dark:text-neutral-100 mt-0.5">
                              {selectedBooking.agendaTitle}
                            </div>
                          </div>
                          <div>
                            <div className="text-neutral-500">Environment</div>
                            <div className="font-medium text-neutral-900 dark:text-neutral-100 mt-0.5">
                              {selectedBooking.environment}
                            </div>
                          </div>
                        </div>

                        {selectedBooking.notes && (
                          <div className="p-3.5 rounded-md bg-neutral-50 dark:bg-[#0f1117] border border-neutral-200 dark:border-neutral-800 text-xs text-neutral-700 dark:text-neutral-300 space-y-1">
                            <div className="font-medium text-neutral-500">Client Notes</div>
                            <p className="whitespace-pre-wrap leading-relaxed">{selectedBooking.notes}</p>
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className={labelCls}>Status</label>
                            <select
                              value={bookingDraftStatus}
                              onChange={(e) => setBookingDraftStatus(e.target.value as BookingStatus)}
                              className={inputCls}
                            >
                              <option value="pending">Pending</option>
                              <option value="confirmed">Confirmed</option>
                              <option value="completed">Completed</option>
                              <option value="cancelled">Cancelled (frees slot)</option>
                            </select>
                          </div>
                          <div>
                            <label className={labelCls}>Date</label>
                            <input
                              type="date"
                              value={bookingDraftDate}
                              onChange={(e) => setBookingDraftDate(e.target.value)}
                              className={`${inputCls} font-mono tabular-nums`}
                            />
                          </div>
                          <div>
                            <label className={labelCls}>Time</label>
                            <input
                              type="text"
                              value={bookingDraftTime}
                              onChange={(e) => setBookingDraftTime(e.target.value)}
                              className={`${inputCls} font-mono tabular-nums`}
                            />
                          </div>
                        </div>

                        <div>
                          <label className={labelCls}>Internal Admin Notes</label>
                          <textarea
                            rows={3}
                            value={bookingDraftNotes}
                            onChange={(e) => setBookingDraftNotes(e.target.value)}
                            placeholder="Prep links, Jira audit observations, Meet URL..."
                            className={inputCls}
                          />
                        </div>

                        <div className="flex items-center justify-between gap-3 pt-3 border-t border-neutral-200 dark:border-neutral-800">
                          {confirmDeleteBookingId === selectedBooking.id ? (
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteBooking(selectedBooking);
                                setConfirmDeleteBookingId(null);
                                setSelectedBooking(null);
                                notify(`Booking ${selectedBooking.referenceCode} deleted.`);
                              }}
                              className="px-3 py-1.5 text-xs font-medium bg-red-600 hover:bg-red-700 text-white rounded-md cursor-pointer"
                            >
                              Confirm Delete
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteBookingId(selectedBooking.id)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-neutral-500 hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          )}

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedBooking(null)}
                              className="px-3 py-2 text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              disabled={savingBooking}
                              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer disabled:opacity-50"
                            >
                              <Save className="w-3.5 h-3.5" />
                              <span>{savingBooking ? 'Saving...' : 'Update Booking'}</span>
                            </button>
                          </div>
                        </div>
                      </form>
                    ) : (
                      <div className="p-10 rounded-lg border border-dashed border-neutral-300 dark:border-neutral-800 bg-white/50 dark:bg-[#14171f]/50 text-center space-y-2">
                        <Calendar className="w-6 h-6 text-neutral-400 mx-auto" />
                        <div className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
                          No booking selected
                        </div>
                        <p className="text-xs text-neutral-500 max-w-xs mx-auto">
                          Click any booking row on the left to review client notes, reschedule the slot, or update confirmation status.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB: INQUIRIES INBOX (Desktop Master-Detail Split) */}
            {activeTab === 'inquiries' && (
              <div className="space-y-5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h1 className="text-xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
                      Written Architecture Briefs (<span className="font-mono tabular-nums">{inquiries.length}</span>)
                    </h1>
                    <p className="text-sm text-neutral-500 mt-0.5">
                      Inquiries submitted via the Contact form. Select any row to review or update follow-up notes.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={inquirySearch}
                        onChange={(e) => setInquirySearch(e.target.value)}
                        placeholder="Search name, scope, ref..."
                        className="pl-8 pr-3 py-1.5 text-xs rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#14171f] text-neutral-900 dark:text-neutral-100 w-56 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                      />
                    </div>
                    <div className="inline-flex items-center p-1 rounded-lg bg-neutral-200/70 dark:bg-neutral-800/70">
                      {(['all', 'new', 'replied', 'archived'] as const).map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setInquiryFilter(status)}
                          className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer whitespace-nowrap ${
                            inquiryFilter === status
                              ? 'bg-white dark:bg-[#14171f] text-neutral-900 dark:text-neutral-100 shadow-xs'
                              : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                  {/* Left: Inquiries Table */}
                  <div className="xl:col-span-7 border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-[#14171f] overflow-hidden">
                    {filteredInquiries.length === 0 ? (
                      <div className="p-12 text-center text-sm text-neutral-500">
                        No written inquiries match your current filter.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-500 bg-neutral-50/80 dark:bg-[#111319]">
                              <th className="py-2.5 px-4">Sender & Message</th>
                              <th className="py-2.5 px-4 hidden md:table-cell">Deployment & Scope</th>
                              <th className="py-2.5 px-4 text-right">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800 text-sm">
                            {filteredInquiries.map((inq) => {
                              const isSelected = selectedInquiry?.id === inq.id;
                              return (
                                <tr
                                  key={inq.id}
                                  onClick={() => openInquiryEditor(inq)}
                                  className={`cursor-pointer transition-colors ${
                                    isSelected
                                      ? 'bg-blue-50/70 dark:bg-blue-950/25'
                                      : 'hover:bg-neutral-50/80 dark:hover:bg-neutral-900/40'
                                  }`}
                                >
                                  <td className="py-3.5 px-4 align-top">
                                    <div className="font-medium text-neutral-900 dark:text-neutral-100">
                                      {inq.name}
                                    </div>
                                    <div className="text-xs text-neutral-500 font-mono tabular-nums mt-0.5">
                                      {inq.referenceCode} · {inq.email}
                                    </div>
                                    <p className="text-xs text-neutral-500 line-clamp-1 mt-1">
                                      {inq.message}
                                    </p>
                                  </td>
                                  <td className="py-3.5 px-4 hidden md:table-cell text-xs text-neutral-600 dark:text-neutral-300 align-top">
                                    <div>{inq.deployment}</div>
                                    {inq.scope && <div className="text-neutral-500 mt-0.5">{inq.scope}</div>}
                                  </td>
                                  <td className="py-3.5 px-4 text-right align-top whitespace-nowrap">
                                    <span className={`text-xs font-medium capitalize ${inquiryStatusStyles[inq.status]}`}>
                                      {inq.status}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* Right: Inquiry Inspector */}
                  <div className="xl:col-span-5 xl:sticky xl:top-24">
                    {selectedInquiry ? (
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          setSavingInquiry(true);
                          try {
                            await updateInquiry(selectedInquiry.id, inquiryDraftStatus, inquiryDraftNotes);
                            notify(`Inquiry ${selectedInquiry.referenceCode} updated.`);
                            setSelectedInquiry(null);
                          } finally {
                            setSavingInquiry(false);
                          }
                        }}
                        className="p-6 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#14171f] space-y-5"
                      >
                        <div className="flex items-start justify-between gap-3 pb-3 border-b border-neutral-200 dark:border-neutral-800">
                          <div>
                            <div className="text-xs font-mono tabular-nums text-blue-600 dark:text-blue-400 font-semibold">
                              {selectedInquiry.referenceCode}
                            </div>
                            <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100 mt-0.5">
                              {selectedInquiry.name}
                            </h2>
                            <p className="text-xs text-neutral-500 mt-0.5">{selectedInquiry.email}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedInquiry(null)}
                            className="p-1 text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                            aria-label="Close inquiry inspector"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-xs">
                          <div>
                            <div className="text-neutral-500">Deployment</div>
                            <div className="font-medium text-neutral-900 dark:text-neutral-100 mt-0.5">
                              {selectedInquiry.deployment}
                            </div>
                          </div>
                          <div>
                            <div className="text-neutral-500">Scope</div>
                            <div className="font-medium text-neutral-900 dark:text-neutral-100 mt-0.5">
                              {selectedInquiry.scope || 'Not specified'}
                            </div>
                          </div>
                        </div>

                        <div className="p-3.5 rounded-md bg-neutral-50 dark:bg-[#0f1117] border border-neutral-200 dark:border-neutral-800 text-xs text-neutral-700 dark:text-neutral-300 space-y-1">
                          <div className="font-medium text-neutral-500">Brief Message</div>
                          <p className="whitespace-pre-wrap leading-relaxed">{selectedInquiry.message}</p>
                        </div>

                        <div>
                          <label className={labelCls}>Status</label>
                          <select
                            value={inquiryDraftStatus}
                            onChange={(e) => setInquiryDraftStatus(e.target.value as InquiryStatus)}
                            className={inputCls}
                          >
                            <option value="new">New</option>
                            <option value="replied">Replied</option>
                            <option value="archived">Archived</option>
                          </select>
                        </div>

                        <div>
                          <label className={labelCls}>Admin Notes</label>
                          <textarea
                            rows={3}
                            value={inquiryDraftNotes}
                            onChange={(e) => setInquiryDraftNotes(e.target.value)}
                            placeholder="Follow-up status or proposal notes..."
                            className={inputCls}
                          />
                        </div>

                        <div className="flex items-center justify-between gap-3 pt-3 border-t border-neutral-200 dark:border-neutral-800">
                          {confirmDeleteInquiryId === selectedInquiry.id ? (
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteInquiry(selectedInquiry.id);
                                setConfirmDeleteInquiryId(null);
                                setSelectedInquiry(null);
                                notify(`Inquiry ${selectedInquiry.referenceCode} deleted.`);
                              }}
                              className="px-3 py-1.5 text-xs font-medium bg-red-600 hover:bg-red-700 text-white rounded-md cursor-pointer"
                            >
                              Confirm Delete
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteInquiryId(selectedInquiry.id)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-neutral-500 hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          )}

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedInquiry(null)}
                              className="px-3 py-2 text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              disabled={savingInquiry}
                              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer disabled:opacity-50"
                            >
                              <Save className="w-3.5 h-3.5" />
                              <span>{savingInquiry ? 'Saving...' : 'Save Changes'}</span>
                            </button>
                          </div>
                        </div>
                      </form>
                    ) : (
                      <div className="p-10 rounded-lg border border-dashed border-neutral-300 dark:border-neutral-800 bg-white/50 dark:bg-[#14171f]/50 text-center space-y-2">
                        <Mail className="w-6 h-6 text-neutral-400 mx-auto" />
                        <div className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
                          No inquiry selected
                        </div>
                        <p className="text-xs text-neutral-500 max-w-xs mx-auto">
                          Click any inquiry row on the left to read the full brief and track your reply status.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'work' && <CaseStudiesEditor onSaved={notify} />}
            {activeTab === 'expertise' && <ExpertiseEditor onSaved={notify} />}
            {activeTab === 'tiers' && <EngagementTiersEditor onSaved={notify} />}
            {activeTab === 'credentials' && <CredentialsEditor onSaved={notify} />}
            {activeTab === 'profile' && <ProfileContentEditor onSaved={notify} />}

            {/* TAB: SECURITY & TIMEOUT */}
            {activeTab === 'security' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h1 className="text-xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
                      Security &amp; Inactivity Timeout
                    </h1>
                    <p className="text-sm text-neutral-500 mt-0.5">
                      Configure automatic session lock duration, Google Authenticator 2FA, and endpoint protection status.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void lockTwoFactorSession('Admin session locked manually.')}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-neutral-300 dark:border-neutral-700 hover:border-amber-500 rounded-md text-neutral-800 dark:text-neutral-200 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Lock Session Now</span>
                  </button>
                </div>

                {securityError && (
                  <div className="p-3.5 rounded-md border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300">
                    {securityError}
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  {/* Left: Inactivity Timeout Config */}
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setSecurityError(null);
                      setSavingTimeout(true);
                      try {
                        const updated = await updateAdminTimeoutMinutes(timeoutDraft);
                        lastActivityRef.current = Date.now();
                        setIdleRemainingSeconds(updated * 60);
                        notify(`Admin inactivity timeout set to ${updated} minutes.`);
                      } catch (err) {
                        setSecurityError(
                          err instanceof Error ? err.message : 'Failed to update timeout.'
                        );
                      } finally {
                        setSavingTimeout(false);
                      }
                    }}
                    className="lg:col-span-6 p-6 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#14171f] space-y-5"
                  >
                    <div className="pb-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                      <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                        Automatic Inactivity Timeout
                      </h2>
                      <span className="font-mono tabular-nums text-xs text-blue-600 dark:text-blue-400">
                        {String(Math.floor(idleRemainingSeconds / 60)).padStart(2, '0')}:
                        {String(idleRemainingSeconds % 60).padStart(2, '0')} left
                      </span>
                    </div>

                    <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                      If no keyboard, mouse, scroll, or touch activity occurs in the Admin Console for the selected duration, both the frontend session and backend 2FA token automatically expire and sign you out.
                    </p>

                    <div>
                      <label className={labelCls}>Auto Sign-Out After Inactivity</label>
                      <select
                        value={timeoutDraft}
                        onChange={(e) => setTimeoutDraft(Number(e.target.value))}
                        className={inputCls}
                      >
                        <option value={5}>5 minutes (Strict)</option>
                        <option value={10}>10 minutes</option>
                        <option value={15}>15 minutes (Recommended)</option>
                        <option value={30}>30 minutes</option>
                        <option value={60}>60 minutes</option>
                      </select>
                    </div>

                    <div className="flex justify-end pt-2 border-t border-neutral-200 dark:border-neutral-800">
                      <button
                        type="submit"
                        disabled={savingTimeout}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer disabled:opacity-50"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{savingTimeout ? 'Saving...' : 'Save Timeout Policy'}</span>
                      </button>
                    </div>
                  </form>

                  {/* Right: Google Authenticator & Safeguards */}
                  <div className="lg:col-span-6 p-6 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#14171f] space-y-5">
                    <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 pb-3 border-b border-neutral-200 dark:border-neutral-800">
                      Protection Status &amp; Authenticator
                    </h2>

                    <div className="divide-y divide-neutral-200 dark:divide-neutral-800 text-xs">
                      <div className="py-2.5 flex items-center justify-between gap-4">
                        <span className="text-neutral-500">Owner Google Identity</span>
                        <span className="font-mono text-emerald-600 dark:text-emerald-400 font-medium">
                          {user.email} (verified)
                        </span>
                      </div>
                      <div className="py-2.5 flex items-center justify-between gap-4">
                        <span className="text-neutral-500">Google Authenticator (2FA)</span>
                        <span className="font-mono text-emerald-600 dark:text-emerald-400 font-medium">
                          Active ({adminSecurityStatus?.totpSource === 'env' ? 'Environment Seed' : 'Enrolled App'})
                        </span>
                      </div>
                      <div className="py-2.5 flex items-center justify-between gap-4">
                        <span className="text-neutral-500">Session Token Storage</span>
                        <span className="font-mono text-neutral-700 dark:text-neutral-300">
                          Memory-only (cleared on refresh/idle)
                        </span>
                      </div>
                      <div className="py-2.5 flex items-center justify-between gap-4">
                        <span className="text-neutral-500">Email Notification Relay</span>
                        <span
                          className={`font-mono font-medium ${
                            adminSecurityStatus?.notificationsConfigured
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {adminSecurityStatus?.notificationsConfigured
                            ? 'Resend API Ready'
                            : 'RESEND_API_KEY not set'}
                        </span>
                      </div>
                    </div>

                    {adminSecurityStatus?.totpSource === 'enrolled' && (
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          setSecurityError(null);
                          setResettingTotp(true);
                          try {
                            await resetTotpEnrollment(resetTotpCode.trim());
                            setResetTotpCode('');
                            notify('Authenticator reset. Scan the new QR code to re-enroll.');
                          } catch (err) {
                            setSecurityError(
                              err instanceof Error ? err.message : 'Failed to reset Authenticator.'
                            );
                          } finally {
                            setResettingTotp(false);
                          }
                        }}
                        className="pt-4 border-t border-neutral-200 dark:border-neutral-800 space-y-3"
                      >
                        <div className="text-xs font-semibold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                          <RefreshCw className="w-3.5 h-3.5 text-neutral-400" />
                          <span>Rotate Google Authenticator Device</span>
                        </div>
                        <p className="text-xs text-neutral-500">
                          Enter your current 6-digit code to unlink your existing Authenticator device and generate a new QR code.
                        </p>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]{6}"
                            maxLength={6}
                            required
                            value={resetTotpCode}
                            onChange={(e) =>
                              setResetTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                            }
                            placeholder="Current 6-digit code"
                            className={`${inputCls} font-mono max-w-[200px]`}
                          />
                          <button
                            type="submit"
                            disabled={resettingTotp || resetTotpCode.length !== 6}
                            className="px-3.5 py-2 text-xs font-medium bg-neutral-900 dark:bg-neutral-800 hover:bg-red-600 text-white rounded-md cursor-pointer disabled:opacity-50 whitespace-nowrap"
                          >
                            {resettingTotp ? 'Resetting...' : 'Reset 2FA Key'}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>
      )}
    </div>
  );
};
