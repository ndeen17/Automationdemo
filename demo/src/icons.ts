// One icon set (Lucide) used everywhere, so the same idea always has the same icon.
import {
  Activity,
  BadgeCheck,
  CalendarClock,
  FilePlus2,
  FileSearch,
  FileText,
  FlaskConical,
  Inbox,
  LayoutDashboard,
  ScanSearch,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  UserCog,
  Users,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { RoleId } from './model';

export * from 'lucide-react';

export const ROLE_ICONS: Record<RoleId, LucideIcon> = {
  requester: FilePlus2,
  intake: Inbox,
  scheduler: CalendarClock,
  team: FlaskConical,
  engineer: Wrench,
  approver: BadgeCheck,
  manager: UserCog,
  ops: LayoutDashboard,
  owner: SlidersHorizontal,
  compliance: FileSearch,
  admin: Settings,
};

/** Request, Scheduling, Testing, Checking, Approval, Report */
export const STAGE_ICONS: LucideIcon[] = [FilePlus2, CalendarClock, FlaskConical, ScanSearch, BadgeCheck, FileText];

export const BENEFIT_ICONS: LucideIcon[] = [Zap, Activity, Users, ShieldCheck];
