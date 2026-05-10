import { useEffect, useRef } from "react";
import {
  PhoneIcon,
  PhoneOffIcon,
  MicIcon,
  MicOffIcon,
  VideoIcon,
  VideoOffIcon,
} from "lucide-react";
import { useCallStore } from "../store/useCallStore";

// ── Small helper: attach a MediaStream to a <video> element ──────────────
function VideoBox({ stream, muted = false, className = "" }) {
  const ref = useRef(null);

  useEffect(() => {
    if (ref.current && stream) {
      ref.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <video
      ref={ref}
      autoPlay
      playsInline
      muted={muted}
      className={className}
    />
  );
}

// ── Incoming call screen ─────────────────────────────────────────────────
function IncomingCall() {
  const { remoteUser, callType, acceptCall, rejectCall } = useCallStore();

  return (
    <div className="flex flex-col items-center gap-6 py-6">
      <div className="avatar">
        <div className="w-24 rounded-full ring ring-cyan-500 ring-offset-2 ring-offset-slate-900">
          <img src={remoteUser?.profilePic || "/avatar.png"} alt={remoteUser?.fullName} />
        </div>
      </div>

      <div className="text-center">
        <p className="text-slate-400 text-sm mb-1">
          Incoming {callType === "video" ? "Video" : "Audio"} Call
        </p>
        <h3 className="text-slate-100 text-xl font-semibold">{remoteUser?.fullName}</h3>
      </div>

      {/* Ringing animation */}
      <div className="flex gap-1 items-end h-6">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="w-1 bg-cyan-400 rounded-full animate-bounce"
            style={{ height: `${12 + i * 4}px`, animationDelay: `${i * 0.1}s` }}
          />
        ))}
      </div>

      <div className="flex gap-6 mt-2">
        <button
          onClick={rejectCall}
          className="btn btn-circle btn-lg bg-red-600 hover:bg-red-700 border-0 text-white"
          title="Decline"
        >
          <PhoneOffIcon className="w-6 h-6" />
        </button>
        <button
          onClick={acceptCall}
          className="btn btn-circle btn-lg bg-green-600 hover:bg-green-700 border-0 text-white"
          title="Accept"
        >
          <PhoneIcon className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
}

// ── Outgoing / ringing screen ────────────────────────────────────────────
function CallingScreen() {
  const { remoteUser, callType, endCall } = useCallStore();

  return (
    <div className="flex flex-col items-center gap-6 py-6">
      <div className="avatar">
        <div className="w-24 rounded-full ring ring-cyan-500 ring-offset-2 ring-offset-slate-900">
          <img src={remoteUser?.profilePic || "/avatar.png"} alt={remoteUser?.fullName} />
        </div>
      </div>

      <div className="text-center">
        <h3 className="text-slate-100 text-xl font-semibold">{remoteUser?.fullName}</h3>
        <p className="text-slate-400 text-sm mt-1 animate-pulse">
          Calling… {callType === "video" ? "🎥" : "🎙️"}
        </p>
      </div>

      <button
        onClick={endCall}
        className="btn btn-circle btn-lg bg-red-600 hover:bg-red-700 border-0 text-white mt-4"
        title="Cancel call"
      >
        <PhoneOffIcon className="w-6 h-6" />
      </button>
    </div>
  );
}

// ── Active call screen ───────────────────────────────────────────────────
function ActiveCall() {
  const {
    callType,
    remoteUser,
    isMuted,
    isCameraOff,
    _localStream,
    _remoteStream,
    toggleMute,
    toggleCamera,
    endCall,
  } = useCallStore();

  return (
    <div className="flex flex-col gap-4">
      {callType === "video" ? (
        // Video layout
        <div className="relative w-full aspect-video bg-slate-950 rounded-xl overflow-hidden">
          {/* Remote video — full size */}
          {_remoteStream ? (
            <VideoBox
              stream={_remoteStream}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <div className="avatar">
                <div className="w-20 rounded-full">
                  <img src={remoteUser?.profilePic || "/avatar.png"} alt={remoteUser?.fullName} />
                </div>
              </div>
            </div>
          )}

          {/* Local video — picture-in-picture */}
          {_localStream && (
            <div className="absolute bottom-3 right-3 w-28 rounded-lg overflow-hidden border-2 border-cyan-500 shadow-lg">
              <VideoBox
                stream={_localStream}
                muted
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* Muted / cam-off overlays */}
          {isCameraOff && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-950/80">
              <VideoOffIcon className="w-12 h-12 text-slate-400" />
            </div>
          )}
        </div>
      ) : (
        // Audio-only layout
        <div className="flex flex-col items-center gap-4 py-6">
          <div className="avatar">
            <div className="w-24 rounded-full ring ring-cyan-500 ring-offset-2 ring-offset-slate-900">
              <img src={remoteUser?.profilePic || "/avatar.png"} alt={remoteUser?.fullName} />
            </div>
          </div>
          <h3 className="text-slate-100 text-xl font-semibold">{remoteUser?.fullName}</h3>
          <p className="text-slate-400 text-sm animate-pulse">Call in progress…</p>
        </div>
      )}

      {/* Controls */}
      <div className="flex justify-center gap-4 py-2">
        <button
          onClick={toggleMute}
          className={`btn btn-circle ${isMuted ? "bg-red-600 hover:bg-red-700 text-white" : "bg-slate-700 hover:bg-slate-600 text-slate-200"} border-0`}
          title={isMuted ? "Unmute" : "Mute"}
        >
          {isMuted ? <MicOffIcon className="w-5 h-5" /> : <MicIcon className="w-5 h-5" />}
        </button>

        {callType === "video" && (
          <button
            onClick={toggleCamera}
            className={`btn btn-circle ${isCameraOff ? "bg-red-600 hover:bg-red-700 text-white" : "bg-slate-700 hover:bg-slate-600 text-slate-200"} border-0`}
            title={isCameraOff ? "Turn camera on" : "Turn camera off"}
          >
            {isCameraOff ? <VideoOffIcon className="w-5 h-5" /> : <VideoIcon className="w-5 h-5" />}
          </button>
        )}

        <button
          onClick={endCall}
          className="btn btn-circle bg-red-600 hover:bg-red-700 border-0 text-white"
          title="End call"
        >
          <PhoneOffIcon className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}

// ── Main modal ───────────────────────────────────────────────────────────
function CallModal() {
  const { callState } = useCallStore();

  if (callState === "idle") return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div
        className="bg-slate-900 border border-slate-700/50 rounded-2xl shadow-2xl w-full max-w-md p-6"
        style={{ minWidth: 320 }}
      >
        {callState === "incoming" && <IncomingCall />}
        {callState === "calling" && <CallingScreen />}
        {callState === "active" && <ActiveCall />}
      </div>
    </div>
  );
}

export default CallModal;
