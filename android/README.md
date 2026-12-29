# Android app

Farm Manager packages the website into an Android WebView and works offline on Android 8.0 or later. Each phone stores its own farm data; use the app's backup/restore or optional sync to transfer data. Live weather, exchange rates and online feeds require a connection. Only HTTPS network services are available in the Android app.

Android loads packaged assets directly rather than using a service worker. On startup it unregisters legacy workers and removes only `farm-v*` caches, so updates cannot keep serving outdated bundled pages; local farm data is not cleared.

Android device backup can include a separate local farm-data snapshot when Google backup is enabled on the phone. Android schedules cloud uploads; a local snapshot does not confirm upload, and backup can be delayed or disabled by system settings. On a replacement device, use the same Google account and allow Android to restore apps and their data; the app offers to restore an available snapshot before starting a farm. Passwords, GitHub credentials, app appearance and background photos are excluded. The snapshot is limited to 20 MiB; errors are shown in App settings. Users can also choose Google Drive when saving a manual backup file.

To build an update, install JDK 17 or newer and Android SDK platform 35 and build tools 35.0.0. Set `ANDROID_HOME`, `ANDROID_KEYSTORE`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD_FILE`, then run `sh android/build.sh`. The APK is written to `android/build/farm-manager.apk`.

The APK must use the same package name and signing key as the installed app to update it without uninstalling. Increase `android:versionCode` in `AndroidManifest.xml` for each update. Store the signing keystore and its password securely outside the repository; losing the key prevents updates to already-installed copies. Never commit either file.

The app's data is separate from the website's browser storage. Export a backup from the website and restore it in the Android app when migrating. Export backups regularly: uninstalling the app deletes its local data.

App settings lets each phone select a background photo and adjust glassy panel opacity from 0% to 100%. Frost effects blur only the panels; lower opacity can make text harder to read. Glassy surfaces and text follow the photo's brightness (Auto), or can be set to light glass with dark text or dark glass with white text. The photo appears with the glassy theme; the white and OLED themes use solid backgrounds. Appearance settings and photos are not included in farm backups.
