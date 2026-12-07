# House Monitor

Run from this folder with Node.js 22 or newer.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open [localhost:3000](http://localhost:3000). With blank Firebase settings, the dashboard opens in demo mode. The demo alarm switch changes the local display only.

## Connect your Firebase project

Fill `.env.local` from `.env.example` with your Firebase web app settings, then restart Next.js. The `NEXT_PUBLIC_` settings are embedded in the browser. Keep service account keys and passwords out of these settings and out of source control.

The dashboard opens directly and uses an existing Firebase session if one is available. Realtime Database rules determine which viewers can read `/rooms`, `/security/door` and `/security/armed`. Restrict writes to `/security/armed` to authorized operators and give the sensor device write access to its own data.

### Realtime Database structure

```json
{
  "rooms": {
    "living-room": {
      "temperature": 25.4,
      "humidity": 57,
      "occupied": true,
      "updatedAt": 1796634000000
    }
  },
  "motion": {
    "outdoor": false,
    "indoor": false
  },
  "security": {
    "door": { "open": false },
    "window": { "open": false },
    "armed": false
  }
}
```

The LD2410 supplies `occupied`: `true` for presence and `false` for empty. The DHT22 supplies temperature in °C and humidity from 0 to 100. Use the current Unix time in milliseconds for `updatedAt` and refresh the room data before it is 10 minutes old. The timestamp above is an example.

The supported room IDs are `living-room`, `kitchen`, `bedroom-1` and `bedroom-2`. Publish readings only for rooms with sensors. When a room reading is stale, the dashboard labels its stored presence value **Last: Occupied** or **Last: Empty**. The house summary shows how many rooms are reporting. It shows **No presence detected** when the reporting rooms are empty and other rooms have no fresh reading. When none are reporting, the summary labels any stored status **Last**.

The device sets `/security/door/open` to `true` when the front door is open and `false` when it closes. The dashboard also accepts the strings `"open"` and `"closed"`. It reads and updates `/security/armed` and shows an active alarm while the system is armed and the front door is open. The device can write `/security/door/updatedAt` to display the time the state changed.

Store the two PIR signals as booleans at `/motion/outdoor` and `/motion/indoor`, and the second Hall sensor at `/security/window/open`. These fields store the raw motion and window states for your device.

Under **Home security → Last crossing**, the dashboard reads `/entry/lastCrossing`. Give the dashboard read access to this path and the doorway device write access. The sketch publishes `{ direction: "in", updatedAt: 1796634000000 }` for an entry and uses `"out"` for an exit. The timestamp is the Unix time in milliseconds.

To use the alarm log, grant the operator read access to `/alarms` and have the device append `{ type: "door_open", timestamp }` under a Firebase push ID when the door opens while armed.

`npm.cmd run build` creates a static export in `out`. Set the Firebase web app values before building if the export should use live data.
