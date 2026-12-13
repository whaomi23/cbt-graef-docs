import type { LucideIcon } from "lucide-react";
import type { Tone } from "@/components/site/Section";

export type DashboardMetric = {
  label: string;
  icon: LucideIcon;
  tone: Tone;
  value?: string;
  detail?: string;
};

export type DashboardShortcut = {
  label: string;
  description: string;
  icon: LucideIcon;
  tone: Tone;
  targetId: string;
};

export type DashboardScheduleSlot = {
  id: string;
  weekday: string;
  subject: string;
  timeRange: string;
};

export type DashboardScheduleGroup = {
  id: string;
  groupName: string;
  careerLabel: string;
  studentCount: number;
  slots: DashboardScheduleSlot[];
};

export type DashboardCard = {
  id: string;
  title: string;
  subtitle: string;
  status?: {
    label: string;
    tone: Tone;
  };
  details: Array<{
    label: string;
    value: string;
    fullSpan?: boolean;
    icon?:
      | "clock"
      | "book"
      | "users"
      | "calendar"
      | "graduation-cap"
      | "mail"
      | "user"
      | "shield"
      | "phone"
      | "map-pin"
      | "id-card"
      | "folder-check";
  }>;
  scheduleGroups?: DashboardScheduleGroup[];
  actionLabel?: string;
  actionDisabled?: boolean;
  pendingCount?: number;
  collapsible?: boolean;
  avatar?: {
    url: string | null;
    initials: string;
  };
};

export type DashboardChartSegment = {
  id: string;
  label: string;
  value: number;
  tone: Tone;
};

export type DashboardChart = {
  id: string;
  title: string;
  subtitle: string;
  type: "pie" | "donut" | "bar";
  totalLabel?: string;
  isLoading?: boolean;
  error?: string;
  emptyText?: string;
  segments: DashboardChartSegment[];
};

export type DashboardView = {
  id: string;
  label: string;
  description: string;
  icon: LucideIcon;
  group?: string;
  mode: "overview" | "table" | "cards" | "settings";
  metrics?: DashboardMetric[];
  charts?: DashboardChart[];
  columns?: string[];
  shortcuts?: DashboardShortcut[];
  emptyTitle?: string;
  emptyDescription?: string;
  rows?: string[][];
  cards?: DashboardCard[];
  cardsSingleColumn?: boolean;
  isLoading?: boolean;
  dataError?: string;
  dataNotice?: string;
  dataConnected?: boolean;
};
