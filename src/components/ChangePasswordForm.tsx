"use client";

import { useActionState } from "react";
import { changePassword } from "@/app/actions/account";

export default function ChangePasswordForm() {
  const [state, action, pending] = useActionState(changePassword, undefined);
  return (
    <form action={action} className="box" style={{ maxWidth: 440 }}>
      <h2>Change password</h2>
      <div className="field"><label htmlFor="current">Current password</label><input className="input" id="current" name="current" type="password" autoComplete="current-password" required /></div>
      <div className="field"><label htmlFor="next">New password</label><input className="input" id="next" name="next" type="password" autoComplete="new-password" minLength={8} required /><span className="hint">At least 8 characters.</span></div>
      {state?.error ? <div className="alert err" role="alert">{state.error}</div> : null}
      {state?.values?.done ? <div className="alert ok" role="status">Password updated.</div> : null}
      <button className="btn primary" type="submit" disabled={pending}>{pending ? "Saving..." : "Update password"}</button>
    </form>
  );
}
