"use client";

import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { limitToLast, onValue, orderByKey, query, ref, set } from "firebase/database";
import { firebaseClient, firebaseMode } from "./firebase";
import { demoAlarms, demoCrossing, demoDoor, demoNow, demoRooms } from "./demo.mjs";

const feeds = {
  rooms: ["rooms"],
  door: ["security/door"],
  crossing: ["entry/lastCrossing"],
  armed: ["security/armed"],
  alarms: ["alarms", 12],
};
const requiredFeeds = ["rooms", "door", "armed"];

function records(snapshot) {
  const items = [];
  snapshot.forEach((child) => {
    const record = child.val();
    if (record && typeof record === "object") items.push({ ...record, id: child.key });
  });
  return items;
}

export function useHouse() {
  const [identity, setIdentity] = useState(undefined);
  const [received, setReceived] = useState({});
  const [issues, setIssues] = useState({});
  const [connected, setConnected] = useState(false);
  const [clock, setClock] = useState(null);
  const [offset, setOffset] = useState(0);
  const [demoArmed, setDemoArmed] = useState(false);

  useEffect(() => {
    if (firebaseMode !== "live") return;
    try {
      return onAuthStateChanged(firebaseClient().auth, setIdentity);
    } catch {
      setIssues({ config: true });
    }
  }, []);

  useEffect(() => {
    if (identity === undefined) return;
    const { database } = firebaseClient();
    const listeners = [
      onValue(ref(database, ".info/connected"), (event) => setConnected(event.val() === true)),
      onValue(ref(database, ".info/serverTimeOffset"), (event) => setOffset(event.val() || 0)),
      ...Object.entries(feeds).map(([key, [path, limit]]) => {
        const node = ref(database, path);
        return onValue(limit ? query(node, orderByKey(), limitToLast(limit)) : node,
          (event) => setReceived((previous) => ({
            ...previous,
            [key]: limit ? records(event) : event.val(),
          })),
          () => setIssues((previous) => ({ ...previous, [key]: true })),
        );
      }),
    ];

    const updateClock = () => setClock(Date.now());
    updateClock();
    const timer = window.setInterval(updateClock, 15_000);
    return () => {
      listeners.forEach((unsubscribe) => unsubscribe());
      window.clearInterval(timer);
      setReceived({});
      setIssues({});
      setConnected(false);
    };
  }, [identity]);

  if (firebaseMode === "demo") {
    return {
      mode: "demo",
      now: demoNow,
      rooms: demoRooms,
      door: demoDoor,
      crossing: demoCrossing,
      armed: demoArmed,
      alarms: demoAlarms,
      changeArmed: async (armed) => setDemoArmed(armed),
    };
  }

  if (firebaseMode === "incomplete" || issues.config) return { mode: "configuration" };
  if (identity === undefined) return { mode: "connecting" };
  const denied = requiredFeeds.some((key) => issues[key]);
  const ready = requiredFeeds.every((key) => Object.hasOwn(received, key));
  return {
    ...received,
    now: clock === null ? null : clock + offset,
    connected,
    mode: denied ? "denied" : !ready ? "connecting" : connected ? "live" : "offline",
    alarmAccessDenied: issues.alarms,
    crossingAccessDenied: issues.crossing,
    changeArmed: connected && typeof received.armed === "boolean" && !issues.armed
      ? (value) => set(ref(firebaseClient().database, "security/armed"), value)
      : undefined,
  };
}
