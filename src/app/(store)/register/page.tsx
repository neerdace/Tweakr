import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { register } from "@/app/actions/auth";
import AuthForm from "@/components/AuthForm";
import { getUser, safeNext } from "@/lib/auth";

export const metadata: Metadata = { title: "Create an account" };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await getUser()) redirect(next);
  return (
    <main className="page"><div className="wrap">
      <p className="eyebrow">Account</p>
      <h1>Create an account</h1>
      <AuthForm mode="register" action={register} next={next} />
      
    </div></main>
  );
}
