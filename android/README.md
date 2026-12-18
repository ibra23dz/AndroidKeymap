# KeyPulse Android App (No Root)

This folder is a complete, buildable **Android Studio Kotlin project** targeting Android 8.0+ (`minSdk 26`, `compileSdk 34`, `targetSdk 34`) without root access.

## Features Included
- **No-Root Input Mapping** (`NoRootInputService.kt`) using `AccessibilityService.dispatchGesture()` and hardware `onKeyEvent()`.
- **Swipe-from-Left Overlaying Bar** (`OverlayBarService.kt` + `overlay_sidebar.xml`) containing:
  - Edit Mode switch
  - Add Button, Joystick (WASD), D-Pad, Mouse Lock, Fire Button, Aim Button
  - Save Profile button
- **Free Move & Resize in Edit Mode** (`MappingNodeView.kt`): drag any element anywhere on screen, drag the amber bottom-right corner handle to resize freely, and tap to cycle its bound key.
- **Portrait & Landscape Support**: `onConfigurationChanged()` automatically swaps between independent portrait and landscape layouts saved per game profile.
- **Per-Game Profiles** (`ProfileStore.kt` + `MainActivity.kt`): create, switch, save, and delete profiles stored locally via Gson + SharedPreferences.

## How to Build the APK
1. Open the `android/` directory in **Android Studio** (Koala / Ladybug or newer).
2. Let Gradle sync dependencies (`appcompat`, `material`, `gson`).
3. Click **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
4. Install the generated APK on your Android phone (Android 8.0+).
5. Inside **KeyPulse**:
   - Grant **Display over other apps**
   - Enable **KeyPulse Input Mapper** in **Settings → Accessibility**
   - Create/select a profile and tap **Start Floating Overlay**
   - Launch any game and swipe right from the left edge handle.
