# Leadio Capacitor Android Setup

## 1. Initialize Capacitor in a dedicated mobile wrapper folder (or project root)
```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
cp capacitor-android/capacitor.config.ts ./capacitor.config.ts
npx cap add android
```

## 2. Add the Native Dialer Plugin
1. Copy `capacitor-android/LeadioDialerPlugin.kt` to:
   `android/app/src/main/java/in/magicscale/leadio/LeadioDialerPlugin.kt`
2. Register `LeadioDialerPlugin::class.java` in `MainActivity.kt` inside `onCreate`:
```kotlin
override fun onCreate(savedInstanceState: Bundle?) {
    registerPlugin(LeadioDialerPlugin::class.java)
    super.onCreate(savedInstanceState)
}
```

## 3. Add AndroidManifest.xml Permissions
Add inside `<manifest>` in `android/app/src/main/AndroidManifest.xml`:
```xml
<uses-permission android:name="android.permission.CALL_PHONE" />
<uses-permission android:name="android.permission.READ_PHONE_STATE" />
<uses-permission android:name="android.permission.READ_CALL_LOG" />
<uses-permission android:name="android.permission.READ_MEDIA_AUDIO" />
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />
```

## 4. Sync & Open Android Studio
```bash
npx cap sync android
npx cap open android
```

When opened inside the Capacitor Android app, `Phone Dialer` automatically detects `window.Capacitor.Plugins.LeadioDialer`, dials directly via the user's SIM, detects `Ringing / No Answer` from `CallLog` (`duration == 0`) to auto-dispose & advance, and reads call recordings created during the call window to upload to `/api/calls/recording`.
