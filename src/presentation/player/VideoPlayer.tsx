import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native';

import { APP_CONFIG } from '@/config/app';
import type { Video } from '@/domain/entities/Video';
import { thumbnailUrl } from '@/domain/logic/youtubeUrl';
import { YouTubeFrame } from '@/platform/player/YouTubeFrame';
import type { PlayerHandle, PlayerStatus } from '@/platform/player/types';
import { AppText } from '../components/AppText';
import { formatDuration } from '../components/VideoCard';
import { useTheme } from '../theme/ThemeProvider';
import { ProgressBar } from './ProgressBar';

export interface PlaybackEvents {
  /** Every second of real playback. */
  onTick?: (positionSec: number, durationSec: number) => void;
  /** When playback pauses, ends, or the player goes away. */
  onStop?: (positionSec: number, durationSec: number) => void;
  onDuration?: (durationSec: number) => void;
  onEnded?: () => void;
}

interface Props extends PlaybackEvents {
  video: Video;
  startAt?: number;
  autoplay?: boolean;
  /** Pause and refuse to play (screen time is up). */
  blocked?: boolean;
  /** Pause for a moment (e.g. while the child swipes); resumes afterwards if it was playing. */
  suspended?: boolean;
  onPrev?: () => void;
  onNext?: () => void;
  /** Shorts: tighter controls, no fullscreen. */
  compact?: boolean;
}

type Side = 'left' | 'right';

/**
 * Player with kid-friendly controls drawn by the app:
 * tap = play/pause, double-tap left/right side = skip back/forward,
 * arrow buttons = previous/next video, draggable progress bar.
 */
