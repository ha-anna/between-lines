import { Suspense } from "react";
import { redirect } from "next/navigation";
import { hasSession } from "@/lib/session";
import BetweenTheLines from "./between-the-lines";

export default function HomePage() {
  return (
    <Suspense fallback={<div id="app"><main>Opening…</main></div>}>
      <PrivateApp />
    </Suspense>
  );
}

async function PrivateApp() {
  if (!(await hasSession())) redirect("/login");
  return <BetweenTheLines />;
}
