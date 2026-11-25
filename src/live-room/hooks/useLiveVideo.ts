import { AndroidAudioTypePresets, AudioSession } from '@livekit/react-native';
import {
  Room,
  RoomEvent,
  Track,
  VideoQuality,
  type RemoteParticipant,
  type RemoteTrack,
  type RemoteTrackPublication,
  type VideoTrack,
} from 'livekit-client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useRealtimeStore } from '@/shared/realtime/socketClient';
import { hasNativeWebRTC, liveRoomAccess } from '../lib/liveKit';

export type VideoStatus =
  | 'unsupported'
  | 'offline'
  | 'connecting'
  | 'reconnecting'
  | 'playing';
export type VideoQualityPref = 'auto' | 'low' | 'medium' | 'high';

export const QUALITY_OPTIONS: { key: VideoQualityPref; label: string }[] = [
  { key: 'auto', label: 'Auto' },
  { key: 'low', label: '360p' },
  { key: 'medium', label: '720p' },
  { key: 'high', label: '1080p' },
];

const RETRY_MS = 3000;
/** Los moderadores entran como `speaker-…`: su cámara no reemplaza la del organizador. */
const isModerator = (p: RemoteParticipant) => p.identity.startsWith('speaker-');

/**
 * Espectador del en vivo (port de frontend/src/hooks/useLiveViewer.ts): con transmisión
 * entra a la sala de video del organizador SOLO para recibir, y avisa `live:join` / `live:leave`
 * por Socket.io para el contador 👁.
 */
