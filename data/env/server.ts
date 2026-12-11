import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
  emptyStringAsUndefined: true,
  server: {
    DATABASE_URL: z.string().url(),
    CLERK_SECRET_KEY: z.string(),
    WORKER_URL: z.string().url().optional(),
    WORKER_SECRET: z.string().min(16).optional(),
  },
  experimental__runtimeEnv: process.env,
});
