# iOS expo-audio / expo-video playback controls repro

This is a minimum Expo repro for an iOS playback-controls handoff issue between
`expo-audio` and `expo-video`.

## Issue

On iOS, when the app switches between an `expo-audio` player and an
`expo-video` player, the lock-screen / Control Center playback controls can
disappear or become disabled.

The repro mirrors the relevant setup from the larger app:

- `expo-audio` config plugin with `enableBackgroundPlayback: true`
- `expo-video` config plugin with `supportsBackgroundPlayback: true`
- `setAudioModeAsync({ shouldPlayInBackground: true, interruptionMode: DoNotMix })`
- audio player calls `setActiveForLockScreen(true, metadata, options)`
- video player sets `staysActiveInBackground = true`
- video player sets `showNowPlayingNotification = true`

## Versions

- Expo SDK: `55.0.2`
- React Native: `0.83.2`
- React: `19.2.0`
- `expo-audio`: `55.0.13`
- `expo-video`: `~55.0.9`

## Run on iOS

```sh
pnpm install
pnpm prebuild
pnpm ios
```

Use a physical iOS device when testing lock-screen / Control Center behavior.

## Reproduction Steps

1. Launch the app on a physical iOS device.
2. Tap **Play audio**.
3. Lock the device or open Control Center and confirm playback controls are
   visible and enabled.
4. Return to the app.
5. Tap **Play video**.
6. Lock the device or open Control Center again.
7. Return to the app and tap **Play audio**.
8. Repeat the switch a few times.

## Expected

The active player should keep working with enabled lock-screen / Control Center
controls after every switch:

- audio active: audio metadata and controls should be visible and enabled
- video active: video metadata and controls should be visible and enabled

## Observed

After switching between audio and video on iOS, the lock-screen / Control Center
playback controls either disappear or remain visible but become disabled.

## Notes

The repro deliberately keeps both native players mounted and switches ownership
of background playback controls between them. This matches apps that have a
dedicated audio player plus an in-screen video player.
