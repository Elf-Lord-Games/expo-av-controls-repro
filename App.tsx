import { useEvent } from 'expo';
import {
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
} from 'expo-audio';
import type { AudioPlayer } from 'expo-audio';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Button,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

const audioSource = {
  uri: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
};

const videoSource = {
  uri: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
  metadata: {
    title: 'Video repro track',
    artist: 'Expo Video',
    artwork:
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/BigBuckBunny.jpg',
  },
};

const audioMetadata = {
  title: 'Audio repro track',
  artist: 'Expo Audio',
  albumTitle: 'expo-audio / expo-video controls repro',
  artworkUrl:
    'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/BigBuckBunny.jpg',
};

type Mode = 'audio' | 'video' | 'stopped';

export default function App() {
  const [mode, setMode] = useState<Mode>('stopped');
  const [log, setLog] = useState<string[]>([]);

  const appendLog = useCallback((message: string) => {
    setLog(previous => [
      `${new Date().toLocaleTimeString()} ${message}`,
      ...previous.slice(0, 19),
    ]);
  }, []);

  const audioPlayer = useAudioPlayer(audioSource, {
    updateInterval: 500,
    keepAudioSessionActive: true,
  });
  const audioStatus = useAudioPlayerStatus(audioPlayer);

  const videoPlayer = useVideoPlayer(videoSource, player => {
    player.loop = true;
    player.staysActiveInBackground = true;
    player.showNowPlayingNotification = true;
  });
  const videoStatus = useEvent(videoPlayer, 'statusChange', {
    status: videoPlayer.status,
  });
  const videoPlaying = useEvent(videoPlayer, 'playingChange', {
    isPlaying: videoPlayer.playing,
  });

  useEffect(() => {
    void setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
    });
  }, []);

  const enableAudioLockScreen = useCallback(
    (player: AudioPlayer) => {
      player.setActiveForLockScreen(true, audioMetadata, {
        showSeekForward: true,
        showSeekBackward: true,
      });
    },
    [],
  );

  const playAudio = useCallback(() => {
    videoPlayer.pause();
    audioPlayer.seekTo(0).catch(() => undefined);
    enableAudioLockScreen(audioPlayer);
    audioPlayer.play();
    setMode('audio');
    appendLog('Switched to audio. Audio marked active for lock-screen controls.');
  }, [appendLog, audioPlayer, enableAudioLockScreen, videoPlayer]);

  const playVideo = useCallback(() => {
    audioPlayer.pause();
    audioPlayer.setActiveForLockScreen(false);
    videoPlayer.currentTime = 0;
    videoPlayer.play();
    setMode('video');
    appendLog('Switched to video. Video showNowPlayingNotification is enabled.');
  }, [appendLog, audioPlayer, videoPlayer]);

  const stopBoth = useCallback(() => {
    audioPlayer.pause();
    audioPlayer.setActiveForLockScreen(false);
    videoPlayer.pause();
    setMode('stopped');
    appendLog('Stopped both players and cleared audio lock-screen controls.');
  }, [appendLog, audioPlayer, videoPlayer]);

  const summary = useMemo(
    () => [
      `Platform: ${Platform.OS}`,
      `Mode: ${mode}`,
      `Audio playing: ${String(audioStatus.playing)}`,
      `Audio state: ${audioStatus.playbackState}`,
      `Audio current time: ${audioStatus.currentTime.toFixed(1)}s`,
      `Video playing: ${String(videoPlaying.isPlaying)}`,
      `Video status: ${videoStatus.status}`,
      `Video current time: ${videoPlayer.currentTime.toFixed(1)}s`,
    ],
    [
      audioStatus.currentTime,
      audioStatus.playbackState,
      audioStatus.playing,
      mode,
      videoPlayer.currentTime,
      videoPlaying.isPlaying,
      videoStatus.status,
    ],
  );

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>
          iOS expo-audio / expo-video controls repro
        </Text>
        <Text style={styles.instructions}>
          Start audio, lock the device or open iOS Control Center, then return
          and switch to video. Repeat video to audio. The lock-screen or Control
          Center controls may disappear or become disabled after switching iOS
          player types.
        </Text>

        <View style={styles.videoFrame}>
          <VideoView
            style={styles.video}
            player={videoPlayer}
            allowsPictureInPicture
            nativeControls
          />
        </View>

        <View style={styles.buttons}>
          <Button title="Play audio" onPress={playAudio} />
          <Button title="Play video" onPress={playVideo} />
          <Button title="Stop both" onPress={stopBoth} />
        </View>

        <View style={styles.panel}>
          {summary.map(item => (
            <Text key={item} style={styles.status}>
              {item}
            </Text>
          ))}
        </View>

        <View style={styles.panel}>
          <Text style={styles.heading}>Log</Text>
          {log.map(item => (
            <Text key={item} style={styles.logLine}>
              {item}
            </Text>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#f5f5f2',
  },
  content: {
    gap: 16,
    padding: 18,
  },
  title: {
    color: '#171717',
    fontSize: 24,
    fontWeight: '700',
  },
  instructions: {
    color: '#333',
    fontSize: 16,
    lineHeight: 22,
  },
  videoFrame: {
    overflow: 'hidden',
    backgroundColor: '#111',
    borderRadius: 8,
  },
  video: {
    aspectRatio: 16 / 9,
    width: '100%',
  },
  buttons: {
    gap: 10,
  },
  panel: {
    gap: 6,
    padding: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#bbb',
    borderRadius: 8,
    backgroundColor: '#fff',
  },
  heading: {
    color: '#171717',
    fontSize: 16,
    fontWeight: '700',
  },
  status: {
    color: '#222',
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace' }),
    fontSize: 13,
  },
  logLine: {
    color: '#444',
    fontSize: 13,
    lineHeight: 18,
  },
});
