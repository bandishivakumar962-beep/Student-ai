import fs from 'fs';
import path from 'path';
import type { SystemConfigStatus } from '@/types/campus';

const DATA_DIR = path.join(process.cwd(), '.campusmate-data');
const RUNTIME_CONFIG_PATH = path.join(DATA_DIR, 'runtime-config.json');

export interface RuntimeSecrets {
  aiProvider?: 'openai' | 'gemini' | 'custom';
  openaiApiKey?: string;
  openaiModel?: string;
  geminiApiKey?: string;
  aiBaseUrl?: string;
  paymentProvider?: 'none' | 'stripe' | 'razorpay';
}

export function readRuntimeConfig(): RuntimeSecrets {
  try {
    if (fs.existsSync(RUNTIME_CONFIG_PATH)) {
      const raw = fs.readFileSync(RUNTIME_CONFIG_PATH, 'utf-8');
      return JSON.parse(raw) as RuntimeSecrets;
    }
  } catch {
    // Ignore parse/fs errors and fall back to env
  }
  return {};
}

export function writeRuntimeConfig(update: RuntimeSecrets): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const current = readRuntimeConfig();
  const merged = { ...current, ...update };
  fs.writeFileSync(RUNTIME_CONFIG_PATH, JSON.stringify(merged, null, 2), 'utf-8');
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  return Boolean(
    url &&
      anon &&
      !url.includes('your-project-ref') &&
      !anon.includes('your-supabase-anon-key')
  );
}

export function isSupabaseServiceConfigured(): boolean {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return Boolean(isSupabaseConfigured() && key && !key.includes('your-supabase-service-role-key'));
}

export function getEffectiveAIConfig() {
  const runtime = readRuntimeConfig();
  const provider = (runtime.aiProvider || process.env.AI_PROVIDER || 'openai') as
    | 'openai'
    | 'gemini'
    | 'custom';
  const openaiKey = runtime.openaiApiKey || process.env.OPENAI_API_KEY || '';
  const geminiKey = runtime.geminiApiKey || process.env.GEMINI_API_KEY || '';
  const model = runtime.openaiModel || process.env.OPENAI_MODEL || 'gpt-4o-mini';
  const baseUrl = runtime.aiBaseUrl || process.env.AI_BASE_URL || 'https://api.openai.com/v1';

  const hasValidOpenAI = Boolean(openaiKey && !openaiKey.includes('your-openai-api-key'));
  const hasValidGemini = Boolean(geminiKey && geminiKey.length > 10);

  return {
    provider,
    openaiKey: hasValidOpenAI ? openaiKey : '',
    geminiKey: hasValidGemini ? geminiKey : '',
    model,
    baseUrl,
    aiConfigured:
      (provider === 'openai' && hasValidOpenAI) ||
      (provider === 'gemini' && hasValidGemini) ||
      (provider === 'custom' && hasValidOpenAI && Boolean(baseUrl)),
  };
}

export function getSystemConfigStatus(): SystemConfigStatus {
  const supabaseOk = isSupabaseConfigured();
  const ai = getEffectiveAIConfig();
  const runtime = readRuntimeConfig();
  const paymentProvider = runtime.paymentProvider || process.env.PAYMENT_PROVIDER || 'none';
  const paymentConfigured =
    paymentProvider !== 'none' &&
    Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY.length > 10);

  return {
    supabaseConfigured: supabaseOk,
    supabaseServiceConfigured: isSupabaseServiceConfigured(),
    aiProvider: ai.aiConfigured ? ai.provider : 'local-rag',
    aiConfigured: ai.aiConfigured,
    paymentProvider,
    paymentConfigured,
    demoMode: !supabaseOk,
  };
}

export function getSessionSecret(): string {
  return (
    process.env.CAMPUSMATE_SESSION_SECRET ||
    'campusmate-dev-secret-key-please-set-in-env-local-2026'
  );
}
