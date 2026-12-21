import type { SupabaseClient } from "@supabase/supabase-js";
export function mount(opts: {
  supabase: SupabaseClient; inboundAddress: string; whatsappNumber?: string; messengerPage?: string; telegramBot?: string; operatorName?: string;
  turnstileKey?: string; supabaseUrl?: string; supabaseKey?: string;
  appEl: HTMLElement; fabEl: HTMLElement; toastEl: HTMLElement; todayStickyEl: HTMLElement;
}): () => void;
