import { invoke, isTauri } from '@tauri-apps/api/core';
import { validateEvent, type UserEvent } from './events';
import { defaultSettings, validateSettings, type Settings } from './settings';
export interface AppData { version: 1; settings: Settings; events: UserEvent[] }
const key = 'luach-plus-v1';
// Older backups and saved settings use the previous prefix for custom methods.
function normalizeMethodId(method: string): string {
  return typeof method === 'string' ? method.replace(/^itim(?=[A-Z])/, 'custom') : method;
}
export function validateData(input: unknown): AppData {
  const d = input as AppData;
  if (!d || d.version !== 1 || !Array.isArray(d.events) || d.events.length > 10000) throw new Error('Invalid Luach+ backup');
  const settings = d.settings;
  const normalized = Array.isArray(settings?.zmanMethods) ? {
    ...settings,
    zmanMethods: settings.zmanMethods.map(normalizeMethodId),
    endMethod: normalizeMethodId(settings.endMethod),
    fastStartMethod: normalizeMethodId(settings.fastStartMethod),
    fastEndMethod: normalizeMethodId(settings.fastEndMethod),
  } : settings;
  validateSettings(normalized);
  d.events.forEach(validateEvent);
  if (new Set(d.events.map(e => e.id)).size !== d.events.length) throw new Error('Duplicate event identifiers');
  return { ...d, settings: normalized };
}
export async function loadData(): Promise<AppData> {
  const raw = isTauri() ? await invoke<string | null>('load_data') : localStorage.getItem(key);
  return raw ? validateData(JSON.parse(raw)) : { version: 1, settings: defaultSettings(), events: [] };
}
export async function saveData(data: AppData): Promise<void> {
  const raw = JSON.stringify(validateData(data));
  if (isTauri()) await invoke('save_data', { data: raw });
  else localStorage.setItem(key, raw);
}
