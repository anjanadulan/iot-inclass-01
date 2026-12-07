import { rooms } from "./telemetry.mjs";

export const demoNow = Date.UTC(2026, 11, 7, 9, 0);

const readings = [
  { temperature: 25.4, humidity: 57, occupied: true },
  { temperature: 27.1, humidity: 63, occupied: true },
  { temperature: 24.2, humidity: 53, occupied: false },
  { temperature: 24.8, humidity: 55, occupied: false },
];

export const demoRooms = Object.fromEntries(
  rooms.map(({ id }, i) => [id, { ...readings[i], updatedAt: demoNow }]),
);

export const demoDoor = { open: false, updatedAt: demoNow - 8 * 60_000 };
export const demoCrossing = { direction: "in", updatedAt: demoNow - 8 * 60_000 };
export const demoAlarms = [
  { id: "demo", type: "door_open", timestamp: demoNow - 43 * 60_000 },
];
