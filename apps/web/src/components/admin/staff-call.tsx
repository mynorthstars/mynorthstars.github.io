'use client';

import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Phone, PhoneCall, PhoneOff, Video, VideoOff } from 'lucide-react';

import { adminFetch } from './admin-shell';
import { useFocusTrap } from '@/lib/use-focus-trap';

const POLL_MS = 1500;

const TR = {
  ar: {
    audioCall: 'مكالمة صوتية',
    videoCall: 'مكالمة فيديو',
    incomingCall: 'مكالمة واردة',
    accept: 'قبول',
    decline: 'رفض',
    ringing: 'جاري الاتصال…',
    connecting: 'جاري الاتصال بالصوت والصورة…',
    active: 'المكالمة جارية',
    ended: 'انتهت المكالمة',
    declined: 'تم رفض المكالمة',
    hangup: 'إنهاء',
    mute: 'كتم الصوت',
    unmute: 'إلغاء الكتم',
    camera: 'الكاميرا',
    mediaError: 'تعذر الوصول إلى الكاميرا أو الميكروفون. تحقق من الأذونات.',
    callError: 'تعذر إجراء المكالمة.',
    noAnswer: 'لم يتم الرد',
    openFallbackRoom: 'فتح غرفة بديلة (Jitsi)',
    networkNote: 'على شبكات الشركات قد تحتاج المكالمات إلى خادم TURN.',
    close: 'إغلاق'
  },
  en: {
    audioCall: 'Audio call',
    videoCall: 'Video call',
    incomingCall: 'Incoming call',
    accept: 'Accept',
    decline: 'Decline',
    ringing: 'Calling…',
    connecting: 'Connecting audio & video…',
    active: 'Call in progress',
    ended: 'Call ended',
    declined: 'Call declined',
    hangup: 'Hang up',
    mute: 'Mute',
    unmute: 'Unmute',
    camera: 'Camera',
    mediaError: 'Could not access the camera or microphone. Check permissions.',
    callError: 'Could not start the call.',
    noAnswer: 'No answer',
    openFallbackRoom: 'Open fallback room (Jitsi)',
    networkNote: 'On strict corporate networks calls may require a TURN server.',
    close: 'Close'
  }
};

interface CallInfo {
  id: string;
  thread_id: string;
  caller_id: string;
  callee_id: string;
  kind: 'audio' | 'video';
  status: 'ringing' | 'accepted' | 'declined' | 'ended';
  offer?: string | null;
  answer?: string | null;
}

interface IncomingCall {
  id: string;
  thread_id: string;
  kind: 'audio' | 'video';
  caller_email?: string;
  thread_title?: string;
}

type Phase = 'idle' | 'outgoing' | 'connecting' | 'active';

