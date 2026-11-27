import { hasSession } from "@/lib/session";
import { loadLibrary } from "@/lib/btl-library";

const headers = { "Cache-Control": "private, no-store" };

export async function GET() {
  if (!(await hasSession())) {
    return Response.json({ error: "Sign in to continue." }, { status: 401, headers });
  }
  try {
    return Response.json(await loadLibrary(), { headers });
  } catch (error) {
    // Provider errors may contain request URLs. Keep them out of responses and logs.
    console.error("Between the Lines could not load cards.", error instanceof Error ? error.name : "");
    return Response.json({ error: "Couldn’t load cards." }, { status: 502, headers });
  }
}
