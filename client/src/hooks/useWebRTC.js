import { useState, useEffect, useRef, useCallback } from 'react';
import { useSocket } from './useSocket';

const ICE_SERVERS = {
    iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        // Open Relay Project (Free Tier for testing)
        {
            urls: "turn:openrelay.metered.ca:80",
            username: "openrelayproject",
            credential: "openrelayproject",
        },
        {
            urls: "turn:openrelay.metered.ca:443",
            username: "openrelayproject",
            credential: "openrelayproject",
        },
        {
            urls: "turn:openrelay.metered.ca:443?transport=tcp",
            username: "openrelayproject",
            credential: "openrelayproject",
        },
    ],
};

export const useWebRTC = (currentUser, selectedContact) => {
    const { socket } = useSocket();
    const [localStream, setLocalStream] = useState(null);
    const [remoteStream, setRemoteStream] = useState(null);
    const [incomingCall, setIncomingCall] = useState(null); // { fromUserId, offer, isVideo }
    const [callStatus, setCallStatus] = useState('idle'); // idle, ringing, connected, calling, ended
    const [isVideoEnabled, setIsVideoEnabled] = useState(true);
    const [isAudioEnabled, setIsAudioEnabled] = useState(true);

    const peerConnectionRef = useRef(null);
    const activeContactRef = useRef(null); // Track who we are talking to

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            endCall({ isCleanup: true });
        };
    }, []);

    // --- Socket Listeners ---
    useEffect(() => {
        if (!socket) return;

        const handleCallRequest = async ({ fromUserId, offer, isVideo }) => {
            // If already in a call, maybe reject? For now, we only handle one.
            if (callStatus !== 'idle') return;

            setIncomingCall({ fromUserId, offer, isVideo });
            setCallStatus('ringing');
            activeContactRef.current = fromUserId;
        };

        const handleCallAnswer = async ({ fromUserId, answer }) => {
            if (activeContactRef.current !== fromUserId) return;
            if (peerConnectionRef.current) {
                await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(answer));
                setCallStatus('connected');
            }
        };

        const handleIceCandidate = async ({ fromUserId, candidate }) => {
            if (activeContactRef.current !== fromUserId) return;
            if (peerConnectionRef.current) {
                try {
                    await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(candidate));
                } catch (e) {
                    console.error("Error adding ICE candidate", e);
                }
            }
        };

        const handleCallEnd = ({ fromUserId }) => {
            if (activeContactRef.current === fromUserId) {
                endCall({ isCleanup: false, isRemote: true });
            }
        };

        socket.on('call_request', handleCallRequest);
        socket.on('call_answer', handleCallAnswer);
        socket.on('ice_candidate', handleIceCandidate);
        socket.on('call_end', handleCallEnd);

        return () => {
            socket.off('call_request', handleCallRequest);
            socket.off('call_answer', handleCallAnswer);
            socket.off('ice_candidate', handleIceCandidate);
            socket.off('call_end', handleCallEnd);
        };
    }, [socket, callStatus]);

    // --- Media & PeerConnection Helper ---
    const startLocalStream = useCallback(async (video = true) => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video, audio: true });
            setLocalStream(stream);
            setIsVideoEnabled(video);
            return stream;
        } catch (err) {
            console.error("Failed to get local stream", err);
            return null;
        }
    }, []);

    const createPeerConnection = useCallback((targetUserId) => {
        const pc = new RTCPeerConnection(ICE_SERVERS);

        // ICE Candidates
        pc.onicecandidate = (event) => {
            if (event.candidate && socket) {
                socket.emit('ice_candidate', { toUserId: targetUserId, candidate: event.candidate });
            }
        };

        // Track (Remote Stream)
        pc.ontrack = (event) => {
            setRemoteStream(event.streams[0]);
        };

        // Monitor Connection State
        pc.oniceconnectionstatechange = async () => {
            console.log("ICE Connection State:", pc.iceConnectionState);
            if (pc.iceConnectionState === 'connected') {
                // Log connection type
                pc.getStats().then(stats => {
                    stats.forEach(report => {
                        if (report.type === 'candidate-pair' && report.state === 'succeeded') {
                            const localCandidate = stats.get(report.localCandidateId);
                            const remoteCandidate = stats.get(report.remoteCandidateId);
                            console.log(`[WebRTC] Connected via: ${localCandidate?.candidateType} <-> ${remoteCandidate?.candidateType}`);
                            if (localCandidate?.candidateType === 'relay' || remoteCandidate?.candidateType === 'relay') {
                                console.log("[WebRTC] Using TURN Relay!");
                            } else {
                                console.log("[WebRTC] Direct P2P (STUN/Local)");
                            }
                        }
                    });
                });
            }
            if (pc.iceConnectionState === 'disconnected' || pc.iceConnectionState === 'failed') {
                // Potential retry logic here, or just notify user
                console.warn("Call connection unstable or lost.");
                // We could set a status 'reconnecting' to show in UI
            }
        };

        peerConnectionRef.current = pc;
        return pc;
    }, [socket]);

    // --- Actions ---

    // 1. Start Call (Caller)
    const startCall = async (isVideo = true) => {
        if (!selectedContact) return;

        const stream = await startLocalStream(isVideo);
        if (!stream) return;

        const pc = createPeerConnection(selectedContact._id);

        // Add Tracks
        stream.getTracks().forEach(track => pc.addTrack(track, stream));

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        activeContactRef.current = selectedContact._id;
        setCallStatus('calling');

        socket.emit('call_request', {
            toUserId: selectedContact._id,
            offer,
            isVideo
        });
    };

    // 2. Accept Call (Recipient)
    const acceptCall = async () => {
        if (!incomingCall) return;

        const stream = await startLocalStream(incomingCall.isVideo);
        if (!stream) return; // Handle error?

        const pc = createPeerConnection(incomingCall.fromUserId);

        // Add Tracks
        stream.getTracks().forEach(track => pc.addTrack(track, stream));

        await pc.setRemoteDescription(new RTCSessionDescription(incomingCall.offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);

        setCallStatus('connected');

        socket.emit('call_answer', {
            toUserId: incomingCall.fromUserId,
            answer
        });

        setIncomingCall(null);
    };

    // 3. Reject/End Call
    const endCall = ({ isCleanup = false, isRemote = false } = {}) => {
        // Stop local stream
        if (localStream) {
            localStream.getTracks().forEach(track => track.stop());
            setLocalStream(null);
        }

        // Close PeerConnection
        if (peerConnectionRef.current) {
            peerConnectionRef.current.close();
            peerConnectionRef.current = null;
        }

        setRemoteStream(null);
        setCallStatus('idle');
        setIncomingCall(null);

        // Notify other user if we are ending it intentionally (not just cleaning up or active remote end)
        if (!isCleanup && !isRemote && activeContactRef.current && socket) {
            socket.emit('call_end', { toUserId: activeContactRef.current });
        }

        activeContactRef.current = null;
    };

    const toggleVideo = () => {
        if (localStream) {
            const videoTrack = localStream.getVideoTracks()[0];
            if (videoTrack) {
                videoTrack.enabled = !videoTrack.enabled;
                setIsVideoEnabled(videoTrack.enabled);
            }
        }
    };

    const toggleAudio = () => {
        if (localStream) {
            const audioTrack = localStream.getAudioTracks()[0];
            if (audioTrack) {
                audioTrack.enabled = !audioTrack.enabled;
                setIsAudioEnabled(audioTrack.enabled);
            }
        }
    };

    return {
        startCall,
        acceptCall,
        endCall,
        startTime: null, // Could add timer
        localStream,
        remoteStream,
        incomingCall,
        callStatus,
        isVideoEnabled,
        isAudioEnabled,
        toggleVideo,
        toggleAudio
    };
};
