import { useEffect } from "react";
import { queryClient } from "../api/queryClient";
import { connectSocket, getSocket } from "../socket/socket";
import type { Notification } from "../types";

const playSound = () => {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.15);

    gain.gain.setValueAtTime(0.25, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);

    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.4);

    // AudioContext cleanup after sound finishes
    setTimeout(() => ctx.close(), 600);
  } catch {
    // AudioContext not available (e.g. test env) — silently ignore
  }
};

const showBrowserNotification = (notification: Notification) => {
  if (Notification.permission !== "granted") return;

  const n = new Notification("TaskFlow", {
    body: notification.message,
    icon: "/favicon.ico",
    tag: notification.id,
  });

  // Auto-close after 5 seconds
  setTimeout(() => n.close(), 5000);
};

export const useNotificationListener = () => {
  useEffect(() => {
    // Request browser notification permission once
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      Notification.requestPermission();
    }

    connectSocket();
    const socket = getSocket();

    const handleNew = (notification: Notification) => {
      // Refresh badge counter and notifications list
      queryClient.invalidateQueries({ queryKey: ["notifications"] });

      playSound();
      showBrowserNotification(notification);
    };

    socket.on("notification:new", handleNew);

    return () => {
      socket.off("notification:new", handleNew);
    };
  }, []);
};
