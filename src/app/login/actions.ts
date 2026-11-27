"use server";

import { compare } from "bcryptjs";
import { redirect } from "next/navigation";
import { createSession, deleteSession } from "@/lib/session";

export async function signIn(
  _previousState: { error: string },
  formData: FormData,
) {
  const password = formData.get("password");
  const encodedHash = process.env.APP_PASSWORD_HASH_B64;

  if (!encodedHash) throw new Error("APP_PASSWORD_HASH_B64 is missing.");

  const hash = Buffer.from(encodedHash, "base64").toString("utf8");

  if (
    typeof password !== "string" ||
    !password ||
    Buffer.byteLength(password, "utf8") > 72 ||
    !(await compare(password, hash))
  ) {
    return { error: "Incorrect password." };
  }

  await createSession();
  redirect("/");
}

export async function signOut() {
  await deleteSession();
  redirect("/login");
}