export function VideoPlayer({ video, startAt = 0, autoplay = true, blocked, suspended, onPrev, onNext, compact, ...events }: Props) {
  const t = useTheme();
  const handle = useRef<PlayerHandle | null>(null);
  const [status, setStatus] = useState<PlayerStatus>('loading');
  const [started, setStarted] = useState(false);
  /** When the browser refuses a scripted play (iPhone), let the next tap reach the YouTube frame itself. */
  const [passThrough, setPassThrough] = useState(false);
  const [error, setError] = useState<number | null>(null);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(video.durationSec ?? 0);
  const [controls, setControls] = useState(true);
  const [ripple, setRipple] = useState<{ side: Side; key: number } | null>(null);
  const [rippleOpacity] = useState(() => new Animated.Value(0));
  const lastTap = useRef<{ at: number; side: Side | 'center' } | null>(null);
  const singleTapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playFallback = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ev = useRef(events);
  const statusRef = useRef(status);
  const suspendedRef = useRef(suspended);
  const resumeAfterSuspend = useRef(false);
  // Keep the latest callbacks/status for timers and player events.
  useEffect(() => {
    ev.current = events;
    statusRef.current = status;
    suspendedRef.current = suspended;
  });

  const playing = status === 'playing' || status === 'buffering';

  // Last known position, so progress is saved for the right video when it changes.
  const last = useRef({ id: video.id, pos: 0, dur: 0, ev: events });

  // New video in the same player: reset the view state (during render, as React recommends)…
  const [shownId, setShownId] = useState(video.id);
  if (shownId !== video.id) {
    setShownId(video.id);
    setStarted(false);
    setPassThrough(false);
    setError(null);
    setTime(0);
    setDuration(video.durationSec ?? 0);
    setControls(true);
  }
  // …and save the previous video's position.
  useEffect(() => {
    const prev = last.current;
    if (prev.id === video.id) return;
    prev.ev.onStop?.(prev.pos, prev.dur);
    last.current = { id: video.id, pos: 0, dur: 0, ev: ev.current };
  }, [video.id]);

  const stop = useCallback(() => {
    const h = handle.current;
    if (!h) return;
    const pos = h.getCurrentTime() || last.current.pos;
    ev.current.onStop?.(pos, h.getDuration() || last.current.dur);
  }, []);

  useEffect(
    () => () => {
      const l = last.current;
      if (l.pos > 0) l.ev.onStop?.(l.pos, l.dur);
    },
    [],
  );

  const tryPlay = useCallback(() => {
    if (blocked) return;
    if (suspendedRef.current) {
      resumeAfterSuspend.current = true;
      return;
    }
    handle.current?.play();
    if (playFallback.current) clearTimeout(playFallback.current);
    playFallback.current = setTimeout(() => {
      if (statusRef.current !== 'playing' && statusRef.current !== 'buffering') setPassThrough(true);
    }, 1600);
  }, [blocked]);

  useEffect(() => {
    if (blocked && playing) handle.current?.pause();
  }, [blocked, playing]);

  // Suspend: pause straight away (no sound while swiping); resume only if it was playing.
  useEffect(() => {
    suspendedRef.current = suspended;
    if (suspended) {
      const s = statusRef.current;
      if (s === 'playing' || s === 'buffering' || s === 'loading' || s === 'unstarted') {
        resumeAfterSuspend.current = true;
        handle.current?.pause();
      }
    } else if (resumeAfterSuspend.current) {
      resumeAfterSuspend.current = false;
      tryPlay();
    }
  }, [suspended, tryPlay]);

  // One timer per second, only while playing.
  useEffect(() => {
    if (status !== 'playing') return;
    const id = setInterval(() => {
      const h = handle.current;
      if (!h) return;
      const pos = h.getCurrentTime();
      const dur = h.getDuration();
      setTime(pos);
      last.current = { ...last.current, pos, dur, ev: ev.current };
      ev.current.onTick?.(pos, dur);
    }, 1000);
    return () => clearInterval(id);
  }, [status]);

  const scheduleHide = useCallback(() => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setControls(false), APP_CONFIG.controlsHideMs);
  }, []);

  useEffect(() => {
    if (playing) scheduleHide();
    return () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, [playing, scheduleHide]);

  useEffect(
    () => () => {
      [singleTapTimer, hideTimer, playFallback].forEach((r) => r.current && clearTimeout(r.current));
    },
    [],
  );

  const onStatus = useCallback(
    (s: PlayerStatus) => {
      setStatus(s);
      if (s === 'playing') {
        setStarted(true);
        setPassThrough(false);
        const d = handle.current?.getDuration() ?? 0;
        if (d) {
          setDuration(d);
          ev.current.onDuration?.(d);
        }
      }
      if (s === 'paused') stop();
      if (s === 'ended') {
        stop();
        ev.current.onEnded?.();
      }
    },
    [stop],
  );

  const onReady = useCallback(
    (h: PlayerHandle) => {
      handle.current = h;
      if (autoplay) tryPlay();
      else setStatus('cued');
    },
    [autoplay, tryPlay],
  );

  // Autoplay again when the parent swaps in a new video on a ready player.
  const firstVideo = useRef(true);
  useEffect(() => {
    if (firstVideo.current) {
      firstVideo.current = false;
      return;
    }
    if (autoplay && handle.current) setTimeout(tryPlay, 300);
  }, [video.id, autoplay, tryPlay]);

  const togglePlay = useCallback(() => {
    setControls(true);
    if (playing) handle.current?.pause();
    else tryPlay();
  }, [playing, tryPlay]);

  // Controls always show while paused.
  const showControls = controls || !playing;

  const skip = (side: Side) => {
    const h = handle.current;
    if (!h) return;
    const next = h.getCurrentTime() + (side === 'left' ? -APP_CONFIG.skipSeconds : APP_CONFIG.skipSeconds);
    h.seekTo(Math.min(Math.max(0, next), Math.max(0, h.getDuration() - 1)));
    setTime(Math.max(0, next));
    setRipple({ side, key: Date.now() });
    rippleOpacity.setValue(1);
    Animated.timing(rippleOpacity, { toValue: 0, duration: 650, delay: 150, useNativeDriver: Platform.OS !== 'web' }).start();
  };

  const onZonePress = (side: Side | 'center') => {
    const now = Date.now();
    const prev = lastTap.current;

    if (side !== 'center' && prev && prev.side === side && now - prev.at < APP_CONFIG.doubleTapMs) {
      if (singleTapTimer.current) clearTimeout(singleTapTimer.current);
      lastTap.current = null;
      skip(side);
      setControls(true);
      scheduleHide();
      return;
    }
    lastTap.current = { at: now, side };
    const single = () => {
      if (!showControls) {
        setControls(true);
        scheduleHide();
      } else togglePlay();
    };
    if (side === 'center') single();
    else {
      // Wait briefly: a second tap on the same side means "skip" instead.
      if (singleTapTimer.current) clearTimeout(singleTapTimer.current);
      singleTapTimer.current = setTimeout(single, APP_CONFIG.doubleTapMs);
    }
  };

  const seek = (sec: number) => {
    handle.current?.seekTo(sec);
    setTime(sec);
    scheduleHide();
  };

  const containerRef = useRef<ComponentRef<typeof View>>(null);
  const canFullscreen = Platform.OS === 'web' && !compact && typeof document !== 'undefined' && !!document.fullscreenEnabled;
  const toggleFullscreen = () => {
    const el = containerRef.current as unknown as HTMLElement | null;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.();
  };

  const iconSize = compact ? 30 : 34;

  return (
    <View
      ref={containerRef}
      style={[styles.root, { borderRadius: compact ? 0 : t.radius.lg }]}
    >
      <YouTubeFrame videoId={video.id} startAt={startAt} onReady={onReady} onStatus={onStatus} onError={setError} />

      {/* Poster until the video really plays. Tap starts playback. */}
      {!started && !error ? (
        <Pressable
          style={StyleSheet.absoluteFill}
          pointerEvents={passThrough ? 'none' : 'auto'}
          onPress={tryPlay}
          accessibilityRole="button"
          accessibilityLabel="Play video"
        >
          <Image source={{ uri: thumbnailUrl(video.id, compact ? 'hq' : 'maxres') }} placeholder={{ uri: thumbnailUrl(video.id, 'mq') }} placeholderContentFit="cover" style={StyleSheet.absoluteFill} contentFit="cover" />
          <View style={[StyleSheet.absoluteFill, styles.center, { backgroundColor: 'rgba(0,0,0,0.25)' }]} pointerEvents="none">
            <View style={[styles.bigPlay, { backgroundColor: t.colors.primary }]}>
              <Ionicons name={status === 'loading' || status === 'buffering' ? 'hourglass' : 'play'} size={40} color={t.colors.onPrimary} />
            </View>
            {passThrough ? (
              <AppText variant="label" color="#fff" style={styles.hint}>
                Tap the video once more to start
              </AppText>
            ) : null}
          </View>
        </Pressable>
      ) : null}

      {/* Control layer after the first play. */}
      {started && !error ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          {/* Paused or finished: hide YouTube's own pause screen (it suggests other videos). */}
          {status === 'paused' || status === 'ended' || status === 'cued' ? (
            <Image source={{ uri: thumbnailUrl(video.id, compact ? 'hq' : 'maxres') }} placeholder={{ uri: thumbnailUrl(video.id, 'mq') }} placeholderContentFit="cover" style={StyleSheet.absoluteFill} contentFit="cover" pointerEvents="none" />
          ) : null}
          {/* Three invisible tap zones: double-tap a side to skip, tap the middle to play/pause. */}
          <View style={[StyleSheet.absoluteFill, styles.zones]}>
            <Pressable style={styles.zone} onPress={() => onZonePress('left')} accessibilityLabel={`Double-tap to go back ${APP_CONFIG.skipSeconds} seconds`} />
            <Pressable style={styles.zone} onPress={() => onZonePress('center')} accessibilityLabel={playing ? 'Pause' : 'Play'} />
            <Pressable style={styles.zone} onPress={() => onZonePress('right')} accessibilityLabel={`Double-tap to skip ${APP_CONFIG.skipSeconds} seconds`} />
          </View>
          {ripple ? (
            <Animated.View
              key={ripple.key}
              pointerEvents="none"
              style={[styles.ripple, ripple.side === 'left' ? styles.rippleLeft : styles.rippleRight, { opacity: rippleOpacity }]}
            >
              <Ionicons name={ripple.side === 'left' ? 'play-back' : 'play-forward'} size={30} color="#fff" />
              <AppText variant="label" color="#fff">
                {APP_CONFIG.skipSeconds}s
              </AppText>
            </Animated.View>
          ) : null}

          {showControls ? (
            <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
              <LinearGradient colors={['rgba(0,0,0,0.45)', 'transparent', 'transparent', 'rgba(0,0,0,0.6)']} style={StyleSheet.absoluteFill} pointerEvents="none" />
              <View style={[StyleSheet.absoluteFill, styles.center, styles.row]} pointerEvents="box-none">
                {onPrev ? <RoundButton icon="play-skip-back" label="Previous video" size={iconSize} onPress={onPrev} /> : <View style={{ width: iconSize * 1.6 }} />}
                <RoundButton icon={playing ? 'pause' : 'play'} label={playing ? 'Pause' : 'Play'} size={iconSize * 1.5} onPress={togglePlay} filled={t.colors.primary} />
                {onNext ? <RoundButton icon="play-skip-forward" label="Next video" size={iconSize} onPress={onNext} /> : <View style={{ width: iconSize * 1.6 }} />}
              </View>
              <View style={[styles.bottom, compact && styles.bottomCompact]} pointerEvents="box-none">
                <AppText variant="caption" color="#fff" style={styles.time}>
                  {formatDuration(Math.floor(time)) || '0:00'} / {formatDuration(Math.floor(duration)) || '--:--'}
                </AppText>
                <ProgressBar value={time} max={duration} color={t.colors.accents[1]} onSeek={seek} />
                {canFullscreen ? (
                  <Pressable onPress={toggleFullscreen} hitSlop={10} accessibilityRole="button" accessibilityLabel="Full screen">
                    <Ionicons name="expand" size={22} color="#fff" />
                  </Pressable>
                ) : null}
              </View>
            </View>
          ) : null}
        </View>
      ) : null}

      {error ? (
        <View style={[StyleSheet.absoluteFill, styles.center, { backgroundColor: 'rgba(0,0,0,0.8)', padding: 20, gap: 12 }]}>
          <AppText variant="heading" color="#fff" center>
            Oops! This video can’t play here.
          </AppText>
          {onNext ? <RoundButton icon="play-skip-forward" label="Next video" size={40} onPress={onNext} filled={t.colors.primary} /> : null}
        </View>
      ) : null}
    </View>
  );
}

function RoundButton({ icon, label, onPress, size, filled }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void; size: number; filled?: string }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => [
        styles.round,
        { width: size * 1.6, height: size * 1.6, borderRadius: size, backgroundColor: filled ?? 'rgba(0,0,0,0.35)', transform: [{ scale: pressed ? 0.9 : 1 }] },
      ]}
    >
      <Ionicons name={icon} size={size} color="#fff" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { width: '100%', height: '100%', backgroundColor: '#000', overflow: 'hidden' },
  zones: { flexDirection: 'row' },
  zone: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', gap: 28 },
  bigPlay: { width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center', paddingLeft: 4 },
  hint: { marginTop: 14, backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
  round: { alignItems: 'center', justifyContent: 'center' },
  bottom: { position: 'absolute', left: 14, right: 14, bottom: 10, flexDirection: 'row', alignItems: 'center', gap: 12 },
  bottomCompact: { bottom: 18 },
  time: { minWidth: 86 },
  ripple: { position: 'absolute', top: '35%', width: 96, height: 96, borderRadius: 48, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  rippleLeft: { left: '10%' },
  rippleRight: { right: '10%' },
});
