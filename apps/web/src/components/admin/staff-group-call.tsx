'use client';

import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, PhoneOff, Users, Video, VideoOff } from 'lucide-react';

import { adminFetch, getStoredAdminUser } from './admin-shell';
import { useFocusTrap } from '@/lib/use-focus-trap';

const POLL_MS = 1500;

const TR = {
  ar: {
    groupCall: 'مكالمة جماعية',
    joining: 'جاري الانضمام…',
    participants: 'المشاركون',
    full: 'الغرفة ممتلئة (الحد ٦ مشاركين).',
    mediaError: 'تعذر الوصول إلى الكاميرا أو الميكروفون. تحقق من الأذونات.',
    callError: 'تعذر بدء المكالمة الجماعية.',
    leave: 'مغادرة',
    mute: 'كتم',
    unmute: 'إلغاء الكتم',
    camera: 'الكاميرا',
    waiting: 'بانتظار انضمام الآخرين…',
    ended: 'انتهت المكالمة',
    you: 'أنت'
  },
  en: {
    groupCall: 'Group call',
    joining: 'Joining…',
    participants: 'Participants',
    full: 'Room is full (max 6 participants).',
    mediaError: 'Could not access the camera or microphone. Check permissions.',
    callError: 'Could not start the group call.',
    leave: 'Leave',
    mute: 'Mute',
    unmute: 'Unmute',
    camera: 'Camera',
    waiting: 'Waiting for others to join…',
    ended: 'Call ended',
    you: 'You'
  }
};

interface Participant {
  id: string;
  email: string;
  name?: string;
}

interface PeerRow {
  id: string;
  from_user: string;
  to_user: string;
  offer?: string | null;
  answer?: string | null;
}

interface RoomState {
  room: { id: string; thread_id: string; kind: 'audio' | 'video'; status: string };
  participants: Participant[];
  peers: PeerRow[];
}

interface PeerEntry {
  pc: RTCPeerConnection;
  peerId?: string;
  pendingIce: RTCIceCandidateInit[];
  /** Remote candidates received before the remote description was set. */
  pendingRemoteIce: RTCIceCandidateInit[];
  seenIce: Set<string>;
  remoteSet: boolean;
}

