import { Navigate, Route, Routes } from "react-router";
import ChatPage from "./pages/ChatPage";
import LoginPage from "./pages/LoginPage";
import SignUpPage from "./pages/SignUpPage";
import { useAuthStore } from "./store/useAuthStore";
import { useCallStore } from "./store/useCallStore";
import { useEffect } from "react";
import PageLoader from "./components/PageLoader";
import CallModal from "./components/CallModal";

import { Toaster } from "react-hot-toast";

function App() {
  const { checkAuth, isCheckingAuth, authUser } = useAuthStore();
  const { receiveCall, callState } = useCallStore();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  // Listen for incoming calls once authenticated
  useEffect(() => {
    if (!authUser) return;

    const socket = useAuthStore.getState().socket;
    if (!socket) return;

    const handleIncomingCall = ({ from, offer, callType }) => {
      // Don't interrupt an already-active call
      if (callState !== "idle") {
        socket.emit("call:end", { to: from });
        return;
      }
      // We need the caller's user object. The socket gives us only the id,
      // so we build a minimal placeholder; ChatHeader already has the full
      // user when a conversation is open, but the incoming call may arrive
      // from any contact. We store what we have and let CallModal show it.
      receiveCall({
        from,
        offer,
        callType,
        callerUser: { _id: from, fullName: "Incoming call", profilePic: null },
      });
    };

    socket.on("call:incoming", handleIncomingCall);
    return () => socket.off("call:incoming", handleIncomingCall);
  }, [authUser, callState, receiveCall]);

  if (isCheckingAuth) return <PageLoader />;

  return (
    <div className="min-h-screen bg-slate-900 relative flex items-center justify-center p-4 overflow-hidden">
      {/* DECORATORS - GRID BG & GLOW SHAPES */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#4f4f4f2e_1px,transparent_1px),linear-gradient(to_bottom,#4f4f4f2e_1px,transparent_1px)] bg-[size:14px_24px]" />
      <div className="absolute top-0 -left-4 size-96 bg-pink-500 opacity-20 blur-[100px]" />
      <div className="absolute bottom-0 -right-4 size-96 bg-cyan-500 opacity-20 blur-[100px]" />

      <Routes>
        <Route path="/" element={authUser ? <ChatPage /> : <Navigate to={"/login"} />} />
        <Route path="/login" element={!authUser ? <LoginPage /> : <Navigate to={"/"} />} />
        <Route path="/signup" element={!authUser ? <SignUpPage /> : <Navigate to={"/"} />} />
      </Routes>

      {/* Global call modal — sits above everything */}
      <CallModal />

      <Toaster />
    </div>
  );
}
export default App;
