import React from 'react';
import { FiMic, FiMicOff, FiVideo, FiVideoOff, FiPhoneOff } from "react-icons/fi";

// A floating call window
export default function CallWindow({
    localStream,
    remoteStream,
    callStatus,
    isVideoEnabled,
    isAudioEnabled,
    toggleVideo,
    toggleAudio,
    endCall,
    incomingCall,
    acceptCall,
    contactName // Name of person we are calling/called by
}) {
    // If idle and no incoming call, don't show
    if (callStatus === 'idle' && !incomingCall) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
            <div className="bg-[#1C1E21] border border-[#2F3336] rounded-2xl shadow-2xl p-4 w-full max-w-lg relative flex flex-col items-center">

                {/* Status Header */}
                <div className="text-[#FFFFFF] text-lg font-semibold mb-4">
                    {callStatus === 'ringing' ? (incomingCall ? "Incoming Call..." : "Calling...") :
                        callStatus === 'calling' ? "Calling..." :
                            "Connected"}
                </div>

                <div className="text-[#A0A3A6] text-sm mb-6">{contactName}</div>

                {/* Video Area */}
                {callStatus === 'connected' ? (
                    <div className="grid grid-cols-2 gap-4 w-full mb-6">
                        {/* Local Video */}
                        <div className="relative aspect-video bg-black rounded-lg overflow-hidden border border-[#2F3336]">
                            <video
                                autoPlay
                                playsInline
                                muted // Local always muted 
                                ref={video => { if (video && localStream) video.srcObject = localStream; }}
                                className="w-full h-full object-cover transform -scale-x-100" // Mirror local
                            />
                            <div className="absolute bottom-2 left-2 text-xs text-white bg-black/50 px-2 rounded">You</div>
                        </div>

                        {/* Remote Video */}
                        <div className="relative aspect-video bg-black rounded-lg overflow-hidden border border-[#2F3336]">
                            <video
                                autoPlay
                                playsInline
                                ref={video => { if (video && remoteStream) video.srcObject = remoteStream; }}
                                className="w-full h-full object-cover"
                            />
                            <div className="absolute bottom-2 left-2 text-xs text-white bg-black/50 px-2 rounded">Remote</div>
                        </div>
                    </div>
                ) : (
                    /* Avatar/Placeholder for Ringing State */
                    <div className="w-32 h-32 rounded-full bg-[#2F3336] flex items-center justify-center mb-10 animate-pulse border-4 border-[#00A3FF]/20">
                        <FiVideo size={40} className="text-[#00A3FF]" />
                    </div>
                )}

                {/* Controls */}
                <div className="flex items-center gap-6">
                    {incomingCall && callStatus === 'ringing' ? (
                        <>
                            <button onClick={() => endCall()} className="p-4 rounded-full bg-red-500 hover:bg-red-600 text-white transition-all shadow-lg">
                                <FiPhoneOff size={24} />
                            </button>
                            <button onClick={acceptCall} className="p-4 rounded-full bg-green-500 hover:bg-green-600 text-white transition-all shadow-lg animate-bounce">
                                <FiVideo size={24} />
                            </button>
                        </>
                    ) : (
                        <>
                            <button
                                onClick={toggleAudio}
                                className={`p-3 rounded-full transition-all ${isAudioEnabled ? "bg-[#2F3336] hover:bg-[#34383C] text-white" : "bg-red-500/20 text-red-500"}`}
                            >
                                {isAudioEnabled ? <FiMic size={20} /> : <FiMicOff size={20} />}
                            </button>

                            <button
                                onClick={endCall}
                                className="p-4 rounded-full bg-red-500 hover:bg-red-600 text-white transition-all shadow-lg"
                            >
                                <FiPhoneOff size={24} />
                            </button>

                            <button
                                onClick={toggleVideo}
                                className={`p-3 rounded-full transition-all ${isVideoEnabled ? "bg-[#2F3336] hover:bg-[#34383C] text-white" : "bg-red-500/20 text-red-500"}`}
                            >
                                {isVideoEnabled ? <FiVideo size={20} /> : <FiVideoOff size={20} />}
                            </button>
                        </>
                    )}
                </div>

            </div>
        </div>
    );
}
