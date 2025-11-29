
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Load env file based on `mode` in the current working directory.
  // Set the third parameter to '' to load all env regardless of the `VITE_` prefix.
  const env = loadEnv(mode, process.cwd(), '');
  
  // Fallback to VITE_API_KEY if the user named it that way, common in React apps
  const apiKey = env.API_KEY || env.VITE_API_KEY;

  return {
    plugins: [react()],
    define: {
      // Polyfill process.env for the @google/genai SDK usage
      // This replaces `process.env.API_KEY` in the source code with the string value of the key
      'process.env.API_KEY': JSON.stringify(apiKey)
    }
  };
});
