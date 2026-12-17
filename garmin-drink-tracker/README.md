# Garmin Drink Tracker

Garmin Connect IQ Monkey C Watch App (with Glance View) for the **Garmin Venu 2 Plus** (`416×416` AMOLED touchscreen, Connect IQ API `5.0.0`, SDK `9.3.1`).

## Features
- **Glance View (`DrinkGlanceView`):** Displays app title, current drink count, and color-coded estimated BAC in the widget/glance carousel.
- **Page 1 (`MainView` / `MainDelegate`):** Pure black AMOLED background, bold drink counter, single vibrant `+1` button (tap or physical `KEY_ENTER`), haptic vibration, and 10 randomized procedural vector animations paired with 28 font-safe multilingual "Cheers!" phrases.
- **Page 2 (`BacView` / `BacDelegate`):** Widmark-formula estimated BAC using `Toybox.UserProfile` (`weight` & `gender` with safe defaults), drink count, time since first drink, `"Estimate only"` disclaimer, and a red **Reset** button with confirmation dialog.
- **Persistence (`DrinkStorage`):** Stores drink Unix timestamps in `Toybox.Application.Storage`.

## Controls
- **Tap `+1` or press Top-Right Button (`KEY_ENTER`):** Log a drink and trigger animation + haptics.
- **Swipe Left/Right/Up/Down:** Switch between Page 1 (Counter) and Page 2 (Estimated BAC).
- **Tap `Reset` or press `KEY_ENTER` on Page 2:** Confirm and clear logged drinks.

## Build Verification (CLI)
```powershell
$sdk = (Get-Content "$env:APPDATA\Garmin\ConnectIQ\current-sdk.cfg").Trim()
& "C:\Program Files\JetBrains\PyCharm 2026.2.1\jbr\bin\java.exe" -jar "$sdk\bin\monkeybrains.jar" `
  -d venu2plus `
  -f monkey.jungle `
  -o bin\GarminDrinkTracker.prg `
  -y "$env:USERPROFILE\.garmin\developer_key.der" `
  -l 3 -w
```

## Structure
- `manifest.xml` — App manifest targeting `venu2plus` with `UserProfile` permission.
- `monkey.jungle` — Jungle build configuration.
- `source/` — `DrinkStorage.mc`, `BacCalculator.mc`, `DrinkAnimator.mc`, `DrinkGlanceView.mc`, `MainView.mc`, `MainDelegate.mc`, `BacView.mc`, `BacDelegate.mc`, `GarminDrinkTrackerApp.mc`.
- `resources/` — 70×70 `launcher_icon.svg` and `strings.xml`.
