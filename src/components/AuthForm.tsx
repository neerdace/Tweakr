"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { FormState } from "@/app/actions/auth";

type Props = {
  mode: "login" | "register";
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  next: string;
};

export default function AuthForm({ mode, action, next }: Props) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const register = mode === "register";
  const nextQ = next && next !== "/account" ? `?next=${encodeURIComponent(next)}` : "";
  return (
    <form action={formAction} className="form-card">
      <input type="hidden" name="next" value={next} />
      {register ? (
        <div className="field"><label htmlFor="name">Name</label><input className="input" id="name" name="name" autoComplete="name" required minLength={2} defaultValue={state?.values?.name as string | undefined} /></div>
      ) : null}
      <div className="field"><label htmlFor="email">Email</label><input className="input" id="email" name="email" type="email" autoComplete="email" required defaultValue={state?.values?.email as string | undefined} /></div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input className="input" id="password" name="password" type="password" autoComplete={register ? "new-password" : "current-password"} required minLength={register ? 8 : 1} />
        {register ? <span className="hint">At least 8 characters.</span> : null}
      </div>
      {state?.error ? <div className="alert err" role="alert">{state.error}</div> : null}
      <button className="btn primary" type="submit" disabled={pending}>
        {pending ? "Please wait..." : register ? "Create account" : "Log in"}
      </button>
      <p className="hint">
        {register ? (<>Already have an account? <Link href={`/login${nextQ}`}>Log in</Link></>) : (<>New here? <Link href={`/register${nextQ}`}>Create an account</Link></>)}
      </p>
    </form>
  );
}
