import { io, Socket } from "socket.io-client";

let socket: Socket | null = null;

const WS_URL = (import.meta.env.VITE_API_URL || "http://localhost:3000/api")
  .replace("/api", "/ws");

export const getSocket = (): Socket => {
  if (!socket) {
    socket = io(WS_URL, {
      auth: { token: localStorage.getItem("accessToken") },
      autoConnect: false,
      transports: ["websocket", "polling"],
    });
  }
  return socket;
};

export const connectSocket = () => {
  const s = getSocket();
  if (!s.connected) {
    s.auth = { token: localStorage.getItem("accessToken") };
    s.connect();
  }
};

export const disconnectSocket = () => {
  socket?.disconnect();
  socket = null;
};
