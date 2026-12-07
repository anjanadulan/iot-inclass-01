"use client";

import { useEffect, useState } from "react";
import { doorwayCrossing, roomReading, rooms, securityStatus, summarizeOccupancy, validTimestamp } from "../lib/telemetry.mjs";
import { formatTime } from "../lib/time.mjs";
import { useHouse } from "../lib/use-house";
import Icon from "./glyph";

const connectionLabels = {
  demo: "Demo mode", live: "Firebase connected", offline: "Reconnecting",
  connecting: "Connecting", configuration: "Setup required",
  denied: "Access issue",
};

function occupancyLabel(occupied, lastReportedOccupied = null) {
  if (occupied === true) return "Occupied";
  if (occupied === false) return "Empty";
  if (lastReportedOccupied === null) return "Unknown";
  return lastReportedOccupied ? "Last: Occupied" : "Last: Empty";
}

function StatusBadge({ occupied, lastReportedOccupied = null }) {
  const variant = occupied === true ? "filled" : occupied === null && lastReportedOccupied !== null ? "last-known" : "";
  return <span className={`status-badge ${variant}`}>
    <span className="status-dot" aria-hidden="true" />{occupancyLabel(occupied, lastReportedOccupied)}
  </span>;
}

function Header({ house }) {
  const [active, setActive] = useState("overview");
  useEffect(() => {
    const syncLocation = () => setActive(window.location.hash.slice(1) || "overview");
    syncLocation();
    window.addEventListener("hashchange", syncLocation);
    return () => window.removeEventListener("hashchange", syncLocation);
  }, []);
  return (
    <header className="nav topbar">
      <div className="wrap topbar-inner">
        <div className="brand"><span className="brand-mark"><Icon name="home" size={23} /></span>
          <div><strong>House Monitor</strong><span>IoT Activity 1</span></div>
        </div>
        <nav className="nav-links" aria-label="Dashboard">
          {[["overview", "Overview", "grid"], ["rooms", "Rooms", "home"], ["alarms", "Alarm log", "history"]].map(([id, name, icon]) => (
            <a key={id} href={`#${id}`} aria-current={active === id ? "location" : undefined}>
              <Icon name={icon} size={16} />{name}
            </a>
          ))}
        </nav>
        <div className="topbar-status">
          <span className={`connection ${house.mode}`} role="status"><span className="status-dot" aria-hidden="true" />{connectionLabels[house.mode]}</span>
        </div>
      </div>
    </header>
  );
}

function FloorPlan({ readings }) {
  return (
    <article className="panel floor-panel" aria-labelledby="floor-title">
      <div className="panel-heading">
        <div className="title-icon"><span className="icon-box"><Icon name="grid" /></span>
          <div><h2 id="floor-title">Floor plan</h2><p>Ground floor</p></div>
        </div>
        <div className="legend" aria-label="Room status legend"><StatusBadge occupied /><StatusBadge occupied={false} /></div>
      </div>
      <div className="plan" data-visual="floor-plan">
        <div className="plan-inner">
          <div className="plan-grid">
            {rooms.map(({ id, name, icon }) => {
              const { occupied, lastReportedOccupied } = readings[id];
              return <div key={id} className={`plan-room ${occupied === true ? "is-occupied" : ""}`}>
                <div className={`room-drawing ${id}`} aria-hidden="true"><span /><span /><span /></div>
                <span className="plan-label"><Icon name={icon} size={17} /><span>{name}<small>{occupancyLabel(occupied, lastReportedOccupied)}</small></span></span>
              </div>;
            })}
          </div>
          <div className="plan-entry"><span /> <Icon name="door" size={15} /> Front door</div>
        </div>
      </div>
    </article>
  );
}

