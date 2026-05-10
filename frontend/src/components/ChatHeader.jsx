import { PhoneIcon, VideoIcon, XIcon } from "lucide-react";
import { useChatStore } from "../store/useChatStore";
import { useEffect } from "react";
import { useAuthStore } from "../store/useAuthStore";
import { useCallStore } from "../store/useCallStore";

function ChatHeader() {
  const { selectedUser, setSelectedUser } = useChatStore();
  const { onlineUsers } = useAuthStore();
  const { startCall } = useCallStore();
  const isOnline = onlineUsers.includes(selectedUser._id);

  useEffect(() => {
    const handleEscKey = (event) => {
      if (event.key === "Escape") setSelectedUser(null);
    };

    window.addEventListener("keydown", handleEscKey);

    // cleanup function
    return () => window.removeEventListener("keydown", handleEscKey);
  }, [setSelectedUser]);

  return (
    <div
      className="flex justify-between items-center bg-slate-800/50 border-b
   border-slate-700/50 max-h-[84px] px-6 flex-1"
    >
      <div className="flex items-center space-x-3">
        <div className={`avatar ${isOnline ? "online" : "offline"}`}>
          <div className="w-12 rounded-full">
            <img src={selectedUser.profilePic || "/avatar.png"} alt={selectedUser.fullName} />
          </div>
        </div>

        <div>
          <h3 className="text-slate-200 font-medium">{selectedUser.fullName}</h3>
          <p className="text-slate-400 text-sm">{isOnline ? "Online" : "Offline"}</p>
        </div>
      </div>

      {/* Right side: call buttons + close */}
      <div className="flex items-center gap-2">
        {/* Audio call */}
        <button
          onClick={() => startCall(selectedUser, "audio")}
          disabled={!isOnline}
          title={isOnline ? "Audio call" : "User is offline"}
          className="p-2 rounded-full text-slate-400 hover:text-cyan-400 hover:bg-slate-700/50
                     transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <PhoneIcon className="w-5 h-5" />
        </button>

        {/* Video call */}
        <button
          onClick={() => startCall(selectedUser, "video")}
          disabled={!isOnline}
          title={isOnline ? "Video call" : "User is offline"}
          className="p-2 rounded-full text-slate-400 hover:text-cyan-400 hover:bg-slate-700/50
                     transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <VideoIcon className="w-5 h-5" />
        </button>

        {/* Close chat */}
        <button
          onClick={() => setSelectedUser(null)}
          className="p-2 rounded-full text-slate-400 hover:text-slate-200 hover:bg-slate-700/50
                     transition-colors"
          title="Close"
        >
          <XIcon className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
export default ChatHeader;
