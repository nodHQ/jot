import { defineConfig } from "@neon/config/v1";

// Authentication is handled by the Jot API; uploaded assets use the public bucket.
export default defineConfig({
  auth: false,
  buckets: {
    jot: { access: "public_read" },
  },
});
