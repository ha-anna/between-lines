"use client";

import { useActionState, useState } from "react";
import { signIn } from "./actions";

export default function LoginPage() {
  const [state, action, pending] = useActionState(signIn, { error: "" });
  const [password, setPassword] = useState("");

  return (
    <div id="app">
      <main className="login">
        <div className="wordmark"><span className="mark" aria-hidden="true" />Between the Lines</div>
        <div className="welcome-copy">
          <h1 className="welcome-title">Welcome.</h1>
          <p className="hint">Review the Korean you’ve saved.</p>
        </div>
        <form action={action} className="flow">
          <label htmlFor="password" className="sr-only">App password</label>
          <input id="password" name="password" type="password" autoComplete="current-password"
            placeholder="App password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          {state.error && <p className="error" role="alert">{state.error}</p>}
          <button className="btn primary" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
        </form>
      </main>
    </div>
  );
}
