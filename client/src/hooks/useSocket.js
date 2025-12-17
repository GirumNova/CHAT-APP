import { useContext, useEffect } from "react";
import { AuthContext } from "../context/AuthContext";

/**
 * Hook to access the socket instance and easily subscribe to events.
 */
export const useSocket = () => {
    const { socket, user } = useContext(AuthContext);

    /**
     * Helper to subscribe to an event and cleanup automatically
     * Note: This helper is useful if used inside a useEffect in the consumer.
     */
    const subscribe = (event, callback) => {
        if (!socket) return;
        socket.on(event, callback);
        return () => {
            socket.off(event, callback);
        };
    };

    /**
     * Emit an event
     */
    const emit = (event, data) => {
        if (!socket) {
            console.warn("Socket not connected, cannot emit:", event);
            return;
        }
        socket.emit(event, data);
    };

    return { socket, isConnected: !!socket, user, subscribe, emit };
};
