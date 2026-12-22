import { getAuth } from "@clerk/express";
import type { Request, Response } from "express";
import {
  findOrProvisionFromClerkUser,
  type WorkspaceAccount,
} from "../crud/workspace-accounts";

export async function requireWorkspaceAccount(
  req: Request,
  res: Response,
): Promise<WorkspaceAccount | null> {
  const userId = getAuth(req).userId;
  if (!userId) {
    res.status(401).json({ error: "Authentication required" });
    return null;
  }

  const account = await findOrProvisionFromClerkUser(userId);
  if (!account) {
    res.status(403).json({
      error: "Workspace access requires a verified email address.",
    });
    return null;
  }
  return account;
}

export function requireApproved(
  account: WorkspaceAccount,
  res: Response,
): boolean {
  if (account.role === "pending") {
    res.status(403).json({ error: "Your workspace account is awaiting approval." });
    return false;
  }
  return true;
}

/** The signed-in account's tutor id, or null once a response is sent. */
export async function ownTutorId(req: Request, res: Response): Promise<number | null> {
  const account = await requireWorkspaceAccount(req, res);
  if (!account || !requireApproved(account, res)) return null;
  if (!account.tutorId) {
    res.status(403).json({ error: "A tutor profile must be assigned first." });
    return null;
  }
  return account.tutorId;
}

export function requireOwner(
  account: WorkspaceAccount,
  res: Response,
): boolean {
  if (account.role !== "owner") {
    res.status(403).json({ error: "Owner access required." });
    return false;
  }
  return true;
}

export function canEdit(account: WorkspaceAccount, tutorId: number) {
  return account.role === "owner" || account.tutorId === tutorId;
}