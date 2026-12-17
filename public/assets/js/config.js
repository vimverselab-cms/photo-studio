/* ==========================================================================
   IVORY & GRAIN — CONFIG
   This is the only file you need to edit to rebrand the studio.
   Every page reads these values through CONFIG. Change them here, not in
   the HTML, so the whole theme stays in sync.
   ========================================================================== */

const CONFIG = {
  /* Brand ------------------------------------------------------------------ */
  brandName: "Ivory & Grain",
  brandInitials: "IG",
  brandTagline: "Wedding photography & films",
  brandCity: "Dhaka, Bangladesh",

  /* Contact & WhatsApp ----------------------------------------------------- */
  // International format only: country code + number, no +, no spaces.
  whatsappNumber: "8801817807594",
  phoneDisplay: "+880 1817-807594",
  email: "hello@ivoryandgrain.studio",
  address: "House 27, Road 11, Banani, Dhaka 1213",
  openingHours: "Saturday – Thursday, 10:00 – 19:00",
  mapsUrl: "https://maps.google.com/?q=Banani+Dhaka",

  socials: {
    facebook: "https://facebook.com/",
    instagram: "https://instagram.com/",
    youtube: "https://youtube.com/",
    tiktok: "https://tiktok.com/",
    whatsapp: "https://wa.me/8801817807594"
  },

  /* Booking & charges ------------------------------------------------------ */
  currency: "৳",
  advancePercent: 40,
  refPrefix: "PS",
  travelNote: "Outside Dhaka events: travel and stay are charged separately and confirmed with your quote.",
  responseNote: "The studio replies within one working day and holds a date for 48 hours while details are confirmed.",

  /* Booking form choices --------------------------------------------------- */
  eventTypes: ["Wedding", "Holud", "Engagement", "Pre-wedding", "Reception", "Birthday", "Corporate", "Other"],

  referralSources: [
    "Instagram",
    "Facebook",
    "A friend or family member",
    "Google search",
    "Wedding planner",
    "Saw us at an event",
    "Other"
  ],

  districts: [
    "Dhaka", "Gazipur", "Narayanganj", "Tangail", "Kishoreganj", "Manikganj", "Munshiganj", "Narsingdi",
    "Faridpur", "Gopalganj", "Madaripur", "Rajbari", "Shariatpur",
    "Chattogram", "Cox's Bazar", "Cumilla", "Brahmanbaria", "Chandpur", "Feni", "Lakshmipur", "Noakhali",
    "Khagrachhari", "Rangamati", "Bandarban",
    "Sylhet", "Habiganj", "Moulvibazar", "Sunamganj",
    "Khulna", "Bagerhat", "Chuadanga", "Jessore", "Jhenaidah", "Kushtia", "Magura", "Meherpur", "Narail", "Satkhira",
    "Rajshahi", "Bogura", "Chapainawabganj", "Joypurhat", "Naogaon", "Natore", "Pabna", "Sirajganj",
    "Barishal", "Barguna", "Bhola", "Jhalokati", "Patuakhali", "Pirojpur",
    "Rangpur", "Dinajpur", "Gaibandha", "Kurigram", "Lalmonirhat", "Nilphamari", "Panchagarh", "Thakurgaon",
    "Mymensingh", "Jamalpur", "Netrokona", "Sherpur"
  ],

  /* Local storage keys ----------------------------------------------------- */
  storageKeys: {
    booking: "ps_booking",
    client: "ps_client",
    waSeen: "ps_wa_seen",
    theme: "ps.theme.v1",
    history: "ps_bookings.v1"
  }
};

/* ---------- helpers (no need to edit below this line) --------------------- */

/* Bangladeshi grouping: 125000 -> 1,25,000 */
function formatBD(value) {
  const n = Math.round(Number(value) || 0);
  const sign = n < 0 ? "-" : "";
  const digits = String(Math.abs(n));
  if (digits.length <= 3) return sign + digits;
  const last3 = digits.slice(-3);
  const rest = digits.slice(0, -3);
  return sign + rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + last3;
}

/* 125000 -> ৳1,25,000 */
function formatPrice(value) {
  return CONFIG.currency + formatBD(value);
}

/* "2026-02-14" -> "14 Feb 2026" (local, no timezone drift) */
function formatDate(iso, options) {
  if (!iso) return "";
  const parts = String(iso).split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.toLocaleDateString("en-GB", Object.assign({ day: "numeric", month: "short", year: "numeric" }, options || {}));
}

/* Date object -> "14 Nov 2026, 7:42 PM" */
function formatRequestTime(date) {
  const d = date || new Date();
  const day = d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const time = d.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true }).toUpperCase();
  return day + ", " + time;
}

/* Build a WhatsApp deep link. Nothing is sent until the customer presses send. */
function waLink(message) {
  return "https://wa.me/" + CONFIG.whatsappNumber + "?text=" + encodeURIComponent(message);
}

/* Escape a string for safe use inside generated HTML. */
function escapeHTML(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/* The default WhatsApp opener used by every "Check your date" button. */
function checkDateLink() {
  return waLink("Hi " + CONFIG.brandName + ", I want to check a date for my event.");
}

/* Placeholder years shown in the footer until a page script replaces them. */
const STUDIO_START_YEAR = 2015;
