# Jindra Airways ✈

Soukromá cestovní aplikace pro Jirku a Drahu („malá velká cestovka“). iPhone i Android z jednoho kódu.

Návrh a rozhodnutí: [specifikace](https://claude.ai/artifact/Wj9YpU8ZmH2QjoTgxTXHDa) · [klikací prototyp](https://claude.ai/artifact/35yUMQ41NQXCs9dwjiMdWa)

## Co je hotové (základ MVP)

- Palubní deska: odpočet do odletu, další krok, varování na doklady, stav checklistu, dvoje hodiny (Praha a místní čas), věrnostní program
- Harmonogram cesty po dnech, položky „Ke kontrole“
- Sdílený checklist (odškrtává Jirka nebo Draha), přidávání položek, checklist domova
- Destinace: přepočet měny na koruny, zásuvky, nouzová čísla s voláním, zvyklosti, vstupní podmínky
- Tlačítko Pomoc: nouzové fráze přehrané nahlas v místním jazyce
- Doklady: jen platnost (žádné fotky), kontrola „pas platí 6 měsíců po návratu“
- Věrnostní program: úrovně podle km, odznaky
- Výpočet km vzdušnou čarou a kontrola dokladů s testy

Data jsou v databázi Supabase (projekt `jindra-airways`), oba telefony se synchronizují v reálném čase. Přihlašuje se jedním společným účtem (obrazovka Odbavení). Pro vývoj bez databáze: `EXPO_PUBLIC_DEMO=1 npx expo start`.

## Další kroky

1. Upozornění (odlet, check-in, doklady, léky v časovém posunu)
2. Ruční přidání cesty a letu z historie, databáze letišť
3. Kurzy ČNB a předpověď počasí
4. Zpracování přeposlaných rezervací (až bude domluvená adresa)
5. Instalace: Android jako soubor APK, iPhone přes Apple Developer účet a interní distribuci EAS

## Spuštění pro vývoj

```bash
npm install
npx expo start      # naskenujte QR kód aplikací Expo Go
npm test            # testy výpočtů
npm run typecheck   # kontrola typů
```

Struktura: obrazovky v `src/app/`, sdílený stav v `src/state/`, výpočty v `src/lib/`, barvy v `src/theme.ts`.
