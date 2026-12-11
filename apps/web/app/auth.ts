import type { NextAuthOptions } from "next-auth";
import type { Adapter, AdapterUser } from "next-auth/adapters";
import GitHub from "next-auth/providers/github";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import { isAllowedGithubAccount } from "@health-agent/shared";
import { prisma } from "./lib/prisma";
import { generateIngestToken, hashToken } from "./lib/tokens";
import { ensureUserHasIngestToken } from "./lib/user-provisioning";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const resolvedSecret = process.env.NEXTAUTH_SECRET ?? process.env.AUTH_SECRET;
if (!resolvedSecret) {
  throw new Error("Missing required environment variable: NEXTAUTH_SECRET (or AUTH_SECRET)");
}

const githubClientId = requireEnv("GITHUB_CLIENT_ID");
const githubClientSecret = requireEnv("GITHUB_CLIENT_SECRET");

const baseAdapter = PrismaAdapter(prisma);
const adapter: Adapter = {
  ...baseAdapter,
  async createUser(data: AdapterUser) {
    const token = generateIngestToken();
    const hash = hashToken(token);
    const preview = token.slice(-6);
    const user = await prisma.user.create({
      data: {
        ...data,
        ingestTokenHash: hash,
        ingestTokenPreview: preview
      }
    });
    return user;
  }
};

export const authOptions: NextAuthOptions = {
  adapter,
  providers: [
    GitHub({
      clientId: githubClientId,
      clientSecret: githubClientSecret
    })
  ],
  secret: resolvedSecret,
  callbacks: {
    async signIn({ account }) {
      // Refuse any GitHub account that isn't allow-listed, before a user row exists.
      return isAllowedGithubAccount(
        account?.provider,
        account?.providerAccountId,
        process.env.ALLOWED_GITHUB_IDS
      );
    },
    async session({ session, user }) {
      if (!user) return session;
      // Also drop sessions made before the allow-list existed.
      const accounts = await prisma.account.findMany({
        where: { userId: user.id },
        select: { provider: true, providerAccountId: true }
      });
      const allowed = accounts.some((a: { provider: string; providerAccountId: string }) =>
        isAllowedGithubAccount(a.provider, a.providerAccountId, process.env.ALLOWED_GITHUB_IDS)
      );
      if (!allowed) return { ...session, user: undefined };
      if (session.user) {
        session.user.id = user.id;
      }
      return session;
    }
  },
  events: {
    async signIn({ user }) {
      if (!user?.id) return;
      await ensureUserHasIngestToken(user.id);
    }
  }
};
