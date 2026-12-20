import { Request } from "express";
import { Group } from "../../models/group.model";

export function authenticatedEmail(req: Request) {
  const authUser = (req as any).user?.user;
  const primaryEmail =
    authUser?.emailAddresses?.find(
      (item: any) => item.id === authUser.primaryEmailAddressId,
    ) || authUser?.emailAddresses?.[0];
  return (
    primaryEmail?.emailAddress ||
    authUser?.primaryEmailAddress?.emailAddress ||
    ""
  ).toLowerCase();
}

export async function canAccessGroup(req: Request, groupId: string) {
  const group = await Group.findById(groupId);
  if (!group) return null;

  const userId = (req as any).user?.userId;
  const isAdmin =
    group.createdBy?.userId === userId ||
    (group as any).admins?.some((admin: any) => admin.userId === userId);
  const hasAccess = (group.access || []).some(
    (accessEmail: string) => accessEmail.toLowerCase() === authenticatedEmail(req),
  );

  return isAdmin || hasAccess ? group : null;
}
