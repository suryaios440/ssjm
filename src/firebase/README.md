# Firebase Authentication setup

Copy `.env.example` to `.env` and fill the Firebase **web app** configuration values. These Firebase client values are public identifiers; never put Admin SDK/service account credentials in an Expo app. Add the deployed Web host to Authentication → Settings → Authorized domains, then enable Email/Password and Phone under Authentication → Sign-in method. Email/Password sign-in requires an existing user account; account creation is intentionally outside this phase.

Phone OTP is implemented for Web with Firebase reCAPTCHA. Firebase's JavaScript SDK does not provide native phone authentication in React Native. iOS/Android phone OTP requires `@react-native-firebase/auth`, its Expo config plugin, platform Firebase app registration, and a custom development/production build; it intentionally reports this limitation instead of simulating success.

For OTP testing, add test phone numbers and fixed verification codes under Firebase Console → Authentication → Sign-in method → Phone numbers for testing. This avoids sending real SMS while exercising the verification flow. Real SMS requires billing and appropriate region policy configuration. Do not use test numbers in production.
