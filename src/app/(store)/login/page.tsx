import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { login } from "@/app/actions/auth";
import AuthForm from "@/components/AuthForm";
import { getUser, safeNext } from "@/lib/auth";

export const metadata: Metadata = { title: "Log in" };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await getUser()) redirect(next);
  return (
    <main className="page"><div className="wrap">
      <p className="eyebrow">Account</p>
      <h1>Log in</h1>
      <AuthForm mode="login" action={login} next={next} />
      {process.env.NODE_ENV !== "production" ? <p className="hint" style={{ marginTop: 14 }}>Demo logins after seeding: customer@shop.local / customer12345 &middot; admin@shop.local / admin12345</p> : null}
    </div></main>
  );
}
