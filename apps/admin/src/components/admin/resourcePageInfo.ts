import type { AdminResource } from "@/lib/adminTypes";

export interface ResourcePageInfo {
  title: string;
  description: string;
  emptyTitle: string;
  emptyDescription: string;
}

export const resourcePageInfo: Record<AdminResource, ResourcePageInfo> = {
  about: {
    title: "About",
    description: "Edit the portfolio profile and localized About section.",
    emptyTitle: "No About content yet",
    emptyDescription: "Create the single About record, then complete each of the five language versions.",
  },
  skills: {
    title: "Skills",
    description: "Manage skill content, display order, and translations.",
    emptyTitle: "No skills found",
    emptyDescription: "Create a draft skill and add its title in all five languages.",
  },
  experiences: {
    title: "Experience",
    description: "Manage roles, company details, dates, and localized descriptions.",
    emptyTitle: "No experience records found",
    emptyDescription: "Add an experience record to start building your timeline.",
  },
  projects: {
    title: "Projects",
    description: "Manage project descriptions, technology stacks, links, and publishing.",
    emptyTitle: "No projects found",
    emptyDescription: "Create a project draft; it stays private until you publish it.",
  },
  messages: {
    title: "Messages",
    description: "Review messages submitted through the portfolio contact form.",
    emptyTitle: "Your inbox is clear",
    emptyDescription: "Contact messages will appear here when the backend receives them.",
  },
  settings: {
    title: "Settings",
    description: "Edit the public portfolio-ui setting used by the portfolio app.",
    emptyTitle: "No portfolio-ui setting found",
    emptyDescription: "Create the public setting and provide each locale independently.",
  },
  media: {
    title: "Media library",
    description: "Manage existing media metadata and localized alternative text.",
    emptyTitle: "No media metadata found",
    emptyDescription: "Media uploads are not enabled. Existing metadata can be managed here.",
  },
};
