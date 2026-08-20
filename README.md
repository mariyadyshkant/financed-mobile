# FinanceD Mobile

App mobile companion di [FinanceD](https://github.com/mariyadyshkant/finance-hub-desktop-app) (app desktop di finanza personale). React Native + Expo (Expo Router, TypeScript).

Non riusa il frontend Svelte del desktop: parla con lo stesso backend FastAPI, ma hosted su internet (Fly.io) invece che locale, perché un telefono non può avviare un processo Python sul Mac dell'utente.

## Scope

MVP: solo **Dashboard** e **Transazioni** (le due sezioni più usate quotidianamente). Le altre sezioni del desktop seguiranno in futuro, una alla volta.

## Sviluppo

```bash
npm install
npx expo start
```

Al primo avvio l'app chiede URL del backend e token di accesso (schermata "Connetti") — salvati in modo sicuro con `expo-secure-store`, mai hardcoded.

## Backend

Il backend è lo stesso repo desktop (`finance-hub-desktop-app/backend`), deployato su Fly.io con un middleware token opt-in (`API_ACCESS_TOKEN`) — vedi `.specs/plans/feature-mobile-backend-auth.md` in quel repo. Desktop e mobile leggono/scrivono lo stesso database Turso, quindi i dati restano sempre sincronizzati.

## Build & distribuzione

- **Android**: `.apk` scaricabile da GitHub Releases, buildato automaticamente da `.github/workflows/release.yml` via EAS Build a ogni tag `v*.*.*`. Richiede un account Expo (gratuito) con secret `EXPO_TOKEN` impostato nel repo, e un progetto EAS collegato (`eas init`, una tantum).
- **iOS**: nessuna distribuzione pubblica in questo giro (evita i 99$/anno Apple Developer). Testabile solo in locale via `npx expo run:ios`.

## Setup EAS (una tantum, prima del primo tag)

```bash
npm install -g eas-cli
eas login
eas init
```

`eas init` scrive un `projectId` in `app.json` — va committato.
