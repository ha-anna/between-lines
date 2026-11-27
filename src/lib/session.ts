import "server-only";

import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";

const COOKIE_NAME = "btl_session";
const SESSION_SECONDS = 60 * 60 * 24 * 7;

function sessionKey() {
  const secret = process.env.APP_SESSION_SECRET;

  if (!secret || !/^[a-f0-9]{64}$/i.test(secret)) {
    throw new Error("APP_SESSION_SECRET must be a 32-byte hex key.");
  }

  return Buffer.from(secret, "hex");
}

export async function createSession() {
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime(expiresAt)
    .sign(sessionKey());

  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
}

export async function hasSession() {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return false;

  const key = sessionKey();

  try {
    await jwtVerify(token, key, {
      algorithms: ["HS256"],
      requiredClaims: ["exp"],
    });
    return true;
  } catch {
    return false;
  }
}

export async function deleteSession() {
  (await cookies()).delete(COOKIE_NAME);
}
