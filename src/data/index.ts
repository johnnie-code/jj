import { CloudAdapter } from './cloudAdapter'
import { DemoAdapter } from './demoAdapter'
import type { DataAdapter } from './adapter'
import { isSupabaseConfigured } from '@/lib/supabase'

export const adapter: DataAdapter = isSupabaseConfigured ? new CloudAdapter() : new DemoAdapter()
export * from './adapter'