export function useLiveVideo(isLive: boolean, cameraMain: boolean) {
  const socket = useRealtimeStore(s => s.socket);
  const [screen, setScreen] = useState<VideoTrack | null>(null);
  const [camera, setCamera] = useState<VideoTrack | null>(null);
  const [status, setStatus] = useState<
    'connecting' | 'reconnecting' | 'playing'
  >('connecting');
  const [muted, setMutedState] = useState(false);
  const [quality, setQualityState] = useState<VideoQualityPref>('auto');
  const videos = useRef(new Map<RemoteTrackPublication, 'screen' | 'camera'>());
  const audios = useRef(new Set<RemoteTrackPublication>());
  const prefs = useRef({
    muted: false,
    quality: 'auto' as VideoQualityPref,
    cameraMain,
    background: AppState.currentState !== 'active',
  });

  /** Capa de cada video (principal / recuadro), audio silenciado y pausa en segundo plano. */
  const apply = useCallback(() => {
    const p = prefs.current;
    for (const [pub, source] of videos.current) {
      try {
        if (p.background) {
          pub.setEnabled(false);
          continue;
        }
        pub.setEnabled(true);
        const main = (source === 'camera') === p.cameraMain;
        const q =
          p.quality === 'low'
            ? VideoQuality.LOW
            : p.quality === 'medium'
            ? VideoQuality.MEDIUM
            : VideoQuality.HIGH;
        pub.setVideoQuality(main ? q : VideoQuality.LOW);
      } catch {
        /* pista ya desuscrita */
      }
    }
    for (const pub of audios.current) {
      try {
        pub.setEnabled(!p.muted);
      } catch {
        /* pista ya desuscrita */
      }
    }
  }, []);

  const setMuted = useCallback(
    (v: boolean) => {
      setMutedState(v);
      prefs.current.muted = v;
      apply();
    },
    [apply],
  );
  const setQuality = useCallback(
    (q: VideoQualityPref) => {
      setQualityState(q);
      prefs.current.quality = q;
      apply();
    },
    [apply],
  );

  useEffect(() => {
    prefs.current.cameraMain = cameraMain;
    apply();
  }, [cameraMain, apply]);

  // En segundo plano se deja de recibir video (el audio sigue).
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      prefs.current.background = state !== 'active';
      apply();
    });
    return () => sub.remove();
  }, [apply]);

  // Contador 👁 de la sala.
  useEffect(() => {
    if (!socket || !isLive) return;
    const join = () => socket.emit('live:join');
    join();
    socket.on('connect', join);
    return () => {
      socket.off('connect', join);
      socket.emit('live:leave');
    };
  }, [socket, isLive]);

  useEffect(() => {
    if (!hasNativeWebRTC || !socket || !isLive) return;
    const videoPubs = videos.current;
    const audioPubs = audios.current;
    let cancelled = false;
    let retry: ReturnType<typeof setTimeout> | undefined;
    const room = new Room({ adaptiveStream: false, dynacast: false });

    const refresh = () => {
      const hasTracks = [...room.remoteParticipants.values()].some(
        p => p.trackPublications.size > 0,
      );
      setStatus(hasTracks ? 'playing' : 'connecting');
    };

    room.on(
      RoomEvent.TrackSubscribed,
      (
        track: RemoteTrack,
        pub: RemoteTrackPublication,
        participant: RemoteParticipant,
      ) => {
        if (track.kind === Track.Kind.Audio) {
          audioPubs.add(pub);
          apply();
          setStatus('playing');
          return;
        }
        if (track.kind !== Track.Kind.Video || isModerator(participant)) return;
        if (pub.source === Track.Source.ScreenShare) {
          videoPubs.set(pub, 'screen');
          setScreen(track as VideoTrack);
        } else if (pub.source === Track.Source.Camera) {
          videoPubs.set(pub, 'camera');
          setCamera(track as VideoTrack);
        }
        apply();
        setStatus('playing');
      },
    );
    room.on(
      RoomEvent.TrackUnsubscribed,
      (track: RemoteTrack, pub: RemoteTrackPublication) => {
        audioPubs.delete(pub);
        videoPubs.delete(pub);
        if (track.kind === Track.Kind.Video) {
          setScreen(s => (s === track ? null : s));
          setCamera(c => (c === track ? null : c));
        }
        refresh();
      },
    );
    room.on(RoomEvent.Reconnecting, () => setStatus('reconnecting'));
    room.on(RoomEvent.Reconnected, refresh);
    // El servidor de video cerró la conexión: permiso nuevo y se vuelve a entrar.
    room.on(RoomEvent.Disconnected, () => {
      if (cancelled) return;
      setScreen(null);
      setCamera(null);
      videoPubs.clear();
      audioPubs.clear();
      setStatus('reconnecting');
      clearTimeout(retry);
      retry = setTimeout(() => void connect(), RETRY_MS);
    });

    const connect = async () => {
      try {
        const { url, token } = await liveRoomAccess();
        if (cancelled) return;
        await room.connect(url, token, { autoSubscribe: true });
        if (cancelled) await room.disconnect();
      } catch {
        if (!cancelled) retry = setTimeout(() => void connect(), RETRY_MS);
      }
    };

    void (async () => {
      try {
        // Reproducción multimedia (altavoz, volumen de medios), no llamada de voz.
        await AudioSession.configureAudio({
          android: {
            preferredOutputList: ['speaker'],
            audioTypeOptions: AndroidAudioTypePresets.media,
          },
          ios: { defaultOutput: 'speaker' },
        });
        await AudioSession.startAudioSession();
      } catch {
        /* el audio igual intenta reproducirse */
      }
      void connect();
    })();

    return () => {
      cancelled = true;
      clearTimeout(retry);
      void room.disconnect();
      void AudioSession.stopAudioSession().catch(() => undefined);
      videoPubs.clear();
      audioPubs.clear();
      setScreen(null);
      setCamera(null);
      setStatus('connecting');
    };
  }, [socket, isLive, apply]);

  const active = Boolean(hasNativeWebRTC && socket && isLive);
  const videoStatus: VideoStatus = !hasNativeWebRTC
    ? 'unsupported'
    : active
    ? status
    : 'offline';
  return {
    screen: active ? screen : null,
    camera: active ? camera : null,
    status: videoStatus,
    muted,
    setMuted,
    quality,
    setQuality,
  };
}
