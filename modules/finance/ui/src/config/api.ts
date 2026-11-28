/**
 * Centralized API Configuration
 *
 * All API calls should import API_BASE_URL from this file instead of hardcoding URLs.
 * The URL can be configured via VITE_API_BASE_URL environment variable.
 */

// Jarvis CFO: inside Jarvis (vite --mode jarvis) the backend is reached
// through the Jarvis server at /finance-api, so it also works from a phone.
export const API_BASE_URL =
  import.meta.env.MODE === "jarvis"
    ? "/finance-api"
    : import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

export default API_BASE_URL;
