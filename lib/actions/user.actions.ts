"use server";

import { createAdminClient, createSessionClient } from "@/lib/appwrite";
import { appwriteConfig } from "@/lib/appwrite/config";
import { Query, ID } from "node-appwrite";
import { parseStringify } from "@/lib/utils";
import { cookies } from "next/headers";
import { avatarPlaceholderUrl } from "@/constants";
import { redirect } from "next/navigation";

/** -------------------------------
 * Get user document by email
 * -------------------------------
 */
const getUserByEmail = async (email: string) => {
  const { databases } = await createAdminClient();

  const result = await databases.listDocuments(
    appwriteConfig.databaseId,
    appwriteConfig.usersCollectionId,
    [Query.equal("email", [email])]
  );

  return result.total > 0 ? result.documents[0] : null;
};

/** -------------------------------
 * Centralized error handler
 * -------------------------------
 */
const handleError = (error: unknown, message: string) => {
  console.error(error, message);
  throw error;
};

/** -------------------------------
 * Send OTP via email
 * -------------------------------
 */
export const sendEmailOTP = async ({ email }: { email: string }) => {
  const { account } = await createAdminClient();

  try {
    const session = await account.createEmailToken(ID.unique(), email);

    return session.userId;
  } catch (error) {
    handleError(error, "Failed to send email OTP");
  }
};

/** -------------------------------
 * Create a new account (Sign-Up)
 * -------------------------------
 */
export const createAccount = async ({
  fullName,
  email,
}: {
  fullName: string;
  email: string;
}) => {
  const existingUser = await getUserByEmail(email);

  const accountId = await sendEmailOTP({ email });
  if (!accountId) throw new Error("Failed to send an OTP");

  if (!existingUser) {
    const { databases } = await createAdminClient();

    await databases.createDocument(
      appwriteConfig.databaseId,
      appwriteConfig.usersCollectionId,
      ID.unique(),
      {
        userId: accountId,
        fullName,
        email,
        avatar: avatarPlaceholderUrl,
      }
    );
  }

  return parseStringify({ accountId });
};

/** -------------------------------
 * Verify OTP
 * -------------------------------
 */
export const verifySecret = async ({
  userId,
  secret,
}: {
  userId: string;
  secret: string;
}) => {
  try {
    const { account } = await createAdminClient();

    const session = await account.createSession(userId, secret);

    // Store session in cookie
    (await cookies()).set("appwrite-session", session.secret, {
      path: "/",
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
    });

    return { success: true, sessionId: session.$id };
  } catch (error) {
    console.error("Failed to verify OTP", error);
    return { success: false };
  }
};

/** -------------------------------
 * Get current logged-in user
 * -------------------------------
 */
export const getCurrentUser = async () => {
  try {
    const { databases, account } = await createSessionClient();

    const authUser = await account.get();

    const user = await databases.listDocuments(
      appwriteConfig.databaseId,
      appwriteConfig.usersCollectionId,
      [Query.equal("userId", authUser.$id)]
    );

    if (user.total <= 0) return null;

    return parseStringify(user.documents[0]);
  } catch (error) {
    console.error(error);
  }
};

/** -------------------------------
 * Sign out user
 * -------------------------------
 */
export const signOutUser = async () => {
  const { account } = await createSessionClient();

  try {
    await account.deleteSession("current");
    (await cookies()).delete("appwrite-session");
  } catch (error) {
    handleError(error, "Failed to sign out user");
  } finally {
    redirect("/sign-in");
  }
};

/** -------------------------------
 * Sign in user (send OTP)
 * -------------------------------
 */
export const signInUser = async ({ email }: { email: string }) => {
  try {
    const existingUser = await getUserByEmail(email);

    if (existingUser) {
      const accountId = await sendEmailOTP({ email });
      return parseStringify({ accountId });
    }

    return parseStringify({ accountId: null, error: "User not found" });
  } catch (error) {
    handleError(error, "Failed to sign in user");
  }
};
