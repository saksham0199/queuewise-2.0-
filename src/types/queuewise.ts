export type UserRole = 'student' | 'canteen_manager' | 'franchise_owner' | 'platform_admin';

export type OrgStatus = 'pending' | 'approved' | 'suspended';

export type QueueCategory = 'LOW' | 'MODERATE' | 'HIGH';

export type BreakSession = 'morning' | 'afternoon' | 'evening';

export interface Organization {
  id: string;
  name: string;
  slug: string;
  campusName: string;
  status: OrgStatus;
  contactEmail: string;
  createdAt: string;
}

export interface Outlet {
  id: string;
  organizationId: string;
  name: string;
  slug: string;
  locationLabel: string;
  activeCounters: number;
  defaultServiceTime: number;
  breakSchedule: string;
  isActive: boolean;
  isPublicListing: boolean;
  assignedManagerId?: string;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  organizationId?: string;
  assignedOutletId?: string;
  themePreference: 'dark' | 'light';
  notificationsEnabled: boolean;
  createdAt: string;
}

export interface QueueObservation {
  id: string;
  organizationId: string;
  outletId: string;
  recordedByName: string;
  observedAt: string;
  breakSession: BreakSession;
  breakDurationMinutes: number;
  studentsArriving: number;
  studentsAhead: number;
  orderingDurationMinutes: number;
  paymentDurationMinutes: number;
  avgServiceTimeMinutes: number;
  activeCounters: number;
  ordersCompleted: number;
  notes?: string;
  isDemo?: boolean;
}

export interface QueueEstimateResult {
  valid: boolean;
  error?: string;
  studentsAhead: number;
  serviceTimeMinutes: number;
  activeCounters: number;
  estimatedWaitMinutes: number | null;
  category: QueueCategory | null;
  formulaText: string;
  calculatedAt: string;
}

export interface DemandPressureResult {
  valid: boolean;
  error?: string;
  arrivalCount: number;
  breakDurationMinutes: number;
  ordersCompleted: number;
  arrivalRatePerMin: number | null;
  serviceRatePerMin: number | null;
  excessDemandPerMin: number | null;
  withinCapacity: boolean | null;
  summary: string;
}

export interface StructuredRecommendation {
  id: string;
  identifiedProblem: string;
  supportingData: string;
  suggestedAction: string;
  expectedImpact: string;
  confidenceLevel: 'High' | 'Medium' | 'Low';
  howToMeasure: string;
}

export interface AIAnalysisResponse {
  provider: string;
  isFallback: boolean;
  summary: string;
  observedFacts: string[];
  hypotheses: string[];
  recommendations: StructuredRecommendation[];
  generatedAt: string;
}

export interface AppNotification {
  id: string;
  organizationId?: string;
  outletId?: string;
  eventType:
    | 'HIGH_CONGESTION'
    | 'OBSERVATION_RECORDED'
    | 'INSUFFICIENT_DATA'
    | 'PEAK_DETECTED'
    | 'AI_COMPLETED'
    | 'BRANCH_REGISTERED'
    | 'PERMISSION_UPDATED';
  severity: 'info' | 'warning' | 'critical' | 'success';
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  organizationId?: string;
  actorEmail: string;
  actorRole: UserRole;
  action: string;
  resourceType: string;
  resourceId?: string;
  createdAt: string;
}
