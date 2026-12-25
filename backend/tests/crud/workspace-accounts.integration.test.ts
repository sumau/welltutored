import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test, { after, before } from "node:test";
import { clerkClient } from "@clerk/express";
import { like } from "drizzle-orm";
import { db, pool } from "../../src/core/db";
import { findOrProvisionFromClerkUser } from "../../src/crud/workspace-accounts";
import { workspaceAccountsTable } from "../../src/models";

const runId = randomUUID().replaceAll("-", "").slice(0, 12);
const ownerEmail = `owner-${runId}@example.test`;

const clerkUsersPrototype = Object.getPrototypeOf(clerkClient.users) as {
  getUser: typeof clerkClient.users.getUser;
};
const originalGetUser = clerkUsersPrototype.getUser;

/** Signs in for the first time as a new Clerk user with this verified email. */
function firstSignIn(email: string) {
  const userId = `accounts-${randomUUID()}-${runId}`;
  clerkUsersPrototype.getUser = (async () => ({
    id: userId,
    firstName: "New",
    lastName: "User",
    primaryEmailAddressId: "primary",
    emailAddresses: [
      { id: "primary", emailAddress: email, verification: { status: "verified" } },
    ],
  })) as unknown as typeof originalGetUser;
  return findOrProvisionFromClerkUser(userId);
}

before(async () => {
  await db.insert(workspaceAccountsTable).values({
    clerkUserId: `accounts-owner-${runId}`,
    email: ownerEmail,
    displayName: "Accounts Owner",
    role: "owner",
  });
});

after(async () => {
  clerkUsersPrototype.getUser = originalGetUser;
  await db
    .delete(workspaceAccountsTable)
    .where(like(workspaceAccountsTable.clerkUserId, `accounts-%-${runId}`));
  await pool.end();
});

test("a new sign-in gets the account with the same email, whatever its case", async () => {
  const account = await firstSignIn(ownerEmail.toUpperCase());
  assert.equal(account?.email, ownerEmail);
  assert.equal(account?.role, "owner");
});

for (const email of [`_wner-${runId}@example.test`, `%-${runId}@example.test`]) {
  test(`${email[0]} in an email matches only itself`, async () => {
    const account = await firstSignIn(email);
    assert.equal(account?.email, email);
    assert.equal(account?.role, "pending");
  });
}
