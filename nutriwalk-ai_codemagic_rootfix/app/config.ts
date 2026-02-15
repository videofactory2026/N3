/**
 * Runtime/build-time config.
 *
 * For production, set:
 *   EXPO_PUBLIC_API_BASE_URL=https://api.yourdomain.com
 *
 * For Android emulator local dev:
 *   EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:8787
 */
export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL || "http://10.0.2.2:8787";

/**
 * In the starter backend auth middleware, Bearer token is treated as userId.
 * Replace with real JWT auth before app-store release.
 */
export const DEMO_TOKEN = process.env.EXPO_PUBLIC_DEMO_TOKEN || "demo-user";
