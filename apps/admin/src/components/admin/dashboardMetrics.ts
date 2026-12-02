import type { AdminListData } from "@/lib/adminTypes";

export interface DashboardMetrics {
  totalProjects: number;
  publishedProjects: number;
  draftProjects: number;
  totalSkills: number;
  totalExperiences: number;
  unreadMessages: number;
}

export function getDashboardMetrics(
  projects: AdminListData,
  publishedProjects: AdminListData,
  draftProjects: AdminListData,
  skills: AdminListData,
  experiences: AdminListData,
  unreadMessages: AdminListData,
): DashboardMetrics {
  return {
    totalProjects: projects.pagination.total,
    publishedProjects: publishedProjects.pagination.total,
    draftProjects: draftProjects.pagination.total,
    totalSkills: skills.pagination.total,
    totalExperiences: experiences.pagination.total,
    unreadMessages: unreadMessages.pagination.total,
  };
}
