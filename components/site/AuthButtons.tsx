"use client";

import { UserButton } from "@clerk/nextjs";

/** Dashboard is protected by proxy.ts, so the user is always signed in here. */
export default function AuthButtons() {
  return <UserButton />;
}
