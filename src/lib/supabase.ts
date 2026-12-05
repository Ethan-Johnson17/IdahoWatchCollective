import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

/**
 * Without Supabase keys the app runs in demo mode with sample data, so the
 * design can be reviewed before the accounts exist. Nothing is saved.
 */
export const isDemo = !url || !anonKey;

export const supabase = createClient(url || 'http://demo.invalid', anonKey || 'demo', {
  auth: {
    storage: Platform.OS === 'web' ? undefined : AsyncStorage,
    autoRefreshToken: !isDemo,
    persistSession: !isDemo,
    detectSessionInUrl: Platform.OS === 'web',
    // Implicit so invite links (sent by Supabase's admin API) and sign-in links
    // work even when opened on a different device from the one that asked.
    flowType: 'implicit',
  },
});
