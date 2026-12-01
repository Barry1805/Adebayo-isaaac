import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  CloudUpload,
  Inbox,
  Layers,
  Lock,
  LogOut,
  Mail,
  Moon,
  Pencil,
  Plus,
  Save,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  UserCheck,
  Briefcase,
  Award,
  ExternalLink,
  X,
} from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext.tsx';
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
  | 'profile';

interface AdminPageProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onBackToSite: () => void;
}

export const AdminPage: React.FC<AdminPageProps> = ({
  isDark,
  onToggleTheme,
  onBackToSite,
}) => {
  const {
    user,
    authLoading,
    isAdmin,
    signInAdmin,
    signOutAdmin,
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

  const [activeTab, setActiveTab] = useState<AdminTab>('agendas');
  const [toast, setToast] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [seeding, setSeeding] = useState(false);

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
  const [selectedBooking, setSelectedBooking] = useState<BookingRecord | null>(null);
  const [bookingDraftStatus, setBookingDraftStatus] = useState<BookingStatus>('pending');
  const [bookingDraftNotes, setBookingDraftNotes] = useState('');
  const [bookingDraftDate, setBookingDraftDate] = useState('');
  const [bookingDraftTime, setBookingDraftTime] = useState('');
  const [confirmDeleteBookingId, setConfirmDeleteBookingId] = useState<string | null>(null);

  // Inquiries inbox state
  const [inquiryFilter, setInquiryFilter] = useState<'all' | InquiryStatus>('all');
  const [selectedInquiry, setSelectedInquiry] = useState<InquiryRecord | null>(null);
  const [inquiryDraftStatus, setInquiryDraftStatus] = useState<InquiryStatus>('new');
  const [inquiryDraftNotes, setInquiryDraftNotes] = useState('');
  const [confirmDeleteInquiryId, setConfirmDeleteInquiryId] = useState<string | null>(null);

  useEffect(() => {
    setCalendarDraft(bookingSettings);
  }, [bookingSettings]);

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

  const allSeeded =
    cloudStatus.agendasSeeded &&
    cloudStatus.bookingConfigSeeded &&
    cloudStatus.profileSeeded &&
    cloudStatus.caseStudiesSeeded &&
    cloudStatus.certificationsSeeded &&
    cloudStatus.pillarsSeeded &&
    cloudStatus.startingPointsSeeded &&
    cloudStatus.tiersSeeded;

  const tabs: { id: AdminTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'agendas', label: 'Call Agenda', icon: <ClipboardList className="w-3.5 h-3.5" />, badge: callAgendas.filter((a) => a.isActive).length },
    { id: 'calendar', label: 'Calendar & Slots', icon: <CalendarClock className="w-3.5 h-3.5" /> },
    {
      id: 'bookings',
      label: 'Bookings',
      icon: <Calendar className="w-3.5 h-3.5" />,
      badge: bookings.filter((b) => b.status === 'pending').length || undefined,
    },
    {
      id: 'inquiries',
      label: 'Inquiries',
      icon: <Inbox className="w-3.5 h-3.5" />,
      badge: inquiries.filter((i) => i.status === 'new').length || undefined,
    },
    { id: 'work', label: 'Selected Work', icon: <Briefcase className="w-3.5 h-3.5" /> },
    { id: 'expertise', label: 'Expertise', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'tiers', label: 'Engagements', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'credentials', label: 'Credentials', icon: <Award className="w-3.5 h-3.5" /> },
    { id: 'profile', label: 'Hero & About', icon: <UserCheck className="w-3.5 h-3.5" /> },
    { id: 'overview', label: 'Sync & Overview', icon: <CloudUpload className="w-3.5 h-3.5" /> },
  ];

  const openBookingEditor = (b: BookingRecord) => {
    setSelectedBooking(b);
    setBookingDraftStatus(b.status);
    setBookingDraftNotes(b.adminNotes);
    setBookingDraftDate(b.date);
    setBookingDraftTime(b.time);
  };

  const openInquiryEditor = (inq: InquiryRecord) => {
    setSelectedInquiry(inq);
    setInquiryDraftStatus(inq.status);
    setInquiryDraftNotes(inq.adminNotes);
  };

  const filteredBookings =
    bookingFilter === 'all' ? bookings : bookings.filter((b) => b.status === bookingFilter);

  const filteredInquiries =
    inquiryFilter === 'all' ? inquiries : inquiries.filter((i) => i.status === inquiryFilter);

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f6fa] dark:bg-[#0d0f14] text-neutral-900 dark:text-neutral-100">
      {/* Top Admin Bar */}
      <header className="sticky top-0 z-40 h-16 border-b border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-[#111319]/95 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto h-full flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono border border-neutral-200 dark:border-neutral-700 rounded hover:border-blue-500 text-neutral-700 dark:text-neutral-200 transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Site</span>
            </button>
            <div className="hidden sm:flex items-center gap-2 min-w-0">
              <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span className="text-sm font-semibold truncate">Isaac Adebayo · Portfolio & Booking Admin</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {user && (
              <span className="hidden md:inline text-xs font-mono text-neutral-500 truncate max-w-[220px]">
                {user.email}
              </span>
            )}
            <button
              type="button"
              onClick={onToggleTheme}
              className="p-2 rounded border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
              aria-label="Toggle color theme"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            {user && (
              <button
                type="button"
                onClick={signOutAdmin}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-neutral-200 dark:border-neutral-700 rounded hover:border-red-500 text-neutral-700 dark:text-neutral-300 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {authLoading ? (
          <div className="py-24 text-center text-sm font-mono text-neutral-500">
            Verifying session...
          </div>
        ) : !user || !isAdmin ? (
          <div className="max-w-md mx-auto mt-12 p-8 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#15171e] shadow-sm space-y-6">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900/50">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg font-semibold">Admin Console</h1>
                <p className="text-xs text-neutral-500">
                  Manage discovery call agendas, calendar availability, bookings, and portfolio content.
                </p>
              </div>
            </div>

            {user && !isAdmin && (
              <div className="p-3.5 rounded border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-800 dark:text-amber-300 space-y-1">
                <div className="font-semibold">Unauthorized Google Account</div>
                <div>
                  Signed in as <span className="font-mono">{user.email}</span>. Please sign in with the authorized owner email (<span className="font-mono">{ADMIN_EMAIL}</span>).
                </div>
              </div>
            )}

            {authError && (
              <div className="p-3 rounded border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300 space-y-2">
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
                className="w-full py-2.5 px-4 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed rounded transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-xs"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{signingIn ? 'Opening Google Sign-In...' : 'Sign in with Google'}</span>
              </button>

              {isEmbedded && (
                <a
                  href={adminStandaloneUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 px-4 text-xs font-medium border border-neutral-200 dark:border-neutral-700 hover:border-blue-500 text-neutral-700 dark:text-neutral-200 rounded transition-colors flex items-center justify-center gap-2"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Admin in New Tab</span>
                </a>
              )}
            </div>

            {isEmbedded && (
              <p className="text-[11px] text-neutral-500 leading-relaxed">
                Tip: Embedded preview frames often restrict third-party Google Sign-In popups. If Sign-In does not complete here, open the Admin Console in its own tab above.
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {/* Seed prompt banner if Firestore defaults aren't initialized yet */}
            {!allSeeded && (
              <div className="p-4 rounded-lg border border-blue-200 dark:border-blue-900/50 bg-blue-50/70 dark:bg-blue-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <div className="text-xs font-mono uppercase text-blue-700 dark:text-blue-400">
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
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded transition-colors shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <CloudUpload className="w-3.5 h-3.5" />
                  <span>{seeding ? 'Syncing...' : 'Sync Defaults to Cloud'}</span>
                </button>
              </div>
            )}

            {/* Toast Notification */}
            {toast && (
              <div className="p-3 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 text-xs flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{toast}</span>
                </span>
                <button type="button" onClick={() => setToast(null)} className="text-emerald-600 hover:text-emerald-800">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Tab Bar */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-neutral-200 dark:border-neutral-800">
              {tabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-white dark:bg-[#15171e] border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:border-blue-500'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                    {tab.badge !== undefined && tab.badge > 0 && (
                      <span
                        className={`px-1.5 py-0.2 rounded text-[10px] font-mono ${
                          isActive
                            ? 'bg-blue-700 text-white'
                            : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
                        }`}
                      >
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* TAB: CALL AGENDAS */}
            {activeTab === 'agendas' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold">Discovery Call Agenda Topics</h2>
                    <p className="text-xs text-neutral-500">
                      Visitors select from active call agendas in the Discovery Call booking flow.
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
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Call Agenda</span>
                  </button>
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
                    className="p-5 rounded-lg border border-blue-200 dark:border-blue-900/50 bg-white dark:bg-[#15171e] space-y-4 shadow-xs"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-neutral-800">
                      <span className="text-xs font-mono uppercase text-blue-600 dark:text-blue-400">
                        {agendaIsNew ? 'New Call Agenda' : 'Edit Call Agenda'}
                      </span>
                      <button type="button" onClick={() => setEditingAgenda(null)} className="text-neutral-400 hover:text-neutral-900 dark:hover:text-white">
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                      <div className="sm:col-span-6">
                        <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">
                          Agenda Title *
                        </label>
                        <input
                          type="text"
                          required
                          minLength={3}
                          maxLength={140}
                          value={editingAgenda.title}
                          onChange={(e) => setEditingAgenda({ ...editingAgenda, title: e.target.value })}
                          placeholder="e.g. Server to Cloud Migration Strategy"
                          className="w-full px-3 py-2 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">
                          Duration (min)
                        </label>
                        <select
                          value={editingAgenda.durationMinutes}
                          onChange={(e) =>
                            setEditingAgenda({ ...editingAgenda, durationMinutes: Number(e.target.value) })
                          }
                          className="w-full px-3 py-2 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
                        >
                          <option value={15}>15 min</option>
                          <option value={30}>30 min</option>
                          <option value={45}>45 min</option>
                          <option value={60}>60 min</option>
                          <option value={90}>90 min</option>
                        </select>
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">
                          Sort Order
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={999}
                          value={editingAgenda.sortOrder}
                          onChange={(e) =>
                            setEditingAgenda({ ...editingAgenda, sortOrder: Number(e.target.value) })
                          }
                          className="w-full px-3 py-2 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">
                        Agenda Overview / Talking Points
                      </label>
                      <textarea
                        rows={2}
                        maxLength={400}
                        value={editingAgenda.description}
                        onChange={(e) => setEditingAgenda({ ...editingAgenda, description: e.target.value })}
                        placeholder="Brief summary shown when the visitor selects this agenda..."
                        className="w-full px-3 py-2 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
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

                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setEditingAgenda(null)}
                        className="px-4 py-1.5 text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingAgenda}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded cursor-pointer disabled:opacity-50"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{savingAgenda ? 'Saving...' : 'Save Agenda'}</span>
                      </button>
                    </div>
                  </form>
                )}

                <div className="divide-y divide-neutral-200 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-[#161619]">
                  {callAgendas.map((agenda) => (
                    <div
                      key={agenda.id}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-mono text-neutral-400">#{agenda.sortOrder}</span>
                          <span className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                            {agenda.title}
                          </span>
                          <span className="px-2 py-0.5 text-[11px] font-mono rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300">
                            {agenda.durationMinutes} min
                          </span>
                          <span
                            className={`px-2 py-0.5 text-[11px] font-mono rounded ${
                              agenda.isActive
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400'
                                : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500'
                            }`}
                          >
                            {agenda.isActive ? 'Active' : 'Hidden'}
                          </span>
                        </div>
                        {agenda.description && (
                          <p className="text-xs text-neutral-500 dark:text-neutral-400">{agenda.description}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={async () => {
                            await saveCallAgenda({ ...agenda, isActive: !agenda.isActive }, false);
                            notify(`Agenda "${agenda.title}" ${agenda.isActive ? 'hidden' : 'activated'}.`);
                          }}
                          className="px-2.5 py-1.5 text-xs border border-neutral-200 dark:border-neutral-700 rounded hover:border-blue-500 cursor-pointer"
                        >
                          {agenda.isActive ? 'Hide' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAgendaIsNew(false);
                            setEditingAgenda(agenda);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs border border-neutral-200 dark:border-neutral-700 rounded hover:border-blue-500 cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        {confirmDeleteAgendaId === agenda.id ? (
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteCallAgenda(agenda.id);
                              setConfirmDeleteAgendaId(null);
                              notify('Call agenda deleted.');
                            }}
                            className="px-2.5 py-1.5 text-xs font-medium bg-red-600 text-white rounded cursor-pointer"
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteAgendaId(agenda.id)}
                            className="p-1.5 text-neutral-400 hover:text-red-500 cursor-pointer"
                            title="Delete agenda"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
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
                className="space-y-6 p-6 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#161619]"
              >
                <div>
                  <h2 className="text-lg font-semibold">Calendar Slots & Availability Settings</h2>
                  <p className="text-xs text-neutral-500">
                    Control selectable time slots, blocked blackout dates, default timezone, and Contact banner availability text.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">
                      Default Timezone
                    </label>
                    <select
                      value={calendarDraft.defaultTimezone}
                      onChange={(e) => setCalendarDraft({ ...calendarDraft, defaultTimezone: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
                    >
                      <option value="UTC (GMT+0)">UTC (GMT+0)</option>
                      <option value="London (GMT+0)">London (GMT+0)</option>
                      <option value="Lagos (WAT, GMT+1)">Lagos (WAT, GMT+1)</option>
                      <option value="Berlin / Paris (CET, GMT+1)">Berlin / Paris (CET, GMT+1)</option>
                      <option value="New York (EST, GMT-5)">New York (EST, GMT-5)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">
                      Availability Banner Text
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={calendarDraft.slotBannerText}
                      onChange={(e) => setCalendarDraft({ ...calendarDraft, slotBannerText: e.target.value })}
                      placeholder="Slots Available This Week"
                      className="w-full px-3 py-2 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
                    />
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={calendarDraft.allowWeekends}
                    onChange={(e) => setCalendarDraft({ ...calendarDraft, allowWeekends: e.target.checked })}
                  />
                  <span>Allow Saturday & Sunday bookings on calendar</span>
                </label>

                {/* Time Slots */}
                <div className="space-y-3 pt-4 border-t border-neutral-200 dark:border-neutral-800">
                  <div className="text-xs font-mono uppercase text-neutral-500">Available Daily Time Slots</div>
                  <div className="flex flex-wrap gap-2">
                    {calendarDraft.availableSlots.map((slot) => (
                      <span
                        key={slot}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900"
                      >
                        <span>{slot}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setCalendarDraft({
                              ...calendarDraft,
                              availableSlots: calendarDraft.availableSlots.filter((s) => s !== slot),
                            })
                          }
                          className="text-neutral-400 hover:text-red-500 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 max-w-xs">
                    <input
                      type="text"
                      value={newSlotInput}
                      onChange={(e) => setNewSlotInput(e.target.value)}
                      placeholder="e.g. 13:00"
                      className="flex-1 px-3 py-1.5 text-xs font-mono rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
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
                      className="px-3 py-1.5 text-xs font-medium bg-neutral-900 dark:bg-neutral-800 text-white rounded cursor-pointer"
                    >
                      Add Slot
                    </button>
                  </div>
                </div>

                {/* Blocked Dates */}
                <div className="space-y-3 pt-4 border-t border-neutral-200 dark:border-neutral-800">
                  <div className="text-xs font-mono uppercase text-neutral-500">Blocked / Blackout Dates</div>
                  <div className="flex flex-wrap gap-2">
                    {calendarDraft.blockedDates.length === 0 ? (
                      <span className="text-xs text-neutral-400">No blocked dates configured.</span>
                    ) : (
                      calendarDraft.blockedDates.map((d) => (
                        <span
                          key={d}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono rounded border border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300"
                        >
                          <span>{d}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setCalendarDraft({
                                ...calendarDraft,
                                blockedDates: calendarDraft.blockedDates.filter((x) => x !== d),
                              })
                            }
                            className="hover:text-red-500 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))
                    )}
                  </div>
                  <div className="flex items-center gap-2 max-w-xs">
                    <input
                      type="date"
                      value={newBlockedDateInput}
                      onChange={(e) => setNewBlockedDateInput(e.target.value)}
                      className="flex-1 px-3 py-1.5 text-xs font-mono rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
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
                      className="px-3 py-1.5 text-xs font-medium bg-neutral-900 dark:bg-neutral-800 text-white rounded cursor-pointer"
                    >
                      Block Date
                    </button>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={savingCalendar}
                    className="inline-flex items-center gap-2 px-5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded cursor-pointer disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savingCalendar ? 'Saving...' : 'Save Calendar Settings'}</span>
                  </button>
                </div>
              </form>
            )}

            {/* TAB: BOOKINGS INBOX */}
            {activeTab === 'bookings' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold">Scheduled Discovery Calls ({bookings.length})</h2>
                    <p className="text-xs text-neutral-500">
                      Review incoming bookings, confirm or reschedule slots, and track call prep notes.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(['all', 'pending', 'confirmed', 'completed', 'cancelled'] as const).map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setBookingFilter(status)}
                        className={`px-3 py-1.5 text-xs font-mono rounded capitalize cursor-pointer ${
                          bookingFilter === status
                            ? 'bg-blue-600 text-white'
                            : 'bg-white dark:bg-[#15171e] border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300'
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>

                {selectedBooking && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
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
                    }}
                    className="p-5 rounded-lg border border-blue-200 dark:border-blue-900/50 bg-white dark:bg-[#15171e] space-y-4"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-neutral-800">
                      <div className="text-xs font-mono text-blue-600 dark:text-blue-400">
                        BOOKING {selectedBooking.referenceCode} · {selectedBooking.clientName} ({selectedBooking.clientEmail})
                      </div>
                      <button type="button" onClick={() => setSelectedBooking(null)} className="text-neutral-400">
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {selectedBooking.notes && (
                      <div className="p-3 rounded bg-neutral-50 dark:bg-neutral-900 text-xs text-neutral-700 dark:text-neutral-300">
                        <span className="font-mono text-neutral-400 uppercase block mb-1">Client Notes:</span>
                        {selectedBooking.notes}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Status</label>
                        <select
                          value={bookingDraftStatus}
                          onChange={(e) => setBookingDraftStatus(e.target.value as BookingStatus)}
                          className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
                        >
                          <option value="pending">pending</option>
                          <option value="confirmed">confirmed</option>
                          <option value="completed">completed</option>
                          <option value="cancelled">cancelled (frees slot)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Date</label>
                        <input
                          type="date"
                          value={bookingDraftDate}
                          onChange={(e) => setBookingDraftDate(e.target.value)}
                          className="w-full px-3 py-1.5 text-xs font-mono rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Time</label>
                        <input
                          type="text"
                          value={bookingDraftTime}
                          onChange={(e) => setBookingDraftTime(e.target.value)}
                          className="w-full px-3 py-1.5 text-xs font-mono rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">
                        Internal Admin Notes
                      </label>
                      <textarea
                        rows={2}
                        value={bookingDraftNotes}
                        onChange={(e) => setBookingDraftNotes(e.target.value)}
                        placeholder="Prep links, Jira audit observations, Meet URL..."
                        className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
                      />
                    </div>

                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => setSelectedBooking(null)} className="px-3 py-1.5 text-xs text-neutral-500">
                        Cancel
                      </button>
                      <button type="submit" className="px-4 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded cursor-pointer">
                        Update Booking
                      </button>
                    </div>
                  </form>
                )}

                {filteredBookings.length === 0 ? (
                  <div className="p-10 text-center border border-dashed border-neutral-300 dark:border-neutral-800 rounded-lg text-xs text-neutral-500">
                    No bookings in this view yet.
                  </div>
                ) : (
                  <div className="divide-y divide-neutral-200 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-[#161619]">
                    {filteredBookings.map((b) => (
                      <div key={b.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                            <span className="font-semibold text-blue-600 dark:text-blue-400">{b.referenceCode}</span>
                            <span>·</span>
                            <span>{b.date} at {b.time} ({b.timezone})</span>
                            <span className="px-2 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 capitalize">
                              {b.status}
                            </span>
                          </div>
                          <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                            {b.clientName} {b.company ? `· ${b.company}` : ''}
                          </div>
                          <div className="text-xs text-neutral-500">
                            {b.clientEmail} · {b.environment} · <span className="text-neutral-700 dark:text-neutral-300">{b.agendaTitle}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => openBookingEditor(b)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs border border-neutral-200 dark:border-neutral-700 rounded hover:border-blue-500 cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>Manage</span>
                          </button>
                          {confirmDeleteBookingId === b.id ? (
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteBooking(b);
                                setConfirmDeleteBookingId(null);
                                notify(`Booking ${b.referenceCode} deleted.`);
                              }}
                              className="px-2.5 py-1.5 text-xs font-medium bg-red-600 text-white rounded cursor-pointer"
                            >
                              Confirm
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteBookingId(b.id)}
                              className="p-1.5 text-neutral-400 hover:text-red-500 cursor-pointer"
                              title="Delete booking"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB: INQUIRIES INBOX */}
            {activeTab === 'inquiries' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold">Written Architecture Briefs ({inquiries.length})</h2>
                    <p className="text-xs text-neutral-500">Inquiries submitted via the Contact form.</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(['all', 'new', 'replied', 'archived'] as const).map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setInquiryFilter(status)}
                        className={`px-3 py-1.5 text-xs font-mono rounded capitalize cursor-pointer ${
                          inquiryFilter === status
                            ? 'bg-blue-600 text-white'
                            : 'bg-white dark:bg-[#15171e] border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300'
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>

                {selectedInquiry && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await updateInquiry(selectedInquiry.id, inquiryDraftStatus, inquiryDraftNotes);
                      notify(`Inquiry ${selectedInquiry.referenceCode} updated.`);
                      setSelectedInquiry(null);
                    }}
                    className="p-5 rounded-lg border border-blue-200 dark:border-blue-900/50 bg-white dark:bg-[#15171e] space-y-4"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-neutral-800">
                      <div className="text-xs font-mono text-blue-600 dark:text-blue-400">
                        {selectedInquiry.referenceCode} · {selectedInquiry.name} ({selectedInquiry.email})
                      </div>
                      <button type="button" onClick={() => setSelectedInquiry(null)} className="text-neutral-400">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="p-3 rounded bg-neutral-50 dark:bg-neutral-900 text-xs whitespace-pre-wrap text-neutral-700 dark:text-neutral-300">
                      {selectedInquiry.message}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Status</label>
                        <select
                          value={inquiryDraftStatus}
                          onChange={(e) => setInquiryDraftStatus(e.target.value as InquiryStatus)}
                          className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
                        >
                          <option value="new">new</option>
                          <option value="replied">replied</option>
                          <option value="archived">archived</option>
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-mono uppercase text-neutral-500 mb-1">Admin Notes</label>
                        <input
                          type="text"
                          value={inquiryDraftNotes}
                          onChange={(e) => setInquiryDraftNotes(e.target.value)}
                          placeholder="Follow-up status or proposal notes..."
                          className="w-full px-3 py-1.5 text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#121214]"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => setSelectedInquiry(null)} className="px-3 py-1.5 text-xs text-neutral-500">
                        Cancel
                      </button>
                      <button type="submit" className="px-4 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded cursor-pointer">
                        Save Changes
                      </button>
                    </div>
                  </form>
                )}

                {filteredInquiries.length === 0 ? (
                  <div className="p-10 text-center border border-dashed border-neutral-300 dark:border-neutral-800 rounded-lg text-xs text-neutral-500">
                    No written inquiries in this view yet.
                  </div>
                ) : (
                  <div className="divide-y divide-neutral-200 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-[#161619]">
                    {filteredInquiries.map((inq) => (
                      <div key={inq.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                            <span className="font-semibold text-blue-600 dark:text-blue-400">{inq.referenceCode}</span>
                            <span>·</span>
                            <span>{inq.deployment}</span>
                            {inq.scope && (
                              <>
                                <span>·</span>
                                <span>{inq.scope}</span>
                              </>
                            )}
                            <span className="px-2 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 capitalize">
                              {inq.status}
                            </span>
                          </div>
                          <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                            <Mail className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                            <span>{inq.name} ({inq.email})</span>
                          </div>
                          <p className="text-xs text-neutral-500 line-clamp-2">{inq.message}</p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => openInquiryEditor(inq)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs border border-neutral-200 dark:border-neutral-700 rounded hover:border-blue-500 cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>Review</span>
                          </button>
                          {confirmDeleteInquiryId === inq.id ? (
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteInquiry(inq.id);
                                setConfirmDeleteInquiryId(null);
                                notify(`Inquiry ${inq.referenceCode} deleted.`);
                              }}
                              className="px-2.5 py-1.5 text-xs font-medium bg-red-600 text-white rounded cursor-pointer"
                            >
                              Confirm
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteInquiryId(inq.id)}
                              className="p-1.5 text-neutral-400 hover:text-red-500 cursor-pointer"
                              title="Delete inquiry"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'work' && <CaseStudiesEditor onSaved={notify} />}
            {activeTab === 'expertise' && <ExpertiseEditor onSaved={notify} />}
            {activeTab === 'tiers' && <EngagementTiersEditor onSaved={notify} />}
            {activeTab === 'credentials' && <CredentialsEditor onSaved={notify} />}
            {activeTab === 'profile' && <ProfileContentEditor onSaved={notify} />}

            {/* TAB: OVERVIEW & SYNC */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="p-4 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#161619]">
                    <div className="text-[11px] font-mono uppercase text-neutral-400">Active Agendas</div>
                    <div className="text-2xl font-mono font-semibold mt-1">{callAgendas.filter((a) => a.isActive).length}</div>
                  </div>
                  <div className="p-4 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#161619]">
                    <div className="text-[11px] font-mono uppercase text-neutral-400">Pending Calls</div>
                    <div className="text-2xl font-mono font-semibold mt-1">{bookings.filter((b) => b.status === 'pending').length}</div>
                  </div>
                  <div className="p-4 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#161619]">
                    <div className="text-[11px] font-mono uppercase text-neutral-400">New Briefs</div>
                    <div className="text-2xl font-mono font-semibold mt-1">{inquiries.filter((i) => i.status === 'new').length}</div>
                  </div>
                  <div className="p-4 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#161619]">
                    <div className="text-[11px] font-mono uppercase text-neutral-400">Case Studies / Certs</div>
                    <div className="text-2xl font-mono font-semibold mt-1">
                      {caseStudies.length} / {certifications.length}
                    </div>
                  </div>
                </div>

                <div className="p-5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#161619] space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold">Firestore Cloud Sync Status</h3>
                      <p className="text-xs text-neutral-500">
                        Collections showing &quot;Synced&quot; are served live from Firestore. Any unseeded collection automatically falls back to built-in defaults.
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
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded cursor-pointer disabled:opacity-50"
                    >
                      <CloudUpload className="w-3.5 h-3.5" />
                      <span>{seeding ? 'Syncing...' : 'Seed Missing Collections'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    {[
                      { label: 'Call Agendas', ok: cloudStatus.agendasSeeded },
                      { label: 'Booking Calendar', ok: cloudStatus.bookingConfigSeeded },
                      { label: 'Hero & About', ok: cloudStatus.profileSeeded },
                      { label: 'Selected Work', ok: cloudStatus.caseStudiesSeeded },
                      { label: 'Expertise Pillars', ok: cloudStatus.pillarsSeeded },
                      { label: 'Starting Points', ok: cloudStatus.startingPointsSeeded },
                      { label: 'Engagement Tiers', ok: cloudStatus.tiersSeeded },
                      { label: 'Credentials', ok: cloudStatus.certificationsSeeded },
                    ].map((row) => (
                      <div
                        key={row.label}
                        className="p-3 rounded border border-neutral-200 dark:border-neutral-800 flex items-center justify-between"
                      >
                        <span>{row.label}</span>
                        <span
                          className={`font-mono text-[11px] ${
                            row.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'
                          }`}
                        >
                          {row.ok ? 'Synced' : 'Default'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};
