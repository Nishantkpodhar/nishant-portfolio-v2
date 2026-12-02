import { notFound } from "next/navigation";

import { MediaLibrary } from "@/components/admin/MediaLibrary";
import { ResourceWorkspace } from "@/components/admin/ResourceWorkspace";
import { adminResources, type AdminResource } from "@/lib/adminTypes";

export default async function ResourcePage({
  params,
  searchParams,
}: {
  params: Promise<{ module: string }>;
  searchParams: Promise<{ status?: string | string[] }>;
}) {
  const [{ module }, query] = await Promise.all([params, searchParams]);
  if (!adminResources.includes(module as AdminResource)) notFound();
  if (module === "media") return <MediaLibrary />;

  const status = Array.isArray(query.status) ? query.status[0] : query.status;
  const allowedStatuses = module === "messages"
    ? ["new", "unread", "read", "replied", "archived"]
    : ["draft", "published", "archived"];
  return (
    <ResourceWorkspace
      resource={module as AdminResource}
      initialStatus={status && allowedStatuses.includes(status) ? status : ""}
    />
  );
}
