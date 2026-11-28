import { hasSession } from "@/lib/session";
import { LibraryLoadError, loadLibrary } from "@/lib/btl-library";

const headers = { "Cache-Control": "private, no-store" };

export async function GET() {
  if (!(await hasSession())) {
    return Response.json({ error: "Sign in to continue." }, { status: 401, headers });
  }
  try {
    return Response.json(await loadLibrary(), { headers });
  } catch (error) {
    const message = error instanceof LibraryLoadError ? error.message : "Couldn’t load cards.";
    console.error("Between the Lines could not load cards.", message);
    return Response.json({ error: message }, { status: 502, headers });
  }
}
