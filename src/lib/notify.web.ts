// Prohlížeč neumí naplánovat upozornění dopředu, proto chodí jen do telefonů (notify.ts).
export async function ensurePermission(): Promise<boolean> {
  return false;
}

export async function syncNotifications(): Promise<number> {
  return 0;
}