function HouseOccupancy({ readings }) {
  const { status, knownRooms, occupiedRooms, historical } = summarizeOccupancy(readings);
  const labels = {
    occupied: "Occupied",
    empty: "Empty",
    partial: historical ? "No presence" : "No presence detected",
    unknown: "Unknown",
  };
  const roomCoverage = `${knownRooms} of ${readings.length} rooms`;
  const detail = historical ? `Last readings from ${roomCoverage}`
    : knownRooms === 0 ? "Waiting for occupancy readings"
    : `${occupiedRooms} occupied · ${roomCoverage} reporting`;

  return (
    <article className="panel occupancy-panel">
      <div className="title-icon"><span className="icon-box"><Icon name="home" /></span><h2>House occupancy</h2></div>
      <div className="occupancy-reading" role="status">
        <strong>{historical ? `Last: ${labels[status]}` : labels[status]}</strong>
        <span>{detail}</span>
      </div>
    </article>
  );
}

function Security({ house, current }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const { open: door, armed, alarmActive } = securityStatus(current ? house : {});
  const crossing = house.crossingAccessDenied ? null : doorwayCrossing(house.crossing);

  async function toggle() {
    setError("");
    setPending(true);
    try {
      await house.changeArmed(!armed);
    } catch (issue) {
      setError(issue.code === "PERMISSION_DENIED"
        ? "Firebase denied the alarm update. Check your database rules."
        : "Could not update the alarm. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <article className="panel security-panel">
      <div className="title-icon"><span className="icon-box"><Icon name="shield" /></span><h2>Home security</h2></div>
      <div className="security-row">
        <div className="title-icon"><Icon name="door" size={19} /><div><strong>Front door</strong>
          {door === null ? <small>Waiting for door status</small>
            : validTimestamp(house.door.updatedAt) && <small>Changed {formatTime(house.door.updatedAt)}</small>}</div>
        </div>
        <span className={`door-badge ${door === true ? "open" : ""}`}>
          {door === true ? "Open" : door === false ? "Closed" : "Unknown"}
        </span>
      </div>
      <div className="security-row">
        <div className="title-icon"><Icon name="crossing" size={19} /><strong>Last crossing</strong></div>
        <div className="crossing-status" role="status">
          {crossing ? <>
            <span className={`door-badge ${crossing.direction === "out" ? "exited" : ""}`}>
              {crossing.direction === "in" ? "Person entered" : "Person exited"}
            </span>
            <time dateTime={new Date(crossing.updatedAt).toISOString()}>{formatTime(crossing.updatedAt)}</time>
          </> : <small>{house.crossingAccessDenied ? "Access denied"
            : house.crossing === undefined ? "Waiting for sensor" : "No crossing recorded"}</small>}
        </div>
      </div>
      <div className={`security-row ${alarmActive ? "alarm-active" : ""}`}>
        <div className="title-icon"><Icon name="bell" size={18} /><div><strong>Alarm system</strong>
          <small role="status">{pending ? "Updating…" : alarmActive ? "Alarm active · Front door open"
            : armed === true ? "Armed" : armed === false ? "Disarmed" : "Status unavailable"}</small></div>
        </div>
        <button type="button" className="switch" role="switch" aria-checked={armed === true}
          aria-label="Arm system" disabled={!house.changeArmed || pending} onClick={toggle}><span /></button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
    </article>
  );
}

function RoomCard({ room, reading }) {
  const { temperature, humidity, occupied, lastReportedOccupied, updatedAt, stale } = reading;
  const hasReading = lastReportedOccupied !== null || temperature !== null || humidity !== null;
  return (
    <article className="panel room-card">
      <div className="room-card-head">
        <div className="title-icon"><span className="icon-box"><Icon name={room.icon} size={20} /></span><h3>{room.name}</h3></div>
        <StatusBadge occupied={occupied} lastReportedOccupied={lastReportedOccupied} />
      </div>
      <dl className="metrics">
        <div><dt><Icon name="thermometer" size={14} /> Temperature</dt><dd>{temperature === null ? "—" : temperature.toFixed(1)}<span>°C</span></dd></div>
        <div><dt><Icon name="droplet" size={14} /> Humidity</dt><dd>{humidity === null ? "—" : humidity.toFixed(1)}<span>%</span></dd></div>
      </dl>
      {stale && <p className="reading-note">{updatedAt ? `Last reading ${formatTime(updatedAt)}`
        : hasReading ? "Missing reading timestamp" : "Waiting for sensor"}</p>}
    </article>
  );
}

function AlarmLog({ alarms, accessDenied }) {
  const entries = (alarms ?? []).filter((event) => event.type === "door_open" && validTimestamp(event.timestamp))
    .sort((a, b) => b.timestamp - a.timestamp);
  return (
    <section className="alarm-section" id="alarms" aria-labelledby="alarm-title">
      <div className="wrap">
        <div className="section-heading"><div><h2 id="alarm-title">Alarm log</h2><p>Recent front-door alerts.</p></div></div>
        <div className="panel alarm-panel">
          {entries.length ? <ul>{entries.map((event) => (
            <li key={event.id}>
              <span className="icon-box alert-icon"><Icon name="bell" size={18} /></span>
              <div><strong>Front door opened</strong><p>Alarm armed</p></div>
              <time dateTime={new Date(event.timestamp).toISOString()}>{formatTime(event.timestamp)}</time>
            </li>
          ))}</ul> : <p className="alarm-empty">{accessDenied ? "Alarm log access is unavailable."
            : alarms ? "No alarm events saved to Firebase." : "Waiting for the alarm log."}</p>}
        </div>
      </div>
    </section>
  );
}

function ConnectionNotice({ mode }) {
  const notices = {
    demo: "Demo readings. Add Firebase settings in .env.local to connect your sensors.",
    configuration: "Firebase setup is incomplete. Fill the web settings in .env.local and restart Next.js.",
    denied: "Firebase denied access to some dashboard data. Check your Realtime Database rules.",
    connecting: "Waiting for Firebase readings.",
    offline: "Firebase disconnected. Live controls are paused while it reconnects.",
  };
  return notices[mode] && <p className={`notice ${mode}`} role="status">{notices[mode]}</p>;
}

export default function Dashboard() {
  const house = useHouse();
  const current = house.connected || house.mode === "demo";
  const now = current ? house.now : null;
  const readings = Object.fromEntries(rooms.map(({ id }) => [id, roomReading(house.rooms?.[id], now)]));
  const latest = Math.max(...Object.values(readings).map((room) => room.updatedAt ?? 0));
  const showTime = house.connected && validTimestamp(latest);

  return (
    <>
      <a className="skip-link" href="#main">Skip to dashboard</a>
      <Header house={house} />
      <main id="main" tabIndex={-1}>
        <section className="hero overview" id="overview" data-enter aria-labelledby="overview-title">
          <div className="wrap">
            <div className="overview-heading">
              <div><h1 id="overview-title">Home overview</h1><p>Occupancy, climate and security for a four-room home.</p></div>
              {showTime && <p className="updated"><Icon name="clock" size={16} /> Last sensor update {formatTime(latest)}</p>}
            </div>
            <ConnectionNotice mode={house.mode} />
            <div className="app-frame overview-grid">
              <FloorPlan readings={readings} />
              <div className="home-summary">
                <HouseOccupancy readings={Object.values(readings)} />
                <Security house={house} current={current} />
              </div>
            </div>
            <div className="rooms-heading" id="rooms"><h2>Room readings</h2><span>{rooms.length} rooms</span></div>
            <div className="room-cards">
              {rooms.map((room) => <RoomCard key={room.id} room={room} reading={readings[room.id]} />)}
            </div>
          </div>
        </section>
        <AlarmLog alarms={house.alarms} accessDenied={house.alarmAccessDenied} />
      </main>
    </>
  );
}
