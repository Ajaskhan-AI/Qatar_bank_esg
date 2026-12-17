import {
  Activity, Building2, ClipboardList, Code2, Factory, FileText, Gauge, Landmark, Lock, Server,
  ShieldAlert, Store, Target, TrendingUp, UserCheck, type LucideIcon,
} from "lucide-react";

export const NAV_ICONS: Record<string, LucideIcon> = {
  gauge: Gauge, building: Building2, landmark: Landmark, store: Store, clipboard: ClipboardList,
  shield: ShieldAlert, activity: Activity, target: Target, factory: Factory, trending: TrendingUp,
  userCheck: UserCheck, file: FileText, code: Code2, server: Server, lock: Lock,
};
