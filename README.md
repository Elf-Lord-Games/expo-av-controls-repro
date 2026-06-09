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
- video URL uses the SermonAudio HLS preview URL (`.m3u8`) from the sermon JSON
- video metadata matches the current Sermons app `SaVideoPlayer` shape:
  `title`, `artist`, and `artwork`

The default sources are matching SermonAudio audio and video URLs from the same
sermon. For a valid switching repro, video-only lock-screen controls should work
before testing audio/video switching.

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
2. Tap **Play video**.
3. Lock the device or open Control Center and observe the video playback
   controls are correct.
4. Return to the app and tap **Stop video**.
5. Lock the device or open Control Center and observe the playback controls go
   away.
6. Return to the app and tap **Play audio**.
7. Lock the device or open Control Center and observe the audio playback
   controls are correct.
8. Return to the app and tap **Stop audio**.
9. Lock the device or open Control Center and observe the playback controls go
   away.
10. Return to the app and tap **Play video**.
11. Lock the device or open Control Center and observe the video playback
   controls are now broken.

## Expected

Video should be able to become the active Now Playing item again after audio has
been stopped:

- audio active: audio metadata and controls should be visible and enabled
- video active: video metadata and controls should be visible and enabled
- stopped: lock-screen / Control Center controls should disappear

## Observed

The first video play shows correct lock-screen / Control Center controls. Audio
also shows correct controls. After video is stopped, audio is played and
stopped, then video is played again, the video controls are broken.

## Notes

The repro deliberately keeps both native players mounted and switches ownership
of background playback controls between them. This matches apps that have a
dedicated audio player plus an in-screen video player.
