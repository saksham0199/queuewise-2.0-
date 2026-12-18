import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AppNotification,
  AuditLogEntry,
  Organization,
  OrgStatus,
  Outlet,
  QueueObservation,
  UserProfile,
  UserRole,
} from '../types/queuewise';
import {
  DEMO_ACCOUNTS,
  INITIAL_AUDIT_LOGS,
  INITIAL_NOTIFICATIONS,
  INITIAL_OBSERVATIONS,
  INITIAL_ORGANIZATIONS,
  INITIAL_OUTLETS,
} from '../lib/demoData';
import { estimateWaitTime } from '../lib/queueEngine';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const STORAGE_KEY = 'queuewise_v2_state_v1';

interface PersistedState {
  currentUser: UserProfile | null;
  users: UserProfile[];
  organizations: Organization[];
  outlets: Outlet[];
  observations: QueueObservation[];
  notifications: AppNotification[];
  auditLogs: AuditLogEntry[];
  activeOutletId: string | null;
  theme: 'dark' | 'light';
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      return {
        currentUser: parsed.currentUser ?? null,
        users: parsed.users?.length ? parsed.users : DEMO_ACCOUNTS.map((d) => d.profile),
        organizations: parsed.organizations?.length ? parsed.organizations : INITIAL_ORGANIZATIONS,
        outlets: parsed.outlets?.length ? parsed.outlets : INITIAL_OUTLETS,
        observations: parsed.observations?.length ? parsed.observations : INITIAL_OBSERVATIONS,
        notifications: parsed.notifications ?? INITIAL_NOTIFICATIONS,
        auditLogs: parsed.auditLogs ?? INITIAL_AUDIT_LOGS,
        activeOutletId: parsed.activeOutletId ?? 'out-main',
        theme: parsed.theme ?? 'dark',
      };
    }
  } catch {
    // ignore corrupted storage
  }

  return {
    currentUser: null,
    users: DEMO_ACCOUNTS.map((d) => d.profile),
    organizations: INITIAL_ORGANIZATIONS,
    outlets: INITIAL_OUTLETS,
    observations: INITIAL_OBSERVATIONS,
    notifications: INITIAL_NOTIFICATIONS,
    auditLogs: INITIAL_AUDIT_LOGS,
    activeOutletId: 'out-main',
    theme: 'dark',
  };
}

