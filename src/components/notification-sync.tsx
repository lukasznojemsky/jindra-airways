import { useEffect, useMemo } from 'react';
import { AppState } from 'react-native';
import { documentStatus } from '@/lib/documents';
import { guideFor } from '@/lib/guide';
import { syncNotifications } from '@/lib/notify';
import { remindersFor } from '@/lib/reminders';
import { useStore } from '@/state/store';

// Neviditelná součást: kdykoli se změní cesty, checklist, doklady nebo léky, přeplánuje upozornění.
// Léky se připomínají jen tomu, komu patří (podle volby "Kdo drží telefon").
export function NotificationSync() {
  const { trip, checklist, documents, meds, me, session, live } = useStore();
  const key = useMemo(
    () =>
      JSON.stringify({
        t: trip && [trip.id, trip.startDate, trip.endDate, trip.schedule.map((s) => [s.id, s.startsAt, s.checkinOpensAt])],
        open: checklist.filter((c) => !c.done).length,
        d: documents.map((d) => [d.id, d.validUntil]),
        m: meds.filter((m) => m.holder === me).map((m) => [m.id, m.timesHome, m.mode]),
      }),
    [trip, checklist, documents, meds, me],
  );

  useEffect(() => {
    if (live && !session) return;
    const run = () => {
      const months = guideFor(trip?.countryCode).passportMonths ?? 0;
      const reminders = remindersFor({
        now: new Date(),
        flights: (trip?.schedule ?? []).filter((s) => s.kind === 'flight').map((s) => ({ id: s.id, title: s.title, startsAt: s.startsAt, tz: s.tz, checkinOpensAt: s.checkinOpensAt })),
        trip,
        openChecklist: checklist.filter((c) => !c.done).length,
        documents: documents
          .filter((d) => documentStatus(d.validUntil, new Date()) !== 'expired')
          .map((d) => ({ id: d.id, kind: d.kind, owner: d.owner, validUntil: d.validUntil, monthsAfterReturn: d.kind === 'Pas' ? months : 0 })),
      });
      syncNotifications(reminders, meds.filter((m) => m.holder === me)).catch(() => {});
    };
    const t = setTimeout(run, 1500);
    // Po návratu do aplikace (třeba po přeletu do jiného pásma) přeplánovat léky.
    const sub = AppState.addEventListener('change', (s) => s === 'active' && run());
    return () => {
      clearTimeout(t);
      sub.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, live, session]);

  return null;
}
