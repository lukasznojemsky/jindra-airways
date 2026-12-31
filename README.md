# Jindra Airways ✈

Soukromá cestovní aplikace pro Jirku a Drahu („malá velká cestovka“). iPhone, Android i web pro počítač z jednoho kódu.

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

## Přidáno ve 2. kole

- Zakládání cest (cílové letiště, typ dovolené, termín) a ruční přidávání letů, hotelů a transferů do harmonogramu (časy místní)
- Databáze 3 244 letišť s pravidelnými lety, hledání česky i bez háčků (`src/data`, generuje `tools/gen_places.py`)
- Checklist se sám připraví podle typu dovolené a země, checklist domova zvlášť s opětovným odškrtnutím
- Upozornění v telefonu: den a 3 h před odletem, otevření check-inu, týden před cestou při nehotovém checklistu, měsíc před koncem platnosti dokladu, léky
- Léky v časovém posunu (podle místních hodin, nebo držet pražský čas), připomínky jen na telefonu toho, komu lék patří
- Destinace podle cílové země: kurz ČNB, předpověď počasí (Open-Meteo), zásuvky, nouzová čísla, zvyklosti, vstupní podmínky s odkazem na MZV
- Nouzové fráze v 15 jazycích podle země
- Historie letů: zadání odkud–kam, km se dopočítají, odznaky, razítka zemí, roční vysvědčení, doplnění letů z proběhlých cest
- Doklady a kontakty: přidávání, úpravy, mazání
- Tlačítko „Přistáli jsme“ během cesty (WhatsApp nebo SMS)
- Úprava databáze: `supabase/migrations/002_dalsi_funkce.sql`

Data jsou v databázi Supabase (projekt `jindra-airways`), oba telefony se synchronizují v reálném čase. Přihlašuje se jedním společným účtem (obrazovka Odbavení). Pro vývoj bez databáze: `EXPO_PUBLIC_DEMO=1 npx expo start`.

## Další kroky

1. Zpracování přeposlaných rezervací (až bude domluvená adresa)
2. Instalace: Android jako soubor APK, iPhone přes Apple Developer účet a interní distribuci EAS

## Spuštění pro vývoj

```bash
npm install
npx expo start      # naskenujte QR kód aplikací Expo Go
npm test            # testy výpočtů
npm run typecheck   # kontrola typů
```

## Verze pro počítač (web)

Stejný účet a stejná data jako v telefonech, změny se propisují hned. Od šířky okna 900 px má postranní menu a dva sloupce, v užším okně vypadá jako mobilní aplikace. V Chromu a Edge jde nainstalovat jako program (ikona v adresním řádku).

```bash
npm run web          # vývoj v prohlížeči
npm run build:web    # hotový web do složky dist
npx eas-cli deploy   # zkušební adresa na Expo Hosting, s --prod ostrá
```

Upozornění a focení rezervací zůstávají jen v telefonech, na počítači se rezervace vybírá nebo přetahuje jako soubor.

Struktura: obrazovky v `src/app/`, sdílený stav v `src/state/`, výpočty v `src/lib/`, barvy v `src/theme.ts`.
