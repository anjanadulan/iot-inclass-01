export const rooms = [
  { id: "living-room", name: "Living Room", icon: "sofa" },
  { id: "kitchen", name: "Kitchen", icon: "kitchen" },
  { id: "bedroom-1", name: "Bedroom 1", icon: "bed" },
  { id: "bedroom-2", name: "Bedroom 2", icon: "bed" },
];

const freshnessLimit = 10 * 60_000;

export function validTemperature(value) {
  return Number.isFinite(value) && value >= -40 && value <= 85;
}

export function validHumidity(value) {
  return Number.isFinite(value) && value >= 0 && value <= 100;
}

export function validTimestamp(value) {
  return Number.isSafeInteger(value) && value > 0 && value <= 8.64e15;
}

export function isFresh(timestamp, now) {
  return validTimestamp(timestamp) && validTimestamp(now) &&
    timestamp <= now + 60_000 && now - timestamp <= freshnessLimit;
}

export function roomReading(value, now) {
  const updatedAt = validTimestamp(value?.updatedAt) ? value.updatedAt : null;
  const stale = !isFresh(updatedAt, now);
  const lastReportedOccupied = typeof value?.occupied === "boolean" ? value.occupied : null;
  return {
    temperature: validTemperature(value?.temperature) ? value.temperature : null,
    humidity: validHumidity(value?.humidity) ? value.humidity : null,
    occupied: stale ? null : lastReportedOccupied,
    lastReportedOccupied,
    updatedAt,
    stale,
  };
}

export function doorwayCrossing(value) {
  if ((value?.direction !== "in" && value?.direction !== "out") ||
      !validTimestamp(value.updatedAt)) return null;
  return { direction: value.direction, updatedAt: value.updatedAt };
}

export function securityStatus({ door, armed }) {
  const value = typeof door?.open === "string" ? door.open.trim().toLowerCase() : door?.open;
  const open = value === true || value === "open" ? true
    : value === false || value === "closed" ? false : null;
  return {
    open,
    armed: typeof armed === "boolean" ? armed : null,
    alarmActive: armed === true && open === true,
  };
}

export function summarizeOccupancy(readings) {
  const liveStatuses = readings.map(({ occupied }) => occupied).filter((status) => status !== null);
  const statuses = liveStatuses.length ? liveStatuses : readings
    .map(({ lastReportedOccupied }) => lastReportedOccupied)
    .filter((status) => status !== null);
  const knownRooms = statuses.length;
  const occupiedRooms = statuses.filter((status) => status === true).length;
  const historical = liveStatuses.length === 0 && knownRooms > 0;
  const status = knownRooms === 0 ? "unknown" : occupiedRooms > 0 ? "occupied"
    : knownRooms === readings.length ? "empty" : "partial";

  return { status, knownRooms, occupiedRooms, historical };
}