interface AppContextValue {
  currentUser: UserProfile | null;
  users: UserProfile[];
  organizations: Organization[];
  outlets: Outlet[];
  authorizedOutlets: Outlet[];
  publicOutlets: Outlet[];
  observations: QueueObservation[];
  authorizedObservations: QueueObservation[];
  notifications: AppNotification[];
  auditLogs: AuditLogEntry[];
  activeOutlet: Outlet | null;
  theme: 'dark' | 'light';
  isDemoMode: boolean;
  setTheme: (theme: 'dark' | 'light') => void;
  toggleTheme: () => void;
  setActiveOutletId: (outletId: string) => void;
  signInDemo: (email: string) => { ok: boolean; error?: string; user?: UserProfile };
  signInWithCredentials: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string; user?: UserProfile }>;
  registerAccount: (params: {
    fullName: string;
    email: string;
    password: string;
    role: Exclude<UserRole, 'platform_admin'>;
    organizationName?: string;
    campusName?: string;
    existingOrgId?: string;
  }) => Promise<{ ok: boolean; error?: string; user?: UserProfile }>;
  signOut: () => Promise<void>;
  updateProfile: (patch: Partial<Pick<UserProfile, 'fullName' | 'notificationsEnabled'>>) => void;
  createOutlet: (input: {
    name: string;
    locationLabel: string;
    activeCounters: number;
    defaultServiceTime: number;
    breakSchedule: string;
  }) => { ok: boolean; error?: string };
  updateOutlet: (outletId: string, patch: Partial<Outlet>) => void;
  createObservation: (
    input: Omit<QueueObservation, 'id' | 'organizationId' | 'recordedByName'>
  ) => { ok: boolean; error?: string };
  updateObservation: (id: string, patch: Partial<QueueObservation>) => { ok: boolean; error?: string };
  deleteObservation: (id: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  pushNotification: (
    notif: Omit<AppNotification, 'id' | 'createdAt' | 'isRead'>
  ) => void;
  updateOrganizationStatus: (orgId: string, status: OrgStatus) => void;
  updateUserRoleInOrg: (userId: string, role: Exclude<UserRole, 'platform_admin'>, assignedOutletId?: string) => void;
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(loadInitialState);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.theme);
  }, [state.theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  const approvedOrgIds = useMemo(
    () => new Set(state.organizations.filter((o) => o.status === 'approved').map((o) => o.id)),
    [state.organizations]
  );

  // Publicly listed active outlets belonging to approved franchises (for Students & QR public pages)
  const publicOutlets = useMemo(
    () =>
      state.outlets.filter(
        (ot) => ot.isActive && ot.isPublicListing && approvedOrgIds.has(ot.organizationId)
      ),
    [state.outlets, approvedOrgIds]
  );

  // Multi-tenant isolation: scope outlets to user's role & organization
  const authorizedOutlets = useMemo(() => {
    const user = state.currentUser;
    if (!user) return [];
    if (user.role === 'platform_admin') return state.outlets;
    if (user.role === 'student') return publicOutlets;
    if (user.role === 'canteen_manager') {
      return state.outlets.filter(
        (ot) =>
          ot.organizationId === user.organizationId &&
          (!user.assignedOutletId || ot.id === user.assignedOutletId)
      );
    }
    return state.outlets.filter((ot) => ot.organizationId === user.organizationId);
  }, [state.currentUser, state.outlets, publicOutlets]);

  // Multi-tenant isolation: students NEVER receive private business observations
  const authorizedObservations = useMemo(() => {
    const user = state.currentUser;
    if (!user || user.role === 'student') return [];
    if (user.role === 'platform_admin') return state.observations;
    const allowedIds = new Set(authorizedOutlets.map((o) => o.id));
    return state.observations.filter(
      (obs) => obs.organizationId === user.organizationId && allowedIds.has(obs.outletId)
    );
  }, [state.currentUser, state.observations, authorizedOutlets]);

  const activeOutlet = useMemo(() => {
    const pool = authorizedOutlets.length ? authorizedOutlets : publicOutlets;
    return pool.find((o) => o.id === state.activeOutletId) ?? pool[0] ?? null;
  }, [authorizedOutlets, publicOutlets, state.activeOutletId]);

  const setTheme = (theme: 'dark' | 'light') =>
    setState((prev) => ({ ...prev, theme }));

  const toggleTheme = () =>
    setState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));

  const setActiveOutletId = (outletId: string) =>
    setState((prev) => ({ ...prev, activeOutletId: outletId }));

  const signInDemo = (email: string) => {
    const found = state.users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase()
    );
    if (!found) {
      return { ok: false, error: 'Account not found in demo directory.' };
    }
    const defaultOutlet =
      found.assignedOutletId ||
      state.outlets.find((o) => o.organizationId === found.organizationId)?.id ||
      state.outlets[0]?.id ||
      null;

    setState((prev) => ({
      ...prev,
      currentUser: found,
      activeOutletId: defaultOutlet,
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          organizationId: found.organizationId,
          actorEmail: found.email,
          actorRole: found.role,
          action: 'DEMO_SIGN_IN',
          resourceType: 'session',
          createdAt: new Date().toISOString(),
        },
        ...prev.auditLogs,
      ].slice(0, 100),
    }));
    return { ok: true, user: found };
  };

  const signInWithCredentials = async (email: string, password: string) => {
    if (!email.trim() || !password) {
      return { ok: false, error: 'Email and password are required.' };
    }

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { ok: false, error: error.message };
      const role = (data.user?.user_metadata?.role as UserRole) || 'student';
      const profile: UserProfile = {
        id: data.user.id,
        email: data.user.email || email,
        fullName: (data.user?.user_metadata?.full_name as string) || email.split('@')[0],
        role,
        organizationId: data.user?.user_metadata?.organization_id,
        assignedOutletId: data.user?.user_metadata?.assigned_outlet_id,
        themePreference: state.theme,
        notificationsEnabled: true,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, currentUser: profile }));
      return { ok: true, user: profile };
    }

    // Demo-mode verification
    const demoMatch = DEMO_ACCOUNTS.find(
      (d) => d.profile.email.toLowerCase() === email.trim().toLowerCase()
    );
    if (demoMatch && password !== demoMatch.passwordHint) {
      return { ok: false, error: `Invalid password. Demo password is "${demoMatch.passwordHint}".` };
    }
    return signInDemo(email);
  };

  const registerAccount: AppContextValue['registerAccount'] = async (params) => {
    const requestedRole = params.role as string;
    if (requestedRole === 'platform_admin') {
      return {
        ok: false,
        error:
          'Security policy: Platform Administrator accounts cannot be granted through public self-registration.',
      };
    }

    const emailClean = params.email.trim().toLowerCase();
    if (!params.fullName.trim() || !emailClean || params.password.length < 6) {
      return {
        ok: false,
        error: 'Provide full name, valid email, and password (minimum 6 characters).',
      };
    }

    if (state.users.some((u) => u.email.toLowerCase() === emailClean)) {
      return { ok: false, error: 'An account with this email already exists.' };
    }

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: emailClean,
        password: params.password,
        options: {
          data: {
            full_name: params.fullName.trim(),
            role: params.role,
          },
        },
      });
      if (error) return { ok: false, error: error.message };
      if (!data.user) return { ok: false, error: 'Registration failed.' };
    }

    let orgId = params.existingOrgId;
    let newOrg: Organization | null = null;
    let newOutlet: Outlet | null = null;
    let assignedOutletId: string | undefined;

    if (params.role === 'franchise_owner') {
      const orgName = params.organizationName?.trim() || `${params.fullName.trim()} Dining`;
      orgId = `org-${Date.now()}`;
      newOrg = {
        id: orgId,
        name: orgName,
        slug: orgName.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now().toString().slice(-4),
        campusName: params.campusName?.trim() || 'Campus Food Court',
        status: 'approved', // auto-approved in local presentation mode; pending in production SQL trigger
        contactEmail: emailClean,
        createdAt: new Date().toISOString(),
      };
      assignedOutletId = `out-${Date.now()}`;
      newOutlet = {
        id: assignedOutletId,
        organizationId: orgId,
        name: `${orgName} — Main Counter`,
        slug: `${newOrg.slug}-main`,
        locationLabel: params.campusName?.trim() || 'Main Block',
        activeCounters: 1,
        defaultServiceTime: 2.0,
        breakSchedule: '10:30–10:45 AM · 1:00–1:45 PM',
        isActive: true,
        isPublicListing: true,
        createdAt: new Date().toISOString(),
      };
    } else if (params.role === 'canteen_manager') {
      orgId = orgId || 'org-jain';
      assignedOutletId = state.outlets.find((o) => o.organizationId === orgId)?.id;
    }

    const newProfile: UserProfile = {
      id: `usr-${Date.now()}`,
      email: emailClean,
      fullName: params.fullName.trim(),
      role: params.role,
      organizationId: orgId,
      assignedOutletId,
      themePreference: state.theme,
      notificationsEnabled: true,
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      currentUser: newProfile,
      users: [...prev.users, newProfile],
      organizations: newOrg ? [...prev.organizations, newOrg] : prev.organizations,
      outlets: newOutlet ? [...prev.outlets, newOutlet] : prev.outlets,
      activeOutletId: assignedOutletId ?? prev.activeOutletId,
      notifications: newOrg
        ? [
            {
              id: `notif-${Date.now()}`,
              organizationId: newOrg.id,
              outletId: assignedOutletId,
              eventType: 'BRANCH_REGISTERED',
              severity: 'success',
              title: 'New franchise & outlet registered',
              message: `${newOrg.name} was created with initial branch configuration.`,
              isRead: false,
              createdAt: new Date().toISOString(),
            },
            ...prev.notifications,
          ]
        : prev.notifications,
    }));

    return { ok: true, user: newProfile };
  };

  const signOut = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setState((prev) => ({ ...prev, currentUser: null }));
  };

  const updateProfile: AppContextValue['updateProfile'] = (patch) => {
    setState((prev) => {
      if (!prev.currentUser) return prev;
      const updated = { ...prev.currentUser, ...patch };
      return {
        ...prev,
        currentUser: updated,
        users: prev.users.map((u) => (u.id === updated.id ? updated : u)),
      };
    });
  };

  const createOutlet: AppContextValue['createOutlet'] = (input) => {
    const user = state.currentUser;
    if (!user || (user.role !== 'franchise_owner' && user.role !== 'platform_admin')) {
      return { ok: false, error: 'Only Franchise Owners or Platform Admins can create outlets.' };
    }
    const orgId = user.organizationId || state.organizations[0]?.id;
    if (!orgId) return { ok: false, error: 'No organization found.' };
    if (!input.name.trim() || input.activeCounters <= 0 || input.defaultServiceTime <= 0) {
      return { ok: false, error: 'Valid outlet name, active counters (>0), and service time (>0) required.' };
    }

    const newOutlet: Outlet = {
      id: `out-${Date.now()}`,
      organizationId: orgId,
      name: input.name.trim(),
      slug: input.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now().toString().slice(-3),
      locationLabel: input.locationLabel.trim() || 'Campus Wing',
      activeCounters: input.activeCounters,
      defaultServiceTime: input.defaultServiceTime,
      breakSchedule: input.breakSchedule.trim() || '10:30–10:45 AM · 1:00–1:45 PM',
      isActive: true,
      isPublicListing: true,
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      outlets: [...prev.outlets, newOutlet],
      activeOutletId: newOutlet.id,
      notifications: [
        {
          id: `notif-${Date.now()}`,
          organizationId: orgId,
          outletId: newOutlet.id,
          eventType: 'BRANCH_REGISTERED',
          severity: 'success',
          title: 'New branch registered',
          message: `Outlet "${newOutlet.name}" added with ${newOutlet.activeCounters} counter(s).`,
          isRead: false,
          createdAt: new Date().toISOString(),
        },
        ...prev.notifications,
      ],
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          organizationId: orgId,
          actorEmail: user.email,
          actorRole: user.role,
          action: 'OUTLET_CREATED',
          resourceType: 'outlet',
          resourceId: newOutlet.id,
          createdAt: new Date().toISOString(),
        },
        ...prev.auditLogs,
      ].slice(0, 100),
    }));

    return { ok: true };
  };

  const updateOutlet = (outletId: string, patch: Partial<Outlet>) => {
    setState((prev) => {
      const target = prev.outlets.find((o) => o.id === outletId);
      if (!target) return prev;
      const user = prev.currentUser;
      if (
        !user ||
        (user.role !== 'platform_admin' &&
          !(user.role === 'franchise_owner' && user.organizationId === target.organizationId))
      ) {
        return prev;
      }
      return {
        ...prev,
        outlets: prev.outlets.map((o) => (o.id === outletId ? { ...o, ...patch } : o)),
      };
    });
  };

  const createObservation: AppContextValue['createObservation'] = (input) => {
    const user = state.currentUser;
    if (!user || user.role === 'student') {
      return { ok: false, error: 'Unauthorized: students cannot submit operator observations.' };
    }
    const targetOutlet = state.outlets.find((o) => o.id === input.outletId);
    if (!targetOutlet) return { ok: false, error: 'Selected outlet not found.' };
    if (user.role !== 'platform_admin' && targetOutlet.organizationId !== user.organizationId) {
      return { ok: false, error: 'Organization isolation violation blocked.' };
    }

    const est = estimateWaitTime(
      input.studentsAhead,
      input.avgServiceTimeMinutes,
      input.activeCounters
    );
    if (!est.valid) {
      return { ok: false, error: est.error };
    }
    if (
      input.breakDurationMinutes <= 0 ||
      input.studentsArriving < 0 ||
      input.ordersCompleted < 0
    ) {
      return { ok: false, error: 'Break duration must be > 0 and counts cannot be negative.' };
    }

    const newObs: QueueObservation = {
      ...input,
      id: `obs-${Date.now()}`,
      organizationId: targetOutlet.organizationId,
      recordedByName: user.fullName,
      isDemo: false,
    };

    const newNotifications: AppNotification[] = [
      {
        id: `notif-obs-${Date.now()}`,
        organizationId: targetOutlet.organizationId,
        outletId: targetOutlet.id,
        eventType: 'OBSERVATION_RECORDED',
        severity: 'info',
        title: 'New observation recorded',
        message: `${targetOutlet.name}: ${input.studentsAhead} ahead → ${est.estimatedWaitMinutes} min (${est.category}).`,
        isRead: false,
        createdAt: new Date().toISOString(),
      },
    ];

    if (est.category === 'HIGH') {
      newNotifications.unshift({
        id: `notif-high-${Date.now() + 1}`,
        organizationId: targetOutlet.organizationId,
        outletId: targetOutlet.id,
        eventType: 'HIGH_CONGESTION',
        severity: 'critical',
        title: 'Queue entered HIGH category',
        message: `${targetOutlet.name} estimated wait reached ${est.estimatedWaitMinutes} min (> 7 min threshold).`,
        isRead: false,
        createdAt: new Date().toISOString(),
      });
    }

    setState((prev) => ({
      ...prev,
      observations: [newObs, ...prev.observations],
      notifications: [...newNotifications, ...prev.notifications].slice(0, 50),
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          organizationId: targetOutlet.organizationId,
          actorEmail: user.email,
          actorRole: user.role,
          action: 'OBSERVATION_CREATED',
          resourceType: 'queue_observation',
          resourceId: newObs.id,
          createdAt: new Date().toISOString(),
        },
        ...prev.auditLogs,
      ].slice(0, 100),
    }));

    return { ok: true };
  };

  const updateObservation: AppContextValue['updateObservation'] = (id, patch) => {
    const existing = state.observations.find((o) => o.id === id);
    if (!existing) return { ok: false, error: 'Observation not found.' };
    const merged = { ...existing, ...patch };
    const est = estimateWaitTime(
      merged.studentsAhead,
      merged.avgServiceTimeMinutes,
      merged.activeCounters
    );
    if (!est.valid) return { ok: false, error: est.error };

    setState((prev) => ({
      ...prev,
      observations: prev.observations.map((o) => (o.id === id ? merged : o)),
    }));
    return { ok: true };
  };

  const deleteObservation = (id: string) => {
    setState((prev) => ({
      ...prev,
      observations: prev.observations.filter((o) => o.id !== id),
    }));
  };

  const markNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
    }));
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, isRead: true })),
    }));
  };

  const pushNotification: AppContextValue['pushNotification'] = (notif) => {
    setState((prev) => ({
      ...prev,
      notifications: [
        {
          ...notif,
          id: `notif-${Date.now()}`,
          isRead: false,
          createdAt: new Date().toISOString(),
        },
        ...prev.notifications,
      ].slice(0, 50),
    }));
  };

  const updateOrganizationStatus = (orgId: string, status: OrgStatus) => {
    setState((prev) => {
      if (prev.currentUser?.role !== 'platform_admin') return prev;
      return {
        ...prev,
        organizations: prev.organizations.map((o) => (o.id === orgId ? { ...o, status } : o)),
        auditLogs: [
          {
            id: `aud-${Date.now()}`,
            organizationId: orgId,
            actorEmail: prev.currentUser.email,
            actorRole: prev.currentUser.role,
            action: `ORG_STATUS_${status.toUpperCase()}`,
            resourceType: 'organization',
            resourceId: orgId,
            createdAt: new Date().toISOString(),
          },
          ...prev.auditLogs,
        ].slice(0, 100),
      };
    });
  };

  const updateUserRoleInOrg: AppContextValue['updateUserRoleInOrg'] = (
    userId,
    role,
    assignedOutletId
  ) => {
    setState((prev) => {
      const actor = prev.currentUser;
      if (!actor || (actor.role !== 'franchise_owner' && actor.role !== 'platform_admin')) {
        return prev;
      }
      return {
        ...prev,
        users: prev.users.map((u) =>
          u.id === userId ? { ...u, role, assignedOutletId: assignedOutletId ?? u.assignedOutletId } : u
        ),
        notifications: [
          {
            id: `notif-${Date.now()}`,
            organizationId: actor.organizationId,
            eventType: 'PERMISSION_UPDATED',
            severity: 'info',
            title: 'Account permission updated',
            message: `Staff role updated to ${role.replace('_', ' ')}.`,
            isRead: false,
            createdAt: new Date().toISOString(),
          },
          ...prev.notifications,
        ],
      };
    });
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(loadInitialState());
  };

  return (
    <AppContext.Provider
      value={{
        currentUser: state.currentUser,
        users: state.users,
        organizations: state.organizations,
        outlets: state.outlets,
        authorizedOutlets,
        publicOutlets,
        observations: state.observations,
        authorizedObservations,
        notifications: state.notifications,
        auditLogs: state.auditLogs,
        activeOutlet,
        theme: state.theme,
        isDemoMode: !isSupabaseConfigured,
        setTheme,
        toggleTheme,
        setActiveOutletId,
        signInDemo,
        signInWithCredentials,
        registerAccount,
        signOut,
        updateProfile,
        createOutlet,
        updateOutlet,
        createObservation,
        updateObservation,
        deleteObservation,
        markNotificationRead,
        markAllNotificationsRead,
        pushNotification,
        updateOrganizationStatus,
        updateUserRoleInOrg,
        resetDemoData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
