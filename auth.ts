import crypto from "crypto";
import NextAuth, { type NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import prisma from "@/lib/prisma";

if (
  process.env.VERCEL === "1" &&
  (!process.env.NEXTAUTH_URL || process.env.NEXTAUTH_URL.includes("localhost"))
) {
  process.env.NEXTAUTH_URL = "https://dna-ai-tools-one.vercel.app";
}

const NEXTAUTH_SECRET =
  process.env.NEXTAUTH_SECRET ||
  (process.env.NODE_ENV !== "production"
    ? "dna-ai-local-dev-secret-change-in-env"
    : undefined);

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID ?? "";
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET ?? "";

export let lastErrorDetails = "";

function withTimeout<T>(promise: Promise<T>, ms = 2500): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error("Database timeout")), ms)
    ),
  ]);
}

async function syncGoogleUser(params: {
  email: string;
  name?: string | null;
  image?: string | null;
}) {
  const cleanEmail = params.email.trim().toLowerCase();
  const displayName =
    params.name?.trim() || cleanEmail.split("@")[0] || "Pengguna DNA AI";

  const existing = await withTimeout(
    prisma.user.findUnique({
      where: { email: cleanEmail },
      select: { id: true, name: true, image: true, emailVerified: true },
    })
  );

  if (existing) {
    if (
      !existing.emailVerified ||
      (!existing.image && params.image) ||
      (!existing.name && displayName)
    ) {
      await withTimeout(
        prisma.user.update({
          where: { id: existing.id },
          data: {
            emailVerified: existing.emailVerified ?? new Date(),
            name: existing.name || displayName,
            image: existing.image || params.image || null,
          },
        })
      );
    }
    return existing.id;
  }

  const created = await withTimeout(
    prisma.user.create({
      data: {
        email: cleanEmail,
        name: displayName,
        image: params.image || null,
        emailVerified: new Date(),
        password: `google-oauth:${crypto.randomUUID()}`,
      },
      select: { id: true },
    })
  );

  return created.id;
}

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: GOOGLE_CLIENT_ID,
      clientSecret: GOOGLE_CLIENT_SECRET,
      authorization: {
        params: {
          prompt: "select_account",
          access_type: "offline",
          response_type: "code",
        },
      },
    }),
  ],

  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },

  pages: {
    signIn: "/login",
    error: "/login",
  },

  logger: {
    error(code, metadata: any) {
      console.error("[NextAuth ERROR]", code, metadata);
      try {
        const innerErr = metadata?.error || metadata;
        const msg =
          innerErr?.message ||
          innerErr?.error_description ||
          innerErr?.error ||
          (typeof innerErr === "string" ? innerErr : JSON.stringify(innerErr));
        lastErrorDetails = `${code}: ${msg}`;
      } catch {
        lastErrorDetails = String(code);
      }
    },
    warn(code) {
      console.warn("[NextAuth WARN]", code);
    },
  },

  secret: NEXTAUTH_SECRET,

  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider !== "google") {
        return false;
      }

      const rawEmail =
        user?.email || (profile as { email?: string } | undefined)?.email || "";
      const email = rawEmail.trim().toLowerCase();
      const emailVerified = (profile as { email_verified?: boolean } | undefined)
        ?.email_verified;

      if (!email || emailVerified === false) {
        return false;
      }

      user.email = email;

      try {
        const dbUserId = await syncGoogleUser({
          email,
          name: user.name,
          image: user.image,
        });
        user.id = dbUserId;
        (user as { dbUserId?: string }).dbUserId = dbUserId;
      } catch (err) {
        console.warn("[NextAuth] Prisma sync skipped:", err);
      }

      return true;
    },

    async redirect({ url, baseUrl }) {
      if (url.startsWith("/")) {
        return `${baseUrl}${url}`;
      }
      try {
        const parsed = new URL(url);
        if (parsed.origin === baseUrl) {
          return url;
        }
      } catch {}
      return `${baseUrl}/ai-assistant`;
    },

    async jwt({ token, user, account, trigger, session }) {
      if (user) {
        const email = (user.email || (token.email as string) || "")
          .trim()
          .toLowerCase();
        let resolvedId =
          (user as { dbUserId?: string }).dbUserId ||
          user.id ||
          (token.sub as string) ||
          email;

        if (!((user as { dbUserId?: string }).dbUserId) && email) {
          try {
            const dbUser = await withTimeout(
              prisma.user.findUnique({
                where: { email },
                select: { id: true },
              }),
              1500
            );
            if (dbUser?.id) {
              resolvedId = dbUser.id;
            }
          } catch {}
        }

        token.id = resolvedId;
        token.email = email;
        token.name = user.name || email.split("@")[0] || "Pengguna";
        token.image = user.image || null;
        token.provider = account?.provider || "google";
      }

      if (trigger === "update" && session?.name) {
        token.name = session.name;
      }

      if (trigger === "update" && session?.image) {
        token.image = session.image;
      }

      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id =
          (token.id as string) ||
          (token.sub as string) ||
          (token.email as string) ||
          "user";
        session.user.name = (token.name as string) || "Pengguna";
        session.user.email = (token.email as string) || "";
        session.user.image = (token.image as string) || null;
      }

      return session;
    },
  },
};
