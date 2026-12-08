# SSJM Ledger

SSJM Ledger is an Expo application for managing a jewellery trading ledger across Web, Android, and iOS.

## Get started

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and provide the Firebase Web app values.
3. Start the application with `npm run web` or `npm start`.

## Project Architecture

- `src/app/` contains thin Expo Router route files and route-group layouts.
- `src/features/` owns feature screens, validation, types, and service integrations.
- `src/components/` contains reusable UI, form, and layout components.
- `src/theme/` contains the centralized SSJM Ledger colors, typography, spacing, radius, shadows, and component tokens.
- `src/firebase/` contains Firebase client configuration, Authentication, and Firestore initialization.
- `src/navigation/` contains the root layout and authentication/onboarding guards.
- `src/utils/` contains focused, pure currency, weight, phone, date, and ID helpers.
- `src/constants/` contains application, route, and transaction type constants.
- `firebase/` contains Firestore rules/indexes, seed data, and Cloud Functions configuration.

Authentication uses the Firebase values prefixed with `EXPO_PUBLIC_FIREBASE_`. Keep private Admin SDK credentials out of the Expo application.
