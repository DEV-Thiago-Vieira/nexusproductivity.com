import { PrismaAdapter } from "@auth/prisma-adapter";
import NextAuth, { type DefaultSession } from "next-auth";
import type { Adapter } from "next-auth/adapters";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { createAuthorize, normalizeEmail } from "@/server/auth/credentials.ts";
import { missingPicture } from "@/server/auth/google-picture.ts";
import { db } from "@/server/db/client.ts";
import { verifyPassword } from "@/server/auth/password.ts";
import { userRepo } from "@/server/db/repos.ts";

declare module "next-auth" {
  interface Session {
    user: { id: string } & DefaultSession["user"];
  }
}

function adapter(): Adapter {
  const base = PrismaAdapter(db());
  return {
    ...base,
    createUser: (user) => base.createUser!({ ...user, email: normalizeEmail(user.email) }),
    getUserByEmail: (email) => base.getUserByEmail!(normalizeEmail(email)),
  };
}

export const { handlers, auth, signIn, signOut } = NextAuth(() => ({
  adapter: adapter(),
  session: { strategy: "jwt" },
  pages: { signIn: "/login", error: "/login" },
  providers: [
    Google,
    Credentials({
      credentials: { email: { type: "email" }, password: { type: "password" } },
      authorize: createAuthorize({ findByEmail: userRepo.findByEmail, verify: verifyPassword }),
    }),
  ],
  callbacks: {
    async jwt({ token, trigger, account, profile }) {
      if ((trigger === "signIn" || trigger === "signUp") && token.sub) {
        const picture = missingPicture(token.picture, account?.provider, profile);
        if (picture) {
          token.picture = picture;
          await db()
            .user.updateMany({ where: { id: token.sub, image: null }, data: { image: picture } })
            .catch(() => undefined);
        }
      }
      if (trigger === "update" && token.sub) {
        const user = await db().user.findUnique({ where: { id: token.sub }, select: { name: true, image: true } });
        token.name = user?.name ?? null;
        token.picture = user?.image ?? null;
      }
      return token;
    },
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
}));
