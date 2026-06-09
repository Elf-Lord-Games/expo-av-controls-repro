import { useEvent } from "expo";
import { createAudioPlayer, setAudioModeAsync } from "expo-audio";
import type { AudioPlayer } from "expo-audio";
import { useVideoPlayer, VideoView } from "expo-video";
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Button,
  Platform,
  ScrollView,
  StyleSheet,
  StatusBar,
  Text,
  View,
} from "react-native";

const defaultAudioUrl =
  "https://cloud.sermonaudio.com/media/audio/high/1232520143712.mp3?ts=1767992256&language=eng&download=true";

const sermonData = {
  title: "FILM: The Story of SermonAudio",
  speaker: "Steven Lee",
  broadcasterName: "SermonAudio Classics",
  artwork:
    "https://vps.sermonaudio.com/resize_image/speakers/podcast/600/600/leesteven-01.jpg",
  videoUrl:
    "https://cloud.sermonaudio.com/media/video/lo/1232520143712.m3u8?ts=1781019512",
};

const audioSource = {
  uri: defaultAudioUrl,
};

const audioMetadata = {
  title: sermonData.title,
  artist: sermonData.speaker,
  albumTitle: sermonData.broadcasterName,
  artworkUrl: sermonData.artwork,
};

type Mode = "audio" | "video" | "stopped";
type LogEntry = {
  id: number;
  message: string;
};

type VideoSnapshot = {
  currentTime: number;
  playing: boolean;
  status: string;
};

type VideoHandle = {
  pause: () => void;
  play: () => void;
  stop: () => void;
};

type VideoPlayerViewProps = {
  onSnapshotChange: (snapshot: VideoSnapshot) => void;
};

const VideoPlayerView = forwardRef<VideoHandle, VideoPlayerViewProps>(
  ({ onSnapshotChange }, ref) => {
    const videoSource = useMemo(
      () => ({
        uri: sermonData.videoUrl,
        metadata: {
          title: sermonData.title,
          artist: sermonData.speaker,
          artwork: sermonData.artwork,
        },
      }),
      [],
    );

    const videoPlayer = useVideoPlayer(videoSource, (player) => {
      player.staysActiveInBackground = true;
      player.showNowPlayingNotification = true;
      player.preservesPitch = true;
    });
    const videoStatus = useEvent(videoPlayer, "statusChange", {
      status: videoPlayer.status,
    });
    const videoPlaying = useEvent(videoPlayer, "playingChange", {
      isPlaying: videoPlayer.playing,
    });

    useImperativeHandle(
      ref,
      () => ({
        pause: () => {
          videoPlayer.pause();
        },
        play: () => {
          videoPlayer.staysActiveInBackground = true;
          videoPlayer.showNowPlayingNotification = true;
          videoPlayer.currentTime = 0;
          videoPlayer.play();
        },
        stop: () => {
          videoPlayer.staysActiveInBackground = false;
          videoPlayer.showNowPlayingNotification = false;
          videoPlayer.pause();
        },
      }),
      [videoPlayer],
    );

    useEffect(() => {
      const interval = setInterval(() => {
        onSnapshotChange({
          currentTime: videoPlayer.currentTime,
          playing: videoPlaying.isPlaying,
          status: videoStatus.status,
        });
      }, 500);

      return () => clearInterval(interval);
    }, [
      onSnapshotChange,
      videoPlayer,
      videoPlaying.isPlaying,
      videoStatus.status,
    ]);

    return (
      <View style={styles.videoFrame}>
        <VideoView
          style={styles.video}
          player={videoPlayer}
          allowsPictureInPicture
          nativeControls
        />
      </View>
    );
  },
);

