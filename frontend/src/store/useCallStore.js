import { create } from "zustand";
import { useAuthStore } from "./useAuthStore";
import toast from "react-hot-toast";

// Free public STUN servers for NAT traversal
const ICE_SERVERS = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

export const useCallStore = create((set, get) => ({
  // ── State ──────────────────────────────────────────────────────────────
  callState: "idle",         // "idle" | "calling" | "incoming" | "active"
  callType: null,            // "audio" | "video"
  remoteUser: null,          // user object of the other party
  isMuted: false,
  isCameraOff: false,

  // internal refs (not reactive — stored outside set so they're stable)
  _pc: null,                 // RTCPeerConnection
  _localStream: null,        // MediaStream (own camera/mic)
  _remoteStream: null,       // MediaStream (other party)
  _incomingOffer: null,      // saved offer SDP from incoming call

  // ── Helpers ────────────────────────────────────────────────────────────
  _getSocket: () => useAuthStore.getState().socket,

  _createPeerConnection: (remoteUserId) => {
    const pc = new RTCPeerConnection(ICE_SERVERS);
    const store = get();

    pc.onicecandidate = (e) => {
      if (e.candidate) {
        store._getSocket().emit("call:ice-candidate", {
          to: remoteUserId,
          candidate: e.candidate,
        });
      }
    };

    pc.ontrack = (e) => {
      set({ _remoteStream: e.streams[0] });
    };

    pc.onconnectionstatechange = () => {
      if (["disconnected", "failed", "closed"].includes(pc.connectionState)) {
        get().endCall();
      }
    };

    return pc;
  },

  _getUserMedia: async (callType) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: callType === "video",
      });
      set({ _localStream: stream });
      return stream;
    } catch {
      toast.error("Could not access camera/microphone. Please check permissions.");
      throw new Error("Media access denied");
    }
  },

  // ── Outgoing call ──────────────────────────────────────────────────────
  startCall: async (remoteUser, callType) => {
    const socket = get()._getSocket();

    set({ callState: "calling", callType, remoteUser, _remoteStream: null });

    let stream;
    try {
      stream = await get()._getUserMedia(callType);
    } catch {
      set({ callState: "idle", callType: null, remoteUser: null });
      return;
    }

    const pc = get()._createPeerConnection(remoteUser._id);
    stream.getTracks().forEach((t) => pc.addTrack(t, stream));
    set({ _pc: pc });

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);

    socket.emit("call:initiate", {
      to: remoteUser._id,
      offer,
      callType,
    });

    // Listen for events relevant to this call
    socket.once("call:answered", async ({ answer }) => {
      await pc.setRemoteDescription(new RTCSessionDescription(answer));
      set({ callState: "active" });
    });

    socket.once("call:ended", () => {
      get()._cleanUp();
      toast("Call ended");
    });

    socket.once("call:unavailable", () => {
      get()._cleanUp();
      toast.error("User is not available right now.");
    });

    socket.on("call:ice-candidate", ({ candidate }) => {
      if (candidate) pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
    });
  },

  // ── Incoming call ──────────────────────────────────────────────────────
  receiveCall: ({ from, offer, callType, callerUser }) => {
    set({
      callState: "incoming",
      callType,
      remoteUser: callerUser,
      _incomingOffer: offer,
      _remoteStream: null,
    });
  },

  acceptCall: async () => {
    const { remoteUser, _incomingOffer, callType } = get();
    const socket = get()._getSocket();

    let stream;
    try {
      stream = await get()._getUserMedia(callType);
    } catch {
      set({ callState: "idle", callType: null, remoteUser: null, _incomingOffer: null });
      return;
    }

    const pc = get()._createPeerConnection(remoteUser._id);
    stream.getTracks().forEach((t) => pc.addTrack(t, stream));
    set({ _pc: pc });

    await pc.setRemoteDescription(new RTCSessionDescription(_incomingOffer));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);

    socket.emit("call:answer", { to: remoteUser._id, answer });

    set({ callState: "active", _incomingOffer: null });

    socket.once("call:ended", () => {
      get()._cleanUp();
      toast("Call ended");
    });

    socket.on("call:ice-candidate", ({ candidate }) => {
      if (candidate) pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
    });
  },

  rejectCall: () => {
    const { remoteUser } = get();
    const socket = get()._getSocket();
    socket.emit("call:end", { to: remoteUser._id });
    get()._cleanUp();
  },

  // ── Active call controls ───────────────────────────────────────────────
  toggleMute: () => {
    const { _localStream, isMuted } = get();
    if (_localStream) {
      _localStream.getAudioTracks().forEach((t) => (t.enabled = isMuted));
    }
    set({ isMuted: !isMuted });
  },

  toggleCamera: () => {
    const { _localStream, isCameraOff } = get();
    if (_localStream) {
      _localStream.getVideoTracks().forEach((t) => (t.enabled = isCameraOff));
    }
    set({ isCameraOff: !isCameraOff });
  },

  endCall: () => {
    const { remoteUser } = get();
    const socket = get()._getSocket();
    if (remoteUser) socket.emit("call:end", { to: remoteUser._id });
    get()._cleanUp();
  },

  // ── Cleanup ────────────────────────────────────────────────────────────
  _cleanUp: () => {
    const { _pc, _localStream } = get();
    if (_pc) {
      _pc.close();
    }
    if (_localStream) {
      _localStream.getTracks().forEach((t) => t.stop());
    }
    // Remove generic ICE listener so it doesn't stack across calls
    const socket = get()._getSocket();
    if (socket) socket.off("call:ice-candidate");

    set({
      callState: "idle",
      callType: null,
      remoteUser: null,
      isMuted: false,
      isCameraOff: false,
      _pc: null,
      _localStream: null,
      _remoteStream: null,
      _incomingOffer: null,
    });
  },
}));
