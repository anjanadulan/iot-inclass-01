const localTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  timeZone: "Asia/Colombo",
});

export function formatTime(timestamp) {
  return localTime.format(timestamp);
}