export default function App() {
  const [mode, setMode] = useState<Mode>("stopped");
  const [log, setLog] = useState<LogEntry[]>([]);
  const [videoKey, setVideoKey] = useState(0);
  const [videoSnapshot, setVideoSnapshot] = useState<VideoSnapshot>({
    currentTime: 0,
    playing: false,
    status: "idle",
  });
  const nextLogIdRef = useRef(0);
  const audioPlayerRef = useRef<AudioPlayer | null>(null);
  const videoRef = useRef<VideoHandle | null>(null);
  const [audioSnapshot, setAudioSnapshot] = useState({
    currentTime: 0,
    playbackState: "idle",
    playing: false,
  });

  const appendLog = useCallback((message: string) => {
    const nextLogId = nextLogIdRef.current;
    nextLogIdRef.current += 1;

    setLog((previous) => [
      {
        id: nextLogId,
        message: `${new Date().toLocaleTimeString()} ${message}`,
      },
      ...previous.slice(0, 19),
    ]);
  }, []);

  useEffect(() => {
    void setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: "doNotMix",
    });
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      const audioPlayer = audioPlayerRef.current;
      setAudioSnapshot({
        currentTime: audioPlayer?.currentTime ?? 0,
        playbackState:
          audioPlayer?.currentStatus?.playbackState ?? "not-created",
        playing: audioPlayer?.playing ?? false,
      });
    }, 500);

    return () => {
      clearInterval(interval);
      audioPlayerRef.current?.remove();
      audioPlayerRef.current = null;
    };
  }, []);

  const enableAudioLockScreen = useCallback((player: AudioPlayer) => {
    player.setActiveForLockScreen(true, audioMetadata, {
      showSeekForward: true,
      showSeekBackward: true,
    });
  }, []);

  const playAudio = useCallback(() => {
    const audioPlayer =
      audioPlayerRef.current ?? createAudioPlayer(audioSource.uri);
    audioPlayerRef.current = audioPlayer;

    videoRef.current?.pause();
    enableAudioLockScreen(audioPlayer);
    audioPlayer.seekTo(0).catch(() => undefined);
    audioPlayer.play();
    setMode("audio");
    appendLog(
      "Switched to audio. Audio marked active for lock-screen controls.",
    );
  }, [appendLog, enableAudioLockScreen]);

  const playVideo = useCallback(() => {
    audioPlayerRef.current?.pause();
    audioPlayerRef.current?.setActiveForLockScreen(false);
    videoRef.current?.play();
    setMode("video");
    appendLog(
      "Switched to video. Video showNowPlayingNotification is enabled.",
    );
  }, [appendLog]);

  const stopAudio = useCallback(() => {
    audioPlayerRef.current?.pause();
    audioPlayerRef.current?.setActiveForLockScreen(false);
    audioPlayerRef.current?.clearLockScreenControls();
    audioPlayerRef.current?.remove();
    audioPlayerRef.current = null;
    setAudioSnapshot({
      currentTime: 0,
      playbackState: "not-created",
      playing: false,
    });
    setMode((currentMode) =>
      currentMode === "audio" ? "stopped" : currentMode,
    );
    appendLog("Stopped audio. Audio player removed like NativeAudio.reset().");
  }, [appendLog]);

  const stopVideo = useCallback(() => {
    videoRef.current?.stop();
    setVideoKey((currentKey) => currentKey + 1);
    setVideoSnapshot({
      currentTime: 0,
      playing: false,
      status: "idle",
    });
    setMode((currentMode) =>
      currentMode === "video" ? "stopped" : currentMode,
    );
    appendLog(
      "Stopped video. Background and Now Playing flags disabled like NativeVideo.reset().",
    );
  }, [appendLog]);

  const stopBoth = useCallback(() => {
    audioPlayerRef.current?.pause();
    audioPlayerRef.current?.setActiveForLockScreen(false);
    audioPlayerRef.current?.clearLockScreenControls();
    audioPlayerRef.current?.remove();
    audioPlayerRef.current = null;
    setAudioSnapshot({
      currentTime: 0,
      playbackState: "not-created",
      playing: false,
    });
    videoRef.current?.stop();
    setVideoKey((currentKey) => currentKey + 1);
    setVideoSnapshot({
      currentTime: 0,
      playing: false,
      status: "idle",
    });
    setMode("stopped");
    appendLog("Stopped audio and video using app-style reset paths.");
  }, [appendLog]);

  const summary = useMemo(
    () => [
      `Platform: ${Platform.OS}`,
      `Mode: ${mode}`,
      `Audio player created: ${String(Boolean(audioPlayerRef.current))}`,
      `Audio playing: ${String(audioSnapshot.playing)}`,
      `Audio state: ${audioSnapshot.playbackState}`,
      `Audio current time: ${audioSnapshot.currentTime.toFixed(1)}s`,
      `Video playing: ${String(videoSnapshot.playing)}`,
      `Video status: ${videoSnapshot.status}`,
      `Video current time: ${videoSnapshot.currentTime.toFixed(1)}s`,
    ],
    [
      audioSnapshot.currentTime,
      audioSnapshot.playbackState,
      audioSnapshot.playing,
      mode,
      videoSnapshot.currentTime,
      videoSnapshot.playing,
      videoSnapshot.status,
    ],
  );

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>
          iOS expo-audio / expo-video controls repro
        </Text>
        <Text style={styles.instructions}>
          Here are the steps to reproduce:
        </Text>
        <Text>1. play video; observe the lock screen controls are correct</Text>
        <Text>2. stop video; observe the lock screen controls go away</Text>
        <Text>3. play audio; observe the lock screen controls are correct</Text>
        <Text>4. stop audio; observe the lock screen controls go away</Text>
        <Text>
          5. play video; observe the lock screen controls are now broken
        </Text>

        <VideoPlayerView
          key={videoKey}
          ref={videoRef}
          onSnapshotChange={setVideoSnapshot}
        />

        <View style={styles.buttons}>
          <Button title="Play audio" onPress={playAudio} />
          <Button title="Play video" onPress={playVideo} />
          <Button title="Stop audio" onPress={stopAudio} />
          <Button title="Stop video" onPress={stopVideo} />
          <Button title="Stop both" onPress={stopBoth} />
        </View>

        <View style={styles.panel}>
          {summary.map((item) => (
            <Text key={item} style={styles.status}>
              {item}
            </Text>
          ))}
        </View>

        <View style={styles.panel}>
          <Text style={styles.heading}>Log</Text>
          {log.map((item) => (
            <Text key={item.id} style={styles.logLine}>
              {item.message}
            </Text>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#f5f5f2",
    paddingTop: Platform.OS === "ios" ? 48 : StatusBar.currentHeight,
  },
  content: {
    gap: 16,
    padding: 18,
  },
  title: {
    color: "#171717",
    fontSize: 24,
    fontWeight: "700",
  },
  instructions: {
    color: "#333",
    fontSize: 16,
    lineHeight: 22,
  },
  videoFrame: {
    overflow: "hidden",
    backgroundColor: "#111",
    borderRadius: 8,
  },
  video: {
    aspectRatio: 16 / 9,
    width: "100%",
  },
  buttons: {
    gap: 10,
  },
  panel: {
    gap: 6,
    padding: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#bbb",
    borderRadius: 8,
    backgroundColor: "#fff",
  },
  heading: {
    color: "#171717",
    fontSize: 16,
    fontWeight: "700",
  },
  status: {
    color: "#222",
    fontFamily: Platform.select({ ios: "Menlo", android: "monospace" }),
    fontSize: 13,
  },
  logLine: {
    color: "#444",
    fontSize: 13,
    lineHeight: 18,
  },
});
