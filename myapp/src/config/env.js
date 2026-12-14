/**
 * Centralized frontend environment configuration loaded from myapp/.env
 * Vite exposes variables prefixed with VITE_ via import.meta.env.
 */
export const env = {
  apiUrl: import.meta.env.VITE_API_URL || '/api',
  appName: import.meta.env.VITE_APP_NAME || 'NexusAdmin',
};

export default env;
