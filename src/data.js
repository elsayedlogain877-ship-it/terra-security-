// Camera list: [id, name, zone, floor (G=Ground, U=Upper, P=Parking, R=Roof), frame age in seconds (null = no signal)]
export const CAMERAS = [
  ["CAM-01", "Lobby north", "Lobby and entrance", "G", 50],
  ["CAM-02", "Lobby south", "Lobby and entrance", "G", 36],
  ["CAM-03", "Main entrance", "Lobby and entrance", "G", 22],
  ["CAM-04", "East corridor", "Core and corridors", "G", null],
  ["CAM-05", "Elevator bank", "Core and corridors", "G", 41],
  ["CAM-06", "Service yard", "Back of house", "G", 190],
  ["CAM-07", "Parking ramp", "Parking", "P", 18],
  ["CAM-08", "Parking level 1", "Parking", "P", 27],
  ["CAM-09", "Stairwell B", "Core and corridors", "U", null],
  ["CAM-10", "Restaurant terrace", "Lounge and dining", "U", 33],
  ["CAM-11", "Meeting room 2", "Meeting rooms", "U", 160],
  ["CAM-12", "Lounge and dining", "Lounge and dining", "U", 45],
  ["CAM-13", "Roof access", "Rooftop", "R", 150],
  ["CAM-14", "Plant room", "Plant", "R", 200],
].map(([id, name, zone, fl, age]) => ({ id, name, zone, fl, age }));

export const age = (a) =>
  a == null ? "No signal" : a < 60 ? a + "s ago" : Math.floor(a / 60) + "m " + (a % 60) + "s";

export const stat = (c) => (c.age == null ? "off" : c.age >= 120 ? "stale" : "fresh");

export const STATUS_COLOR = { fresh: "var(--ok)", stale: "var(--amb)", off: "#7b857e" };

export const ALERTS0 = [
  { id: 1, cam: "CAM-14", type: "FIRE", text: "Smoke signature detected near the boiler intake.", place: "Plant room", ago: "2m ago" },
  { id: 2, cam: "CAM-07", type: "INTRUSION", text: "Person on foot inside the vehicle ramp after hours.", place: "Parking ramp", ago: "9m ago" },
  { id: 3, cam: "CAM-04", type: "MOTION", text: "Movement in a corridor that is normally empty at night.", place: "East corridor", ago: "14m ago" },
  { id: 4, cam: "CAM-06", type: "TAMPER", text: "Camera housing nudged, view angle shifted by 6 degrees.", place: "Service yard", ago: "38m ago", seen: true },
];

export const ACTIVITY0 = [
  ["System Armed", "Opened 2K at 08:13", "just now"],
  ["Camera inspected", "Lobby north · No issues", "12m ago"],
  ["Frame flagged stale", "Plant room", "28m ago"],
];

// Floor plans: [name, x%, y%, w%, h%, dimmed?]
export const ROOMS = {
  G: [["Entrance", 8, 8, 34, 24], ["East corridor", 50, 8, 22, 24, 1], ["Elevators", 76, 8, 18, 24], ["Lobby", 8, 36, 34, 34], ["Service yard", 50, 36, 44, 30], ["Reception", 8, 74, 34, 22], ["Stairs", 50, 70, 20, 26, 1], ["Retail unit", 74, 70, 20, 26, 1]],
  U: [["Lounge", 8, 8, 50, 40], ["Meeting rooms", 62, 8, 32, 40], ["Stairwell B", 8, 54, 30, 38, 1], ["Terrace", 44, 54, 50, 38]],
  R: [["Plant room", 8, 10, 44, 45], ["Roof access", 58, 10, 36, 45], ["Terrace deck", 8, 62, 86, 30, 1]],
};

