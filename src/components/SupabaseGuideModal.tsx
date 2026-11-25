import React, { useState } from 'react';
import { Check, Copy, Database } from 'lucide-react';
import migrationSql from '../../supabase/migrations/001_taskflow_schema.sql?raw';
import { DEFAULT_SUPABASE_URL, SUPABASE_PROJECT_REF } from '../lib/supabase';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';

interface SupabaseGuideModalProps {
  open: boolean;
  onClose: () => void;
  isSupabaseMode: boolean;
}

export function SupabaseGuideModal({
  open,
  onClose,
  isSupabaseMode,
}: SupabaseGuideModalProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(migrationSql);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Supabase Backend Setup"
      subtitle={
        isSupabaseMode
          ? `Connected to ${DEFAULT_SUPABASE_URL}`
          : `Target project: ${SUPABASE_PROJECT_REF} (running local preview until anon key is set)`
      }
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4 text-sm text-[#17191F] dark:text-[#F4F5F7]">
        <div className="flex items-start gap-3 rounded-lg border border-[#E9EBF0] dark:border-[#272B36] bg-[#F7F8FA] dark:bg-[#14171D] p-3.5">
          <Database className="h-4 w-4 text-[#6C63FF] dark:text-[#9385FF] mt-0.5 shrink-0" />
          <p className="text-xs text-[#858B98] dark:text-[#9298A5] leading-relaxed">
            {isSupabaseMode
              ? `Supabase Auth, PostgreSQL RLS, and Realtime are active against ${DEFAULT_SUPABASE_URL}.`
              : `Your Supabase project URL (${DEFAULT_SUPABASE_URL}) is already configured. Add your project's public anon key as VITE_SUPABASE_ANON_KEY in AI Studio Secrets (or .env) and run the SQL migration below in your Supabase SQL Editor.`}
          </p>
        </div>

        <ol className="list-decimal list-inside space-y-2 text-xs text-[#858B98] dark:text-[#9298A5]">
          <li>
            Open the <span className="font-medium text-[#17191F] dark:text-[#F4F5F7]">SQL Editor</span> in Supabase project <code className="font-mono-tabular text-[#6C63FF] dark:text-[#9385FF]">{SUPABASE_PROJECT_REF}</code> and run the full migration below.
          </li>
          <li>
            In Supabase <span className="font-medium text-[#17191F] dark:text-[#F4F5F7]">Project Settings → API</span>, copy your <code className="font-mono-tabular">anon public</code> key.
          </li>
          <li>
            Add <code className="font-mono-tabular">VITE_SUPABASE_ANON_KEY</code> (and optionally <code className="font-mono-tabular">VITE_SUPABASE_URL</code>) in AI Studio <span className="font-medium text-[#17191F] dark:text-[#F4F5F7]">Secrets</span>, or in GitHub Actions secrets for deployment.
          </li>
        </ol>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-medium text-[#858B98] dark:text-[#9298A5]">
              Full Schema, Triggers, RLS &amp; Realtime SQL
            </span>
            <Button type="button" variant="secondary" size="sm" onClick={handleCopy}>
              {copied ? <Check className="h-3.5 w-3.5 text-[#25B47E]" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy Full SQL'}
            </Button>
          </div>
          <pre className="p-3.5 rounded-lg bg-[#111318] text-[#F4F5F7] text-[11px] font-mono-tabular overflow-x-auto max-h-56 border border-[#272B36]">
            {migrationSql}
          </pre>
        </div>

        <div className="flex justify-end pt-2">
          <Button type="button" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </Modal>
  );
}
