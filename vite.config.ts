import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, '.', '');
  const rawSupabaseUrl = (
    env.VITE_SUPABASE_URL ||
    env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    ''
  )
    .trim()
    .replace(/^["'`]+|["'`]+$/g, '');
  let supabaseOrigin = '';
  if (rawSupabaseUrl) {
    try {
      const withProto = /^https?:\/\//i.test(rawSupabaseUrl)
        ? rawSupabaseUrl
        : `https://${rawSupabaseUrl}`;
      supabaseOrigin = new URL(withProto).origin;
    } catch {
      supabaseOrigin = rawSupabaseUrl
        .replace(/\/(rest|auth|storage|functions)\/v1.*$/i, '')
        .replace(/\/+$/, '');
    }
  }
  const supabaseProxyConfig = supabaseOrigin
    ? {
        '/api/supabase': {
          target: supabaseOrigin,
          changeOrigin: true,
          secure: true,
          rewrite: (reqPath: string) => reqPath.replace(/^\/api\/supabase/, ''),
        },
      }
    : undefined;

  return {
    plugins: [
      react(), 
      tailwindcss(),
      VitePWA({
        selfDestroying: true,
        includeAssets: ['icon.svg'],
        manifest: {
          name: 'Kwanza Market',
          short_name: 'Kwanza Market',
          description: 'O seu mercado digital em Angola',
          theme_color: '#15803D',
          background_color: '#F4F7F5',
          display: 'standalone',
          icons: [
            {
              src: '/icon.svg',
              sizes: '192x192 512x512',
              type: 'image/svg+xml',
              purpose: 'any maskable'
            }
          ]
        }
      })
    ],
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'lucide-react',
        'motion/react',
        '@supabase/supabase-js',
      ],
    },
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY || ''),
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(
        env.VITE_SUPABASE_URL || env.SUPABASE_URL || ''
      ),
      'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify(
        env.VITE_SUPABASE_ANON_KEY ||
          env.VITE_SUPABASE_PUBLISHABLE_KEY ||
          env.SUPABASE_ANON_KEY ||
          ''
      ),
    },
    build: {
      chunkSizeWarningLimit: 1200,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules') && id.includes('@supabase')) {
              return 'supabase';
            }
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      proxy: supabaseProxyConfig,
    },
    preview: {
      proxy: supabaseProxyConfig,
    },
  };
});
