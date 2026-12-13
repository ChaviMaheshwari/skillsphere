import React, { useEffect, useRef, useState } from 'react';
import { Socket } from 'socket.io-client';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  PhoneOff,
  Monitor,
  SwitchCamera,
  Maximize2,
  Minimize2,
  Volume2,
  User,
  ShieldAlert,
  PhoneCall
} from 'lucide-react';

export interface CallData {
  targetUserId: string;
  targetUserName: string;
  targetUserAvatar: string;
  callType: 'voice' | 'video';
  isIncoming: boolean;
  jobId?: string;
  signal?: any;
}

interface CallOverlayProps {
  socket: Socket | null;
  currentUserId: string;
  currentUserName: string;
  callData: CallData | null;
  onCloseCall: () => void;
}

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export const CallOverlay: React.FC<CallOverlayProps> = ({
  socket,
  currentUserId,
  currentUserName,
  callData,
  onCloseCall,
}) => {
  if (!callData) return null;

  const [callStatus, setCallStatus] = useState<
    'ringing' | 'connecting' | 'connected' | 'ended' | 'rejected'
  >(callData.isIncoming ? 'ringing' : 'connecting');

  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(callData.callType === 'voice');
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [callDuration, setCallDuration] = useState(0);
  const [permissionError, setPermissionError] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const localAudioRef = useRef<HTMLAudioElement>(null);
  const remoteAudioRef = useRef<HTMLAudioElement>(null);

  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const screenTrackRef = useRef<MediaStreamTrack | null>(null);
  const originalVideoTrackRef = useRef<MediaStreamTrack | null>(null);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Format call duration MM:SS
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // 1. Initialize PeerConnection and local stream
  const setupMediaAndPeer = async () => {
    try {
      setPermissionError(null);
      let stream: MediaStream;

      try {
        const constraints: MediaStreamConstraints = {
          audio: true,
          video: callData.callType === 'video' ? { facingMode } : false,
        };
        stream = await navigator.mediaDevices.getUserMedia(constraints);
      } catch (mediaErr: any) {
        console.warn('Media access error with default constraints, checking fallback:', mediaErr);
        // If video failed, try fallback to audio only
        if (callData.callType === 'video') {
          try {
            stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
            setIsVideoOff(true);
          } catch (audioErr) {
            throw mediaErr;
          }
        } else {
          throw mediaErr;
        }
      }

      localStreamRef.current = stream;

      if (localVideoRef.current && callData.callType === 'video') {
        localVideoRef.current.srcObject = stream;
      }

      const pc = new RTCPeerConnection(ICE_SERVERS);
      peerConnectionRef.current = pc;

      // Add local tracks to peer connection
      stream.getTracks().forEach((track) => {
        pc.addTrack(track, stream);
      });

      // Track original video track for screen share toggle
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        originalVideoTrackRef.current = videoTrack;
      }

      // Remote stream track handler
      pc.ontrack = (event) => {
        console.log('Remote track received:', event.track.kind);
        const remoteStream = event.streams[0] || new MediaStream([event.track]);
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = remoteStream;
        }
        if (remoteAudioRef.current) {
          remoteAudioRef.current.srcObject = remoteStream;
        }
      };

      // ICE candidates
      pc.onicecandidate = (event) => {
        if (event.candidate && socket) {
          socket.emit('ice-candidate', {
            to: callData.targetUserId,
            candidate: event.candidate,
          });
        }
      };

      pc.onconnectionstatechange = () => {
        console.log('ICE connection state:', pc.connectionState);
        if (pc.connectionState === 'connected') {
          setCallStatus('connected');
          startTimer();
        } else if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
          setCallStatus('ended');
          setTimeout(() => handleEndCall(), 1500);
        }
      };

      return pc;
    } catch (err: any) {
      console.error('Error accessing camera/microphone:', err);
      const errMsg =
        err?.name === 'NotAllowedError' || err?.message?.includes('Permission denied')
          ? 'Camera or microphone access was denied by browser permissions.'
          : 'Unable to access camera or microphone. Please check your device permissions.';
      setPermissionError(errMsg);
      return null;
    }
  };

  const startTimer = () => {
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    timerIntervalRef.current = setInterval(() => {
      setCallDuration((prev) => prev + 1);
    }, 1000);
  };

  // Outgoing call initialization
  const initiateCall = async () => {
    const pc = await setupMediaAndPeer();
    if (!pc || !socket) return;

    try {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      socket.emit('call-user', {
        userToCall: callData.targetUserId,
        signalData: offer,
        from: currentUserId,
        callerName: currentUserName,
        callType: callData.callType,
        jobId: callData.jobId,
      });
    } catch (err) {
      console.error('Error creating offer:', err);
    }
  };

  // Accept incoming call
  const handleAcceptCall = async () => {
    setCallStatus('connecting');
    const pc = await setupMediaAndPeer();
    if (!pc || !socket || !callData.signal) return;

    try {
      await pc.setRemoteDescription(new RTCSessionDescription(callData.signal));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      socket.emit('accept-call', {
        to: callData.targetUserId,
        signal: answer,
      });
    } catch (err) {
      console.error('Error setting remote description/answer:', err);
    }
  };

  // Reject incoming call
  const handleRejectCall = () => {
    setCallStatus('rejected');
    if (socket) {
      socket.emit('reject-call', {
        to: callData.targetUserId,
        reason: 'Call declined by user',
      });
    }
    setTimeout(() => onCloseCall(), 1000);
  };

  // End Call
  const handleEndCall = () => {
    setCallStatus('ended');

    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
    }

    if (socket) {
      socket.emit('end-call', { to: callData.targetUserId });
    }

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
    }

    if (screenTrackRef.current) {
      screenTrackRef.current.stop();
    }

    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }

    setTimeout(() => onCloseCall(), 1200);
  };

  // Socket signaling listeners
  useEffect(() => {
    if (!socket) return;

    if (!callData.isIncoming) {
      initiateCall();
    }

    const handleCallAccepted = async (data: { signal: any }) => {
      console.log('Call accepted by remote user');
      setCallStatus('connected');
      startTimer();
      if (peerConnectionRef.current && data.signal) {
        try {
          if (peerConnectionRef.current.signalingState !== 'stable') {
            await peerConnectionRef.current.setRemoteDescription(
              new RTCSessionDescription(data.signal)
            );
          }
        } catch (e) {
          console.error('Error setting remote answer:', e);
        }
      }
    };

    const handleCallRejected = () => {
      setCallStatus('rejected');
      setTimeout(() => onCloseCall(), 1500);
    };

    const handleIceCandidate = async (data: { candidate: any }) => {
      if (peerConnectionRef.current && data.candidate) {
        try {
          await peerConnectionRef.current.addIceCandidate(
            new RTCIceCandidate(data.candidate)
          );
        } catch (e) {
          console.error('Error adding ICE candidate:', e);
        }
      }
    };

    const handleCallEnded = () => {
      setCallStatus('ended');
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
      }
      setTimeout(() => onCloseCall(), 1200);
    };

    socket.on('call_accepted', handleCallAccepted);
    socket.on('accept-call', handleCallAccepted);
    socket.on('call_rejected', handleCallRejected);
    socket.on('reject-call', handleCallRejected);
    socket.on('ice_candidate', handleIceCandidate);
    socket.on('ice-candidate', handleIceCandidate);
    socket.on('call_ended', handleCallEnded);
    socket.on('end-call', handleCallEnded);

    return () => {
      socket.off('call_accepted', handleCallAccepted);
      socket.off('accept-call', handleCallAccepted);
      socket.off('call_rejected', handleCallRejected);
      socket.off('reject-call', handleCallRejected);
      socket.off('ice_candidate', handleIceCandidate);
      socket.off('ice-candidate', handleIceCandidate);
      socket.off('call_ended', handleCallEnded);
      socket.off('end-call', handleCallEnded);
    };
  }, [socket]);

  // Controls: Mute/Unmute Mic
  const toggleMuteMic = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMicMuted(!audioTrack.enabled);
      }
    }
  };

  // Controls: Camera On/Off
  const toggleCamera = () => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoOff(!videoTrack.enabled);
      }
    }
  };

  // Controls: Switch Camera
  const switchCamera = async () => {
    if (callData.callType !== 'video' || !localStreamRef.current) return;
    const newFacingMode = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(newFacingMode);

    try {
      const newStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: newFacingMode },
      });
      const newVideoTrack = newStream.getVideoTracks()[0];

      if (peerConnectionRef.current) {
        const senders = peerConnectionRef.current.getSenders();
        const videoSender = senders.find((s) => s.track?.kind === 'video');
        if (videoSender) {
          videoSender.replaceTrack(newVideoTrack);
        }
      }

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = newStream;
      }

      localStreamRef.current.getVideoTracks().forEach((t) => t.stop());
      localStreamRef.current = newStream;
      originalVideoTrackRef.current = newVideoTrack;
    } catch (e) {
      console.error('Failed to switch camera:', e);
    }
  };

  // Controls: Screen Share
  const toggleScreenShare = async () => {
    if (!peerConnectionRef.current) return;

    if (isScreenSharing) {
      // Revert to original camera track
      const videoSender = peerConnectionRef.current
        .getSenders()
        .find((s) => s.track?.kind === 'video');

      if (videoSender && originalVideoTrackRef.current) {
        await videoSender.replaceTrack(originalVideoTrackRef.current);
        if (localVideoRef.current && localStreamRef.current) {
          localVideoRef.current.srcObject = localStreamRef.current;
        }
      }
      if (screenTrackRef.current) {
        screenTrackRef.current.stop();
      }
      setIsScreenSharing(false);
    } else {
      try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
        });
        const screenTrack = screenStream.getVideoTracks()[0];
        screenTrackRef.current = screenTrack;

        const videoSender = peerConnectionRef.current
          .getSenders()
          .find((s) => s.track?.kind === 'video');

        if (videoSender) {
          await videoSender.replaceTrack(screenTrack);
        } else {
          peerConnectionRef.current.addTrack(screenTrack, screenStream);
        }

        if (localVideoRef.current) {
          localVideoRef.current.srcObject = screenStream;
        }

        screenTrack.onended = () => {
          toggleScreenShare();
        };

        setIsScreenSharing(true);
      } catch (err) {
        console.error('Error starting screen share:', err);
      }
    }
  };

  // Controls: Fullscreen
  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(console.error);
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(console.error);
    }
  };

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 sm:p-6"
    >
      {/* Hidden Audio Elements for Remote & Local Audio */}
      <audio ref={remoteAudioRef} autoPlay />
      <audio ref={localAudioRef} autoPlay muted />

      {/* CALL CARD CONTAINER */}
      <div className="relative w-full max-w-4xl h-[85vh] bg-[#120e38] border border-purple-500/30 rounded-3xl overflow-hidden shadow-2xl flex flex-col justify-between">

        {/* TOP CALL HEADER */}
        <div className="absolute top-0 left-0 right-0 z-20 p-4 sm:p-6 flex items-center justify-between bg-gradient-to-b from-black/80 to-transparent">
          <div className="flex items-center gap-3">
            <img
              src={callData.targetUserAvatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=300&q=80'}
              alt={callData.targetUserName}
              className="w-12 h-12 rounded-2xl object-cover ring-2 ring-purple-500/50"
            />
            <div>
              <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                {callData.targetUserName}
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-900/60 text-purple-300 font-normal border border-purple-700/40">
                  {callData.callType === 'video' ? 'Video Call' : 'Voice Call'}
                </span>
              </h3>
              <p className="text-xs text-purple-300/80 flex items-center gap-1.5 mt-0.5">
                <span
                  className={`w-2 h-2 rounded-full ${
                    callStatus === 'connected'
                      ? 'bg-emerald-400 animate-pulse'
                      : callStatus === 'ringing'
                      ? 'bg-yellow-400 animate-ping'
                      : 'bg-purple-400'
                  }`}
                />
                {callStatus === 'ringing' && 'Ringing...'}
                {callStatus === 'connecting' && 'Establishing secure connection...'}
                {callStatus === 'connected' && `Connected (${formatTime(callDuration)})`}
                {callStatus === 'ended' && 'Call ended'}
                {callStatus === 'rejected' && 'Call declined'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {callData.callType === 'video' && (
              <button
                onClick={toggleFullscreen}
                className="p-2.5 rounded-xl bg-purple-900/50 hover:bg-purple-800/60 text-white transition-all border border-purple-700/30"
                title="Fullscreen Mode"
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
            )}
          </div>
        </div>

        {/* MIDDLE STAGE AREA */}
        <div className="relative flex-1 bg-[#0a0720] flex items-center justify-center overflow-hidden">

          {/* Video Stream Stage */}
          {callData.callType === 'video' ? (
            <div className="relative w-full h-full flex items-center justify-center">
              {/* Remote Video (Full Stage) */}
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className="w-full h-full object-cover"
              />

              {/* Local Video Overlay (Pip) */}
              <div className="absolute bottom-4 right-4 w-32 sm:w-48 h-24 sm:h-36 rounded-2xl overflow-hidden border-2 border-purple-500/60 bg-black/80 shadow-2xl z-10">
                <video
                  ref={localVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover ${isVideoOff ? 'hidden' : 'block'}`}
                />
                {isVideoOff && (
                  <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 gap-1 bg-[#120e38]">
                    <User className="w-6 h-6 text-purple-400" />
                    <span className="text-[10px]">Camera Off</span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Voice Call Stage (Avatar Pulse) */
            <div className="flex flex-col items-center justify-center space-y-6">
              <div className="relative">
                <div className="absolute -inset-4 rounded-full bg-purple-600/30 animate-ping" />
                <div className="absolute -inset-8 rounded-full bg-purple-600/10 animate-pulse" />
                <img
                  src={callData.targetUserAvatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=300&q=80'}
                  alt={callData.targetUserName}
                  className="relative w-32 h-32 rounded-full object-cover ring-4 ring-purple-500/50 shadow-2xl"
                />
              </div>
              <div className="text-center space-y-1">
                <h2 className="text-xl font-bold text-white">{callData.targetUserName}</h2>
                <p className="text-xs text-purple-300/70 font-mono">
                  {callStatus === 'connected' ? formatTime(callDuration) : 'Voice Call in progress'}
                </p>
              </div>
            </div>
          )}

          {/* PERMISSION ERROR DIALOG */}
          {permissionError && (
            <div className="absolute inset-0 z-40 bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-6 space-y-4 text-center">
              <div className="w-16 h-16 rounded-full bg-red-900/40 border border-red-500/50 flex items-center justify-center">
                <ShieldAlert className="w-8 h-8 text-red-400" />
              </div>
              <div className="max-w-md space-y-2">
                <h3 className="text-base font-bold text-white">Device Permission Required</h3>
                <p className="text-xs text-gray-300 leading-relaxed">{permissionError}</p>
                <p className="text-[11px] text-purple-300/80 bg-purple-950/80 p-3 rounded-xl border border-purple-800/40 mt-2">
                  Tip: Allow camera/microphone in your browser address bar settings, or open this application in a new tab to grant full device access.
                </p>
              </div>
              <div className="flex items-center gap-3 mt-2">
                <button
                  onClick={() => setupMediaAndPeer()}
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs transition-all shadow-lg"
                >
                  Retry Permission
                </button>
                <button
                  onClick={handleEndCall}
                  className="px-5 py-2.5 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-200 font-semibold text-xs transition-all"
                >
                  Close Call
                </button>
              </div>
            </div>
          )}
          {callStatus === 'ringing' && callData.isIncoming && (
            <div className="absolute inset-0 z-30 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center p-6 space-y-6 text-center animate-fade-in">
              <div className="w-20 h-20 rounded-full bg-purple-600/30 flex items-center justify-center animate-bounce">
                <PhoneCall className="w-10 h-10 text-purple-300" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">{callData.targetUserName}</h3>
                <p className="text-xs text-purple-300 mt-1">
                  Incoming {callData.callType === 'video' ? 'Video' : 'Voice'} Call...
                </p>
              </div>
              <div className="flex items-center gap-6">
                <button
                  onClick={handleRejectCall}
                  className="px-6 py-3 rounded-full bg-red-600 hover:bg-red-500 text-white font-semibold text-xs flex items-center gap-2 shadow-lg transition-all"
                >
                  <PhoneOff className="w-4 h-4" /> Decline
                </button>
                <button
                  onClick={handleAcceptCall}
                  className="px-6 py-3 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-2 shadow-lg transition-all"
                >
                  <PhoneCall className="w-4 h-4" /> Accept
                </button>
              </div>
            </div>
          )}
        </div>

        {/* BOTTOM CONTROLS BAR */}
        <div className="p-4 sm:p-6 bg-gradient-to-t from-black/90 to-transparent flex items-center justify-center gap-3 sm:gap-4 z-20">
          
          {/* Mute Mic */}
          <button
            onClick={toggleMuteMic}
            className={`p-3.5 sm:p-4 rounded-full transition-all shadow-lg border ${
              isMicMuted
                ? 'bg-red-600/90 text-white border-red-500'
                : 'bg-purple-900/60 hover:bg-purple-800/80 text-white border-purple-700/40'
            }`}
            title={isMicMuted ? 'Unmute Microphone' : 'Mute Microphone'}
          >
            {isMicMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          {/* Camera Toggle (Video Only) */}
          {callData.callType === 'video' && (
            <>
              <button
                onClick={toggleCamera}
                className={`p-3.5 sm:p-4 rounded-full transition-all shadow-lg border ${
                  isVideoOff
                    ? 'bg-red-600/90 text-white border-red-500'
                    : 'bg-purple-900/60 hover:bg-purple-800/80 text-white border-purple-700/40'
                }`}
                title={isVideoOff ? 'Turn Camera On' : 'Turn Camera Off'}
              >
                {isVideoOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
              </button>

              {/* Switch Camera */}
              <button
                onClick={switchCamera}
                className="p-3.5 sm:p-4 rounded-full bg-purple-900/60 hover:bg-purple-800/80 text-white border border-purple-700/40 transition-all shadow-lg"
                title="Switch Camera"
              >
                <SwitchCamera className="w-5 h-5" />
              </button>

              {/* Screen Share */}
              <button
                onClick={toggleScreenShare}
                className={`p-3.5 sm:p-4 rounded-full transition-all shadow-lg border ${
                  isScreenSharing
                    ? 'bg-emerald-600 text-white border-emerald-400'
                    : 'bg-purple-900/60 hover:bg-purple-800/80 text-white border-purple-700/40'
                }`}
                title={isScreenSharing ? 'Stop Screen Sharing' : 'Share Screen'}
              >
                <Monitor className="w-5 h-5" />
              </button>
            </>
          )}

          {/* End Call Button */}
          <button
            onClick={handleEndCall}
            className="p-3.5 sm:p-4 rounded-full bg-red-600 hover:bg-red-500 text-white border border-red-500 transition-all shadow-xl flex items-center justify-center"
            title="End Call"
          >
            <PhoneOff className="w-6 h-6" />
          </button>
        </div>

      </div>
    </div>
  );
};
