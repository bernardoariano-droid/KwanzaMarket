import React, { useState } from 'react';
import {
  Database,
  Copy,
  Check,
  ExternalLink,
  RefreshCw,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import schemaSql from '../../supabase/schema.sql?raw';
import { SUPABASE_BASE_URL } from '../lib/supabase';

interface SupabaseSetupBannerProps {
  onRetryConnection: () => Promise<void>;
}

function getSqlEditorUrl(): string {
  try {
    const host = new URL(SUPABASE_BASE_URL).hostname;
    const projectRef = host.split('.')[0];
    if (projectRef) {
      return `https://supabase.com/dashboard/project/${projectRef}/sql/new`;
    }
  } catch {
    // fallback below
  }
  return 'https://supabase.com/dashboard';
}

const SUPABASE_SQL_EDITOR_URL = getSqlEditorUrl();

export function SupabaseSetupBanner({
  onRetryConnection,
}: SupabaseSetupBannerProps) {
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [retrying, setRetrying] = useState(false);

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(schemaSql);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setExpanded(true);
    }
  };

  const handleRetry = async () => {
    setRetrying(true);
    try {
      await onRetryConnection();
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div className="bg-amber-50 border-b border-amber-200 text-amber-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs sm:text-sm">
            <Database className="h-5 w-5 text-[#15803D] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-gray-900">
                Ligação Supabase pronta — execute o script SQL para ativar o banco de dados
              </p>
              <p className="text-xs text-amber-900/90 mt-0.5">
                O projeto Supabase ainda não possui as tabelas do Kwanza Market. Copie o SQL, cole no SQL Editor e clique em Run.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopySql}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#15803D] text-white text-xs font-bold hover:bg-[#166534] transition-colors"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  SQL Copiado
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copiar SQL
                </>
              )}
            </button>

            <a
              href={SUPABASE_SQL_EDITOR_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-amber-300 text-gray-900 text-xs font-bold hover:border-[#15803D] transition-colors"
            >
              <ExternalLink className="h-3.5 w-3.5 text-[#15803D]" />
              Abrir SQL Editor
            </a>

            <button
              type="button"
              onClick={handleRetry}
              disabled={retrying}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-gray-900 text-[#FACC15] text-xs font-bold hover:bg-gray-800 disabled:opacity-60 transition-colors"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${retrying ? 'animate-spin' : ''}`}
              />
              {retrying ? 'A verificar...' : 'Testar Ligação'}
            </button>

            <button
              type="button"
              onClick={() => setExpanded(!expanded)}
              className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-semibold text-amber-900 hover:underline"
            >
              {expanded ? (
                <>
                  Ocultar SQL <ChevronUp className="h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  Ver SQL <ChevronDown className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>
        </div>

        {expanded && (
          <div className="mt-3 bg-gray-900 text-emerald-100 rounded-xl p-4 border border-gray-800">
            <div className="flex items-center justify-between mb-2 text-[11px] text-gray-400">
              <span>supabase/schema.sql</span>
              <span>Cole no Supabase SQL Editor &gt; Run</span>
            </div>
            <pre className="text-[11px] leading-relaxed max-h-64 overflow-y-auto font-mono whitespace-pre-wrap break-all">
              {schemaSql}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
