import {
  BriefcaseBusiness,
  Activity,
  ChartNoAxesCombined,
  FolderKanban,
  Images,
  Mail,
  Settings,
  Sparkles,
  UserRound,
  type LucideIcon,
} from "lucide-react";

import type { AdminResource } from "@/lib/adminTypes";

export interface AdminNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  resource?: AdminResource;
}

export const adminNavigation: AdminNavItem[] = [
  { href: "/admin", label: "Overview", icon: ChartNoAxesCombined },
  { href: "/admin/analytics", label: "Website visitors", icon: Activity },
  { href: "/admin/about", label: "About", icon: UserRound, resource: "about" },
  { href: "/admin/skills", label: "Skills", icon: Sparkles, resource: "skills" },
  { href: "/admin/experiences", label: "Experience", icon: BriefcaseBusiness, resource: "experiences" },
  { href: "/admin/projects", label: "Projects", icon: FolderKanban, resource: "projects" },
  { href: "/admin/messages", label: "Messages", icon: Mail, resource: "messages" },
  { href: "/admin/settings", label: "Settings", icon: Settings, resource: "settings" },
  { href: "/admin/media", label: "Media library", icon: Images, resource: "media" },
];
