# Local Firebase Functions

The `createTransaction` callable stores transactions, sale items, recalculated balances, idempotency records, and audit logs atomically. `createCustomer` handles customer creation and the initial opening balance so clients do not write opening adjustments directly.

## Run the emulators

Install the Firebase CLI and a Java JDK first; JDK 21 or newer is recommended for the Firestore emulator. Use the same Firebase project ID as `EXPO_PUBLIC_FIREBASE_PROJECT_ID` in the app's local `.env`:

```powershell
cd firebase/functions
npm install
firebase.cmd emulators:start --config ../firebase.json --project YOUR_FIREBASE_PROJECT_ID --only auth,firestore,functions
```

In the app's ignored `.env`, set:

```dotenv
EXPO_PUBLIC_FIREBASE_USE_EMULATORS=true
EXPO_PUBLIC_FIREBASE_EMULATOR_HOST=127.0.0.1
```

Use `10.0.2.2` for the Android emulator. For a physical phone, use the development computer's LAN address and allow emulator ports 9099, 8080, and 5001 on the local network. Restart Expo after changing environment variables. Set the emulator switch back to `false` before using the live Firebase services.

The Functions, Firestore, and Authentication emulators must use the same project ID as the app. Local test data stays in the emulator and is not deployed to Firebase.

## Validate

```powershell
npm test
npm run lint
```

No production Cloud Function is deployed by this project setup.
