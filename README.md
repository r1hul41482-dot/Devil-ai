# Ruqaiya Pro V23 — Complete All-in-One Project (`com.devil.ruqaiya` · v5.0)

This single archive contains **both** the Web/PWA application and the native Android Studio Kotlin + Jetpack Compose project.

## 1. Web App + Express Server (Root Folder)
- **Tech:** React 19, Vite, Tailwind CSS v4, TypeScript, Express (`server.ts`)
- **Features:** Voice-first assistant with 10 voices & ElevenLabs support, Devil Brain memory, Feeling engine, Ethical Hacking Teacher (30-day syllabus), Sketch Studio (offline Sobel), Website Forge, Owner Control, Firebase/Google Sign-In, and All-in-One Project Backup.
- **Run locally:**
  ```bash
  npm install
  npm run dev
  ```
- **Production build:**
  ```bash
  npm run build
  npm start
  ```

## 2. Native Android Studio Kotlin + Jetpack Compose (`android-ruqaiya-pro-v23/`)
- **Package:** `com.devil.ruqaiya` (`minSdk 24`, `targetSdk 34`, Material 3)
- **Architecture:**
  - `data/AppDatabase.kt` (Room `khata.db`: Memory, Chat, Todo, Budget, Learned, ActionLog)
  - `data/DataStoreManager.kt` (Settings, Keys, Owner Control, Agent toggles, PIN lock)
  - `agent/` (`VoiceAgent`, `BrainAgent`, `ReminderWorker`, `AgentManager` with 30 native agents)
  - `service/` (`WakeWordService`, `RuqaiyaAccessibilityService`)
  - `ui/` (`LoginScreen`, `HomeScreen`, `ChatScreen`, `OwnerControlScreen`, `SettingsScreen`, `AgentsScreen`)
- **Build APK in Android Studio:**
  1. Open the `android-ruqaiya-pro-v23/` folder in Android Studio.
  2. Let Gradle sync complete.
  3. Run `./gradlew assembleDebug` (or click **Build > Build Bundle(s) / APK(s) > Build APK(s)**).