// Camera dots on the plan: [camera id, x%, y%]
export const DOTS = {
  G: [["CAM-03", 25, 24], ["CAM-04", 61, 22], ["CAM-05", 85, 22], ["CAM-01", 25, 55], ["CAM-06", 72, 50], ["CAM-02", 25, 86]],
  U: [["CAM-12", 33, 28], ["CAM-11", 78, 28], ["CAM-09", 22, 74], ["CAM-10", 69, 74]],
  R: [["CAM-14", 30, 34], ["CAM-13", 76, 34]],
};

// Floor labels. Only floors that also appear in ROOMS have a plan on the map (Parking has none yet).
export const FLOOR_NAMES = { G: "Ground", U: "Upper", P: "Parking", R: "Rooftop" };
export const FLOOR_CODE = { Ground: "G", Upper: "U", Parking: "P", Rooftop: "R" };

export const camById = (id) => CAMERAS.find((c) => c.id === id);

// Camera state used across the app. Precedence: no signal > flagged for maintenance > stale > fresh.
export const camState = (c, flagged = []) => (c.age == null ? "off" : flagged.includes(c.id) ? "flag" : stat(c));
export const STATE_LABEL = { fresh: "Fresh", stale: "Stale", off: "Offline", flag: "Flagged" };

// Moment the app loaded. Frame ages above are "seconds before this moment", so capture times are derived from it.
export const BOOT = Date.now();
export const captureTime = (c) => (c.age == null ? null : BOOT - c.age * 1000);

// Every camera in this prototype is a static snapshot. No live video streams exist.
export const FEED_LABEL = "Static snapshot (not a live stream)";

// DEMO security roster. No individual staff names are used: the five admins are
// simply Admin 1 – Admin 5. The live roster is kept in team.js; this is only the
// seed used on first run.
// No phone numbers or other personal details are seeded: every entry is a generic
// demo role. A real number is only added by an administrator from the Team page.
export const SEED_TEAM = [
  { id: "M1", name: "Admin 1", role: "Admin", title: "Security lead", phone: "", email: "admin1@terra.security", notif: true, active: true },
  { id: "M2", name: "Admin 2", role: "Admin", title: "Control room", phone: "", email: "admin2@terra.security", notif: true, active: true },
  { id: "M3", name: "Admin 3", role: "Admin", title: "Patrol, ground floor", phone: "", email: "admin3@terra.security", notif: true, active: true },
  { id: "M4", name: "Admin 4", role: "Admin", title: "Patrol, parking", phone: "", email: "admin4@terra.security", notif: false, active: true },
  { id: "M5", name: "Admin 5", role: "Admin", title: "Roof and plant", phone: "", email: "admin5@terra.security", notif: true, active: false },
  // Part 3: demo accounts for the Security Personnel Portal.
  { id: "M6", name: "Security 1", role: "Security Member", title: "Patrol, ground floor", phone: "", email: "security1@terra.security", notif: true, active: true },
  { id: "M7", name: "Security 2", role: "Security Member", title: "Control room, night shift", phone: "", email: "security2@terra.security", notif: true, active: true },
];

// Official Egyptian emergency numbers. Used by the Emergency Contacts page and
// by every "Call now" action in the app. Calling only opens the phone dialler.
// An empty `number` means the line is listed without a dial number: no number is
// shown and no call button is rendered for it.
export const EMERGENCY_CONTACTS = [
  { id: "ambulance", name: "Ambulance", number: "123", icon: "✚", tone: "var(--ok)", desc: "Medical emergencies, injuries and collapsed casualties." },
  { id: "fire", name: "Fire Department / Civil Protection", number: "180", icon: "♨", tone: "var(--red)", desc: "Fire, smoke, burning smell or rescue operations." },
  { id: "police", name: "Police", number: "122", icon: "✋", tone: "var(--acc)", desc: "Intrusion, violence, theft and public safety." },
];

export const emergencyBy = (id) => EMERGENCY_CONTACTS.find((c) => c.id === id) || EMERGENCY_CONTACTS[0];
