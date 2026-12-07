const shapes = {
  home: <><path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 21v-6a3 3 0 0 1 6 0v6"/></>,
  grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
  history: <><path d="M3 12a9 9 0 1 1 2.5 6.3M3 4v8h7"/><path d="M12 7v5l3 2"/></>,
  thermometer: <><path d="M9 14.8V5a3 3 0 0 1 6 0v9.8a5 5 0 1 1-6 0Z"/><path d="M12 11v6.5"/><circle cx="12" cy="18" r="1"/></>,
  droplet: <path d="M12 2c-2.6 4.4-7 8.5-7 13a7 7 0 1 0 14 0c0-4.5-4.4-8.6-7-13Z"/>,
  shield: <><path d="M12 22s8-3.7 8-10V5l-8-3-8 3v7c0 6.3 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/></>,
  door: <><path d="M4 21h16M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M10 3v18m4-9h.01"/></>,
  crossing: <path d="M4 8h16m-4-4 4 4-4 4M20 16H4m4-4-4 4 4 4"/>,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0"/></>,
  sofa: <><path d="M5 12V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v4M5 18v2m14-2v2M7 15h10v-2a2 2 0 0 1 4 0v5H3v-5a2 2 0 0 1 4 0z"/></>,
  kitchen: <><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 8h16M8 5.5h.01m4 0h.01m4 0h.01"/><rect x="8" y="12" width="8" height="5" rx="1"/></>,
  bed: <><path d="M3 19V5m18 14v-7a2 2 0 0 0-2-2h-9v6M3 16h18"/><path d="M7 12h.01"/><circle cx="7" cy="12" r="2"/></>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
};

export default function Icon({ name, size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {shapes[name]}
    </svg>
  );
}
