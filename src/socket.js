import { io } from "socket.io-client";

// IMPORTANT: this must be synchronous. If it were async, the caller's
// effect cleanup (which runs synchronously in React 18 StrictMode's
// mount -> cleanup -> mount cycle) can fire before the socket exists,
// so the first orphaned connection never gets disconnected — leaving
// two live sockets per browser tab and duplicate entries in the room.
export const initSocket = () => {
  const backendUrl =
    process.env.REACT_APP_BACKEND_URL ||
    (window.location.hostname === "localhost"
      ? "http://localhost:5000"
      : window.location.origin);

  const options = {
    "force new connection": true,
    reconnectionAttempts: Infinity,
    timeout: 10000,
    transports: ["websocket", "polling"],
  };

  return io(backendUrl, options);
};
