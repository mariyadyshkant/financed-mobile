# Scaffold Expo + MVP (Dashboard + Transazioni)

Parte 2 del piano app mobile (Parte 1, il backend hosted, è nel repo
`finance-hub-desktop-app`: vedi `.specs/plans/feature-mobile-backend-auth.md`
lì). Repo nuovo e separato, come deciso esplicitamente dall'utente — non un
subfolder del repo desktop.

## Cosa ho fatto

1. Scaffold `create-expo-app` (TypeScript, Expo Router, template default).
   Rimossi i file demo del template (tab explore, animated-icon, app-tabs,
   ecc.) — non servono per FinanceD.
2. **`src/api.ts`**: client di connessione. `getConnection()`/
   `saveConnection()`/`clearConnection()` leggono/scrivono URL+token con
   `expo-secure-store` (mai hardcoded nel bundle — stesso principio già
   applicato a Splitwise sul desktop). `api.get/post` aggiungono
   automaticamente l'header `X-API-Token`. `testConnection()` verifica che
   URL+token siano validi prima di salvarli.
3. **`src/constants/theme.ts`**: portati i token colore dell'app desktop
   (`frontend/src/app.css`) dove ha senso — i colori per categoria restano
   presi a runtime da `GET /api/categories`, non duplicati.
4. **`src/app/_layout.tsx`**: controlla la connessione salvata all'avvio e
   fa il redirect a `/connect` o `/(tabs)` di conseguenza.
5. **`src/app/connect.tsx`**: schermata "Connetti" al primo avvio (URL +
   token, con test di connessione prima di salvare).
6. **`src/app/(tabs)/index.tsx`** (Dashboard): KPI mese corrente
   (entrate/spese/saldo) + grafico a barre orizzontali spese per categoria
   (`react-native-gifted-charts`, con `expo-linear-gradient` — dipendenza
   peer scoperta solo provando a buildare, non documentata come richiesta
   esplicita dalla libreria).
7. **`src/app/(tabs)/transazioni.tsx`**: lista con ricerca + filtro
   categoria (chip orizzontali), form di aggiunta rapida.
8. **`eas.json`** + **`.github/workflows/release.yml`**: build APK Android
   via EAS Build a ogni tag, allegato a una GitHub Release (stesso schema
   già rodato in `finance-hub-desktop-app`).

## Verifica

- `npx tsc --noEmit`: pulito (un solo errore preesistente e atteso su
  `@/global.css`, che si risolve da solo al primo `expo start` quando
  Expo genera `expo-env.d.ts`).
- `npx expo start --web` + richiesta reale del bundle: **primo tentativo
  fallito** con `Gradient package was not found` — `react-native-gifted-
  charts` richiede `expo-linear-gradient` anche per un semplice bar chart,
  non ovvio dalla sua API pubblica. Risolto installandola. Rifatto il
  test: bundle pulito, `200`, nessun errore residuo.
- **Non verificato**: comportamento reale su dispositivo/simulatore (serve
  `expo start` + Expo Go o un build di sviluppo, non disponibile da qui) e
  build EAS reale (serve account Expo dell'utente — vedi README.md).

## Prossimi passi

- L'utente esegue `eas login`/`eas init` (una tantum) e imposta il secret
  `EXPO_TOKEN` nel repo GitHub, poi prova l'app su un dispositivo reale
  con Expo Go o `npx expo run:ios`/`run:android`.
- Al primo tag `v*.*.*`, verificare che il workflow produca un `.apk`
  scaricabile.

- [x] Completata (2026-08-20) — verifica su dispositivo reale e build EAS da fare quando l'utente è pronta