export function StaffCall({
  threadId,
  calleeId,
  calleeLabel,
  lang
}: {
  threadId: string | null;
  calleeId: string | null;
  calleeLabel: string;
  lang: 'ar' | 'en';
}) {
  const t = TR[lang];
  const [incoming, setIncoming] = useState<IncomingCall | null>(null);
  const [call, setCall] = useState<CallInfo | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [kind, setKind] = useState<'audio' | 'video'>('audio');
  const [peerLabel, setPeerLabel] = useState('');
  const [error, setError] = useState('');
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const seenIceRef = useRef<Set<string>>(new Set());
  const callRef = useRef<CallInfo | null>(null);
  const phaseRef = useRef<Phase>('idle');
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const startedAtRef = useRef<string>('');

  useEffect(() => {
    callRef.current = call;
  }, [call]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = remoteStream;
  }, [remoteStream, phase]);

  const cleanup = () => {
    pcRef.current?.close();
    pcRef.current = null;
    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    localStreamRef.current = null;
    seenIceRef.current = new Set();
    setRemoteStream(null);
    setCall(null);
    setPhase('idle');
    setMuted(false);
    setCameraOff(false);
  };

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

  const createPeer = async (callId: string) => {
    const pc = new RTCPeerConnection({ iceServers: await iceServers() });
    pcRef.current = pc;
    seenIceRef.current = new Set();
    pc.onicecandidate = (event) => {
      if (!event.candidate) return;
      adminFetch(`/staff/calls/${callId}/ice`, {
        method: 'POST',
        body: JSON.stringify({ candidate: JSON.stringify(event.candidate) })
      }).catch(() => {
        /* candidate may be best-effort */
      });
    };
    pc.ontrack = (event) => {
      setRemoteStream(event.streams[0] || new MediaStream([event.track]));
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') setPhase('active');
      if (['failed', 'disconnected', 'closed'].includes(pc.connectionState)) {
        // Updaters must stay pure – decide outside setPhase.
        if (phaseRef.current !== 'idle') {
          setError(t.callError);
          cleanup();
        }
      }
    };
    return pc;
  };

  const startCall = async (callKind: 'audio' | 'video') => {
    if (!threadId || !calleeId) return;
    setError('');
    setKind(callKind);
    setPeerLabel(calleeLabel);
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('media');
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: callKind === 'video'
      });
      localStreamRef.current = stream;
      const res = await adminFetch('/staff/calls', {
        method: 'POST',
        body: JSON.stringify({ thread_id: threadId, callee_id: calleeId, kind: callKind })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.call) throw new Error(data.error || 'call');
      const callId = data.call.id as string;
      startedAtRef.current = new Date().toISOString();
      const pc = await createPeer(callId);
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await adminFetch(`/staff/calls/${callId}/offer`, {
        method: 'PUT',
        body: JSON.stringify({ offer: JSON.stringify(offer) })
      });
      setCall({
        id: callId,
        thread_id: threadId,
        caller_id: '',
        callee_id: calleeId,
        kind: callKind,
        status: 'ringing'
      });
      setPhase('outgoing');
    } catch {
      cleanup();
      setError(t.mediaError);
    }
  };

  const acceptCall = async () => {
    if (!incoming) return;
    setError('');
    setKind(incoming.kind);
    setPeerLabel(incoming.caller_email || '');
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('media');
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: incoming.kind === 'video'
      });
      localStreamRef.current = stream;
      const res = await adminFetch(`/staff/calls/${incoming.id}`);
      if (!res.ok) throw new Error('call');
      const data = await res.json();
      const info: CallInfo = data.call;
      if (!info?.offer) throw new Error('offer');
      const pc = await createPeer(info.id);
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));
      await pc.setRemoteDescription(JSON.parse(info.offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      await adminFetch(`/staff/calls/${info.id}/answer`, {
        method: 'PUT',
        body: JSON.stringify({ answer: JSON.stringify(answer) })
      });
      setCall(info);
      setIncoming(null);
      setPhase('connecting');
    } catch {
      cleanup();
      setError(t.mediaError);
    }
  };

  const declineCall = async () => {
    if (!incoming) return;
    await adminFetch(`/staff/calls/${incoming.id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status: 'declined' })
    }).catch(() => {});
    setIncoming(null);
  };

  const endCall = async () => {
    const current = callRef.current;
    if (current) {
      await adminFetch(`/staff/calls/${current.id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: 'ended' })
      }).catch(() => {});
    }
    cleanup();
  };

  // Keyboard users stay inside the call overlay; Escape hangs up.
  useFocusTrap(Boolean(call) && phase !== 'idle', overlayRef, endCall);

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

  // Poll for incoming calls while nothing is active.
  useEffect(() => {
    const timer = setInterval(async () => {
      if (callRef.current || phaseRef.current !== 'idle') return;
      try {
        const res = await adminFetch('/staff/calls/incoming');
        if (!res.ok) return;
        const data = await res.json();
        if (data.call) setIncoming(data.call);
        else setIncoming(null);
      } catch {
        /* retry next tick */
      }
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  // While a call is pending: pick up the answer, or notice decline/end.
  useEffect(() => {
    if (!call || (phase !== 'outgoing' && phase !== 'connecting')) return;
    const timer = setInterval(async () => {
      try {
        const res = await adminFetch(`/staff/calls/${call.id}`);
        if (!res.ok) return;
        const data = await res.json();
        const info: CallInfo = data.call;
        if (!info) return;
        if (info.status === 'declined' || info.status === 'ended') {
          setError(t.noAnswer);
          cleanup();
          return;
        }
        if (phase === 'outgoing' && info.answer) {
          await pcRef.current?.setRemoteDescription(JSON.parse(info.answer));
          setPhase('connecting');
        }
      } catch {
        /* retry next tick */
      }
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [call, phase]);

  // Exchange ICE candidates.
  useEffect(() => {
    if (!call || phase === 'idle') return;
    const timer = setInterval(async () => {
      try {
        const res = await adminFetch(`/staff/calls/${call.id}/ice`);
        if (!res.ok) return;
        const data = await res.json();
        for (const row of data.candidates || []) {
          if (seenIceRef.current.has(row.id)) continue;
          seenIceRef.current.add(row.id);
          try {
            await pcRef.current?.addIceCandidate(JSON.parse(row.candidate));
          } catch {
            /* ignore bad candidate */
          }
        }
      } catch {
        /* retry next tick */
      }
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [call, phase]);

  // Stop media when the component unmounts.
  useEffect(() => {
    return () => {
      pcRef.current?.close();
      localStreamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  return (
    <>
      {/* Call buttons for the active direct thread */}
      {threadId && calleeId && !call && !incoming && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => startCall('audio')}
            aria-label={t.audioCall}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-emerald-200 bg-white text-emerald-700 transition-colors hover:bg-emerald-50"
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => startCall('video')}
            aria-label={t.videoCall}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-emerald-200 bg-white text-emerald-700 transition-colors hover:bg-emerald-50"
          >
            <Video className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Errors that outlive the overlay (call ended, media permission, ...) */}
      {!call && error && (
        <div
          role="alert"
          className="fixed bottom-4 end-4 z-[90] flex max-w-xs items-start gap-2 rounded-xl border border-red-200 bg-white p-3 text-xs font-bold text-red-600 shadow-lg"
        >
          <span>{error}</span>
          <button
            onClick={() => setError('')}
            aria-label={t.close}
            className="ms-auto text-red-400 hover:text-red-600"
          >
            ✕
          </button>
        </div>
      )}

      {/* Incoming call */}
      {incoming && (
        <div
          role="alertdialog"
          aria-label={t.incomingCall}
          className="fixed top-20 end-4 z-[90] w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-emerald-200 bg-white p-4 shadow-xl"
        >
          <p className="mb-1 text-sm font-bold text-ocean-800">
            {t.incomingCall} – <span dir="ltr">{incoming.caller_email || ''}</span>
          </p>
          <p className="mb-3 text-xs text-ocean-400">
            {incoming.kind === 'video' ? t.videoCall : t.audioCall}
          </p>
          <div className="flex gap-2">
            <button
              onClick={acceptCall}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" /> {t.accept}
            </button>
            <button
              onClick={declineCall}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-red-200 px-4 py-2 text-xs font-bold text-red-600 hover:bg-red-50"
            >
              <PhoneOff className="h-3.5 w-3.5" aria-hidden="true" /> {t.decline}
            </button>
          </div>
        </div>
      )}

      {/* Active call overlay */}
      {call && phase !== 'idle' && (
        <div
          ref={overlayRef}
          role="dialog"
          aria-modal="true"
          aria-label={t.active}
          data-testid="call-overlay"
          tabIndex={-1}
          className="fixed inset-0 z-[95] flex flex-col items-center justify-center bg-ocean-900/95 p-6 text-white focus:outline-none"
        >
          <p className="mb-2 font-display text-lg font-bold">{peerLabel || calleeLabel}</p>
          <p className="mb-4 text-sm text-sand-100/70">
            {phase === 'outgoing' ? t.ringing : phase === 'connecting' ? t.connecting : t.active}
          </p>
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            data-testid="remote-video"
            className={
              kind === 'video' ? 'mb-6 w-full max-w-xl rounded-2xl bg-black' : 'h-0 w-0 opacity-0'
            }
          />
          <div className="flex items-center gap-3">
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
              onClick={endCall}
              aria-label={t.hangup}
              className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-red-600 text-white transition-colors hover:bg-red-700"
            >
              <PhoneOff className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          {error && (
            <div className="mt-4 text-center">
              <p className="text-sm font-bold text-red-300">{error}</p>
              <a
                href={'https://meet.jit.si/northstars-' + (threadId || 'staff')}
                target="_blank"
                rel="noopener"
                className="mt-2 inline-block text-xs font-bold text-sand-100 underline hover:no-underline"
              >
                {t.openFallbackRoom}
              </a>
            </div>
          )}
          <p className="mt-6 max-w-sm text-center text-[11px] text-sand-100/50">{t.networkNote}</p>
        </div>
      )}
    </>
  );
}
