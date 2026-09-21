import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { afterFailedAttempt, isLocked } from "@/lib/loginLockout";
import { sessionStillValid } from "@/lib/sessionVersion";

class AccountLockedError extends CredentialsSignin {
  code = "account_locked";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  providers: [
    Credentials({
      credentials: {
        email: {},
        password: {},
      },
      async authorize(credentials) {
        const email = credentials?.email;
        const password = credentials?.password;
        if (typeof email !== "string" || typeof password !== "string") {
          return null;
        }

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user || !user.passwordHash) {
          return null;
        }

        const now = new Date();
        if (isLocked(user, now)) {
          throw new AccountLockedError();
        }

        const passwordMatches = await bcrypt.compare(password, user.passwordHash);
        if (!passwordMatches) {
          const { locked: shouldLock, ...lockState } = afterFailedAttempt(user, now);

          await prisma.user.update({ where: { id: user.id }, data: lockState });

          if (shouldLock) {
            throw new AccountLockedError();
          }
          return null;
        }

        if (user.failedLoginAttempts > 0 || user.lockedUntil) {
          await prisma.user.update({
            where: { id: user.id },
            data: { failedLoginAttempts: 0, lockedUntil: null },
          });
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          sessionVersion: user.sessionVersion,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id as string;
        token.role = user.role;
        token.sv = user.sessionVersion ?? 0;
        return token;
      }
      if (!token.id) return token;

      // En cada uso de la sesión se confirma con la base que sigue valiendo (no cambió la
      // contraseña, la cuenta existe) y se refresca el rol. Devolver null cierra la sesión.
      try {
        const account = await prisma.user.findUnique({
          where: { id: token.id },
          select: { sessionVersion: true, role: true },
        });
        if (!sessionStillValid(token.sv, account?.sessionVersion)) return null;
        if (account) token.role = account.role;
      } catch (err) {
        // Si la base no responde, no se cierran todas las sesiones: las páginas que la necesiten fallarán solas.
        console.error("[auth:jwt]", err);
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.id;
      session.user.role = token.role;
      return session;
    },
  },
});