export function StaffGroupCall({ threadId, lang }: { threadId: string | null; lang: 'ar' | 'en' }) {
  const t = TR[lang];
  const [inRoom, setInRoom] = useState(false);
  const [kind, setKind] = useState<'audio' | 'video'>('video');
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState('');
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);

  const roomIdRef = useRef<string | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peersRef = useRef<Map<string, PeerEntry>>(new Map());
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (localVideoRef.current && localStream) localVideoRef.current.srcObject = localStream;
  }, [localStream, inRoom]);

  const iceServers = async (): Promise<RTCIceServer[]> => {
    try {
      const res = await adminFetch('/rtc/ice');
      if (!res.ok) throw new Error('ice');
      const data = await res.json();
      return data.iceServers || [{ urls: 'stun:stun.cloudflare.com:3478' }];
    } catch {
      return [{ urls: 'stun:stun.cloudflare.com:3478' }];
    }
  };

  const postIce = (peerId: string, candidate: RTCIceCandidate) => {
    adminFetch(`/staff/call-rooms/${roomIdRef.current}/peers/${peerId}/ice`, {
      method: 'POST',
      body: JSON.stringify({ candidate: JSON.stringify(candidate) })
    }).catch(() => {
      /* best effort */
    });
  };

  const creatingRef = useRef<Map<string, Promise<PeerEntry | undefined>>>(new Map());
  const pollingRef = useRef(false);

  const createPeer = async (
    userId: string,
    offer?: string,
    peerId?: string
  ): Promise<PeerEntry | undefined> => {
    const existing = peersRef.current.get(userId);
    if (existing) return existing;
    // Deduplicate concurrent creations for the same participant.
    const pending = creatingRef.current.get(userId);
    if (pending) return pending;

    const task = (async (): Promise<PeerEntry | undefined> => {
      try {
        return await createPeerNow(userId, offer, peerId);
      } catch {
        // Let the next poll retry instead of leaving a broken entry forever.
        peersRef.current.get(userId)?.pc.close();
        peersRef.current.delete(userId);
        return undefined;
      } finally {
        creatingRef.current.delete(userId);
      }
    })();
    creatingRef.current.set(userId, task);
    return task;
  };

  const createPeerNow = async (userId: string, offer?: string, peerId?: string) => {
    const pc = new RTCPeerConnection({ iceServers: await iceServers() });
    const entry: PeerEntry = {
      pc,
      peerId,
      pendingIce: [],
      pendingRemoteIce: [],
      seenIce: new Set(),
      remoteSet: false
    };
    peersRef.current.set(userId, entry);

    const stream = localStreamRef.current;
    if (stream) stream.getTracks().forEach((track) => pc.addTrack(track, stream));

    pc.ontrack = (event) => {
      const remote = event.streams[0] || new MediaStream([event.track]);
      setRemoteStreams((prev) => ({ ...prev, [userId]: remote }));
    };
    pc.onicecandidate = (event) => {
      if (!event.candidate) return;
      if (entry.peerId) postIce(entry.peerId, event.candidate);
      else entry.pendingIce.push(event.candidate.toJSON());
    };

    const flushRemoteIce = async () => {
      for (const candidate of entry.pendingRemoteIce) {
        try {
          await entry.pc.addIceCandidate(candidate);
        } catch {
          /* ignore */
        }
      }
      entry.pendingRemoteIce = [];
    };

    if (offer) {
      // Answerer: peer row already exists (created by the initiator).
      await pc.setRemoteDescription(JSON.parse(offer));
      entry.remoteSet = true;
      await flushRemoteIce();
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      await adminFetch(`/staff/call-rooms/${roomIdRef.current}/peers/${peerId}`, {
        method: 'PUT',
        body: JSON.stringify({ answer: JSON.stringify(answer) })
      });
    } else {
      // Initiator: create the offer and publish it.
      const localOffer = await pc.createOffer();
      await pc.setLocalDescription(localOffer);
      const res = await adminFetch(`/staff/call-rooms/${roomIdRef.current}/peers`, {
        method: 'POST',
        body: JSON.stringify({ to_user: userId, offer: JSON.stringify(localOffer) })
      });
      const data = await res.json().catch(() => ({}));
      if (data.peer_id) {
        entry.peerId = data.peer_id;
        entry.pendingIce.forEach((candidate) => {
          adminFetch(`/staff/call-rooms/${roomIdRef.current}/peers/${entry.peerId}/ice`, {
            method: 'POST',
            body: JSON.stringify({ candidate: JSON.stringify(candidate) })
          }).catch(() => {});
        });
        entry.pendingIce = [];
      }
    }
    return entry;
  };

  const join = async (callKind: 'audio' | 'video') => {
    if (!threadId) return;
    setError('');
    setJoining(true);
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('media');
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: callKind === 'video'
      });
      localStreamRef.current = stream;
      setLocalStream(stream);
      const res = await adminFetch('/staff/call-rooms', {
        method: 'POST',
        body: JSON.stringify({ thread_id: threadId, kind: callKind })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        stream.getTracks().forEach((track) => track.stop());
        localStreamRef.current = null;
        setLocalStream(null);
        setError(data.error === 'room_full' ? t.full : t.callError);
        return;
      }
      roomIdRef.current = data.room.id;
      setKind(data.room.kind);
      setParticipants(data.participants || []);
      setInRoom(true);
      // Peer offers are created only by the polling loop's deterministic rule
      // (smaller user id initiates), so both sides never offer at once.
    } catch {
      // Never leave the camera/microphone running after a failed join.
      localStreamRef.current?.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
      setLocalStream(null);
      setError(t.mediaError);
    } finally {
      setJoining(false);
    }
  };

  const closeAll = () => {
    peersRef.current.forEach((entry) => entry.pc.close());
    peersRef.current = new Map();
    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    localStreamRef.current = null;
    setLocalStream(null);
    setRemoteStreams({});
    setParticipants([]);
    roomIdRef.current = null;
    setInRoom(false);
    setMuted(false);
    setCameraOff(false);
  };

  const leave = async () => {
    if (roomIdRef.current) {
      await adminFetch(`/staff/call-rooms/${roomIdRef.current}/leave`, {
        method: 'PUT'
      }).catch(() => {});
    }
    closeAll();
  };

  // Keyboard users stay inside the call overlay; Escape leaves the call.
  useFocusTrap(inRoom, overlayRef, () => {
    void leave();
  });

  // Room polling: participants, offers addressed to me, answers to my offers, ICE.
  useEffect(() => {
    if (!inRoom) return;
    const timer = setInterval(async () => {
      const roomId = roomIdRef.current;
      // Never let two poll invocations overlap: they would double-answer offers.
      if (!roomId || pollingRef.current) return;
      pollingRef.current = true;
      try {
        const res = await adminFetch(`/staff/call-rooms/${roomId}`);
        if (!res.ok) return;
        const state: RoomState = await res.json();
        if (state.room.status === 'ended') {
          setError(t.ended);
          closeAll();
          return;
        }
        setParticipants(state.participants);
        // Drop peers/tiles for participants who left, otherwise their video
        // freezes forever and a rejoin reuses a dead peer connection.
        const activeIds = new Set(state.participants.map((p) => p.id));
        peersRef.current.forEach((entry, userId) => {
          if (!activeIds.has(userId)) {
            entry.pc.close();
            peersRef.current.delete(userId);
          }
        });
        setRemoteStreams((prev) => {
          const next: Record<string, MediaStream> = {};
          let changed = false;
          for (const [id, stream] of Object.entries(prev)) {
            if (activeIds.has(id)) next[id] = stream;
            else changed = true;
          }
          return changed ? next : prev;
        });
        const myId = getStoredAdminUser()?.id || '';

        // Every pair without a signaling row is initiated by the user with
        // the smaller id – deterministic, so both sides never offer at once.
        for (const p of state.participants) {
          if (p.id === myId) continue;
          const hasRow = state.peers.some(
            (pe) =>
              (pe.from_user === myId && pe.to_user === p.id) ||
              (pe.from_user === p.id && pe.to_user === myId)
          );
          if (!hasRow && myId && myId < p.id) await createPeer(p.id);
        }

        for (const peer of state.peers) {
          try {
            if (peer.to_user === myId && peer.offer && !peer.answer) {
              // Offer addressed to me – answer it once.
              const entry = peersRef.current.get(peer.from_user);
              if (!entry) await createPeer(peer.from_user, peer.offer, peer.id);
            } else if (peer.from_user === myId && peer.answer) {
              // My offer was answered.
              const entry = peersRef.current.get(peer.to_user);
              if (entry && !entry.remoteSet) {
                await entry.pc.setRemoteDescription(JSON.parse(peer.answer));
                entry.remoteSet = true;
                for (const candidate of entry.pendingRemoteIce) {
                  try {
                    await entry.pc.addIceCandidate(candidate);
                  } catch {
                    /* ignore */
                  }
                }
                entry.pendingRemoteIce = [];
              }
            }

            // ICE exchange for this pair.
            const otherId = peer.from_user === myId ? peer.to_user : peer.from_user;
            const entry = peersRef.current.get(otherId);
            if (!entry) continue;
            if (!entry.peerId) entry.peerId = peer.id;
            const iceRes = await adminFetch(`/staff/call-rooms/${roomId}/peers/${peer.id}/ice`);
            if (iceRes.ok) {
              const iceData = await iceRes.json();
              for (const row of iceData.candidates || []) {
                if (entry.seenIce.has(row.id)) continue;
                entry.seenIce.add(row.id);
                const candidate = JSON.parse(row.candidate) as RTCIceCandidateInit;
                if (!entry.remoteSet) {
                  // Cannot add before the remote description – queue instead of
                  // dropping it (was the likely reason a mesh link never formed).
                  entry.pendingRemoteIce.push(candidate);
                } else {
                  try {
                    await entry.pc.addIceCandidate(candidate);
                  } catch {
                    /* ignore */
                  }
                }
              }
            }
          } catch {
            /* one bad pair must not stop the others */
          }
        }
      } catch {
        /* retry next tick */
      } finally {
        pollingRef.current = false;
      }
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [inRoom]);

  // Cleanup on unmount.
  useEffect(() => {
    return () => {
      peersRef.current.forEach((entry) => entry.pc.close());
      localStreamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const toggleMute = () => {
    const enabled = !muted;
    localStreamRef.current?.getAudioTracks().forEach((track) => {
      track.enabled = !enabled;
    });
    setMuted(enabled);
  };

  const toggleCamera = () => {
    const enabled = !cameraOff;
    localStreamRef.current?.getVideoTracks().forEach((track) => {
      track.enabled = !enabled;
    });
    setCameraOff(enabled);
  };

  const remoteEntries = Object.entries(remoteStreams);

  return (
    <>
      {!inRoom && error && (
        <p role="alert" className="mt-1 text-xs font-bold text-red-600">
          {error}
        </p>
      )}

      {!inRoom && threadId && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => join('audio')}
            disabled={joining}
            aria-label={t.groupCall + ' (audio)'}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-ocean-200 bg-white px-3 text-xs font-bold text-ocean-700 transition-colors hover:bg-ocean-50 disabled:opacity-50"
          >
            <Users className="h-4 w-4" aria-hidden="true" />
            {joining ? t.joining : t.groupCall}
          </button>
          <button
            type="button"
            onClick={() => join('video')}
            disabled={joining}
            aria-label={t.groupCall + ' (video)'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-ocean-200 bg-white text-ocean-700 transition-colors hover:bg-ocean-50 disabled:opacity-50"
          >
            <Video className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {inRoom && (
        <div
          ref={overlayRef}
          role="dialog"
          aria-modal="true"
          aria-label={t.groupCall}
          data-testid="group-call-overlay"
          tabIndex={-1}
          className="fixed inset-0 z-[95] flex flex-col bg-ocean-900/95 p-4 text-white sm:p-6 focus:outline-none"
        >
          <div className="mb-3 flex items-center justify-between">
            <p className="font-display text-sm font-bold">
              {t.participants}: {participants.length}/6
            </p>
            {error && <p className="text-xs font-bold text-red-300">{error}</p>}
          </div>

          <div className="grid flex-1 auto-rows-fr grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-3">
            {/* Local tile */}
            <div className="relative overflow-hidden rounded-2xl bg-black/40">
              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                className={kind === 'video' ? 'h-full w-full object-cover' : 'h-0 w-0'}
              />
              <span className="absolute bottom-2 start-2 rounded-full bg-black/50 px-2 py-0.5 text-[10px] font-bold">
                {t.you}
              </span>
            </div>
            {remoteEntries.map(([userId, stream]) => (
              <RemoteTile
                key={userId}
                stream={stream}
                participant={participants.find((p) => p.id === userId)}
              />
            ))}
            {remoteEntries.length === 0 && (
              <div className="col-span-2 flex items-center justify-center rounded-2xl border border-white/10 text-xs text-sand-100/60 sm:col-span-2">
                {t.waiting}
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center justify-center gap-3">
            <button
              onClick={toggleMute}
              aria-label={muted ? t.unmute : t.mute}
              className={`inline-flex h-12 w-12 items-center justify-center rounded-full transition-colors ${
                muted ? 'bg-red-600 text-white' : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              {muted ? (
                <MicOff className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Mic className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
            {kind === 'video' && (
              <button
                onClick={toggleCamera}
                aria-label={t.camera}
                className={`inline-flex h-12 w-12 items-center justify-center rounded-full transition-colors ${
                  cameraOff ? 'bg-red-600 text-white' : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                {cameraOff ? (
                  <VideoOff className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Video className="h-5 w-5" aria-hidden="true" />
                )}
              </button>
            )}
            <button
              onClick={leave}
              aria-label={t.leave}
              data-testid="group-call-leave"
              className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-red-600 text-white transition-colors hover:bg-red-700"
            >
              <PhoneOff className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}

/** One remote participant tile – attaches the stream and detects real frames. */
function RemoteTile({ stream, participant }: { stream: MediaStream; participant?: Participant }) {
  const ref = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream;
  }, [stream]);
  return (
    <div className="relative overflow-hidden rounded-2xl bg-black/40">
      <video
        ref={ref}
        autoPlay
        playsInline
        data-testid="group-remote-video"
        className="h-full w-full object-cover"
      />
      <span className="absolute bottom-2 start-2 rounded-full bg-black/50 px-2 py-0.5 text-[10px] font-bold">
        {participant?.name || participant?.email || '…'}
      </span>
    </div>
  );
}
