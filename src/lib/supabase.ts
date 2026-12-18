import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Projekt Supabase "jindra-airways". Publishable klíč je veřejný a určený přímo do aplikace,
// data chrání pravidla RLS v databázi (supabase/schema.sql). Tajný klíč sem nikdy nepatří.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? 'https://tzwtrhnlnqgszglhzotq.supabase.co';
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? 'sb_publishable_CPSDMDjdxGGZs6BLozGVtw_vQXSIkPh';

// EXPO_PUBLIC_DEMO=1 spustí aplikaci jen s ukázkovými daty, bez přihlášení.
export const isDemo = process.env.EXPO_PUBLIC_DEMO === '1';

export const supabase: SupabaseClient | null = isDemo
  ? null
  : createClient(url, key, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
