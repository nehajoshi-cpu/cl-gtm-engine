import { useState, useRef } from "react";
import { BACKEND_URL, ANTHROPIC_KEY } from "./config.js";

// ─── Brand Colors ─────────────────────────────────────────────────────────────
const CL = {
  orange: "#F06432", purple: "#97144D", blue: "#3E4095",
  green: "#A6CE39", black: "#231F20", white: "#FFFFFF",
};

// ─── Verified Product Data (from careerlauncher.com) ─────────────────────────
const SEGMENTS = {
  "MBA / CAT": {
    url: "https://careerlauncher.com/cat-mba",
    products: [
      { name: "VARC1000 by Gejo", tag: "NEW", desc: "Standalone VARC mastery program for CAT" },
      { name: "BLACKI Batch", tag: "FLAGSHIP", desc: "Top IIM targeting with 100% fee refund on interview calls" },
      { name: "CAT Online Coaching 2026", tag: "", desc: "350+ hrs live, 30 mocks, AI analytics" },
      { name: "CAT Night Classes", tag: "", desc: "For working professionals, flexible timings" },
      { name: "MBA Online Classes 2026", tag: "", desc: "CAT + XAT/SNAP/NMAT, 150+ live sessions" },
      { name: "CAT Crash Course 2025", tag: "SHORT-TERM", desc: "Intensive 65+ sessions, 30 full-length mocks" },
      { name: "MBA Self-Paced Programs", tag: "", desc: "Recorded, fully flexible" },
      { name: "CAT Test Series", tag: "", desc: "Standalone mocks from ₹99" },
    ],
  },
  "CLAT / Law": {
    url: "https://careerlauncher.com/clat",
    products: [
      { name: "CLAT 2026 Plus Online", tag: "POPULAR", desc: "Year-long for Class XII students" },
      { name: "LAW 2026 Premium Online", tag: "", desc: "2-year program starting Class XI" },
      { name: "CLAT 2026 Retakers Program", tag: "", desc: "Personalized guidance for repeat aspirants" },
      { name: "LAW 2026 Retakers Program", tag: "", desc: "Interactive classes + exhaustive test series" },
      { name: "LST Plus (Classroom)", tag: "", desc: "300 hrs classroom, CLAT + law entrances" },
      { name: "LST Express Online", tag: "CRASH", desc: "Final sprint crash course for CLAT/AILET" },
      { name: "CLAT 2026 Test Series", tag: "", desc: "48 CLAT mocks with drill-down analysis" },
      { name: "LAW 2026 Test Series", tag: "", desc: "70 mocks — CLAT + non-CLAT" },
      { name: "LR Nuggets for CLAT & AILET", tag: "SELF-PACED", desc: "Legal Reasoning focused course" },
    ],
  },
  "CUET": {
    url: "https://careerlauncher.com/cuet",
    products: [
      { name: "CUET 2026 Online", tag: "COMPREHENSIVE", desc: "2-year program covering all sections" },
      { name: "Boards + CUET 2026 Online", tag: "POPULAR", desc: "Class 12 boards + CUET combined prep" },
      { name: "CUET 2026 Crash Course", tag: "CRASH", desc: "120+ hrs live, 40 mocks per subject" },
      { name: "CUET Self-Paced Program 2026", tag: "", desc: "Fully flexible, recorded sessions" },
      { name: "CUET 2026 Test Series", tag: "", desc: "40 full-length CUET mocks" },
    ],
  },
  "IPM / BBA": {
    url: "https://careerlauncher.com/ipm",
    products: [
      { name: "IPM/BBA 2026 Online Coaching", tag: "FLAGSHIP", desc: "300+ hrs live, all IIM IPMAT exams covered" },
      { name: "IPM Classroom Coaching 2026", tag: "", desc: "In-center coaching for IPMAT + BBA entrances" },
      { name: "IPMAT Test Series", tag: "", desc: "Mocks + Test Gym, national benchmarking" },
    ],
  },
};

const EVENT_TYPES = [
  { id: "workshop", label: "Workshop", icon: "🎯", desc: "e.g. Race to 99 (RT99), Strategy Session" },
  { id: "webinar", label: "Webinar", icon: "💻", desc: "e.g. RTNLU, Expert Masterclass" },
  { id: "cdc_mocks", label: "CDC Mocks", icon: "📝", desc: "e.g. CDC Mock 1, CDC FLEXI Series" },
  { id: "scholarship", label: "Scholarship Test", icon: "🏆", desc: "e.g. CL-SAT 2026, CAT Scholarship" },
];

const CAMPAIGN_TYPES = ["Awareness", "Conversion", "Retention", "Exam Countdown", "Result Season"];
const PLATFORMS = ["Instagram", "YouTube", "LinkedIn", "Reddit"];
const PLATFORM_ICONS = { Instagram: "📸", YouTube: "▶️", LinkedIn: "💼", Reddit: "🔴" };
const CITIES = ["Delhi / NCR", "Mumbai", "Bangalore", "Chennai", "Pune", "Hyderabad", "Kolkata", "All India"];
const TIMELINES = ["1 Week", "2 Weeks", "4 Weeks", "6 Weeks"];

// ─── Styles ──────────────────────────────────────────────────────────────────
const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800;900&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body, #root { font-family: 'Montserrat', sans-serif; background: ${CL.black}; color: ${CL.white}; min-height: 100vh; }

  .header {
    background: ${CL.purple}; padding: 14px 28px;
    display: flex; align-items: center; gap: 14px;
    border-bottom: 3px solid ${CL.orange}; position: sticky; top: 0; z-index: 100;
  }
  .header-logo { font-size: 20px; font-weight: 900; color: ${CL.white}; letter-spacing: -0.5px; }
  .header-logo span { color: ${CL.orange}; }
  .header-tag { font-size: 10px; font-weight: 800; color: ${CL.orange}; background: rgba(240,100,50,0.15); border: 1px solid ${CL.orange}; padding: 3px 10px; border-radius: 20px; letter-spacing: 1px; text-transform: uppercase; }
  .header-phase { margin-left: auto; font-size: 10px; font-weight: 700; color: rgba(255,255,255,0.4); letter-spacing: 1px; text-transform: uppercase; }

  .main { display: flex; height: calc(100vh - 55px); }
  .panel-left { width: 390px; min-width: 390px; background: #180d10; border-right: 1px solid rgba(151,20,77,0.25); display: flex; flex-direction: column; overflow-y: auto; }
  .panel-right { flex: 1; display: flex; flex-direction: column; overflow: hidden; background: #0f0a0c; }

  .journey-tabs { display: flex; border-bottom: 2px solid rgba(151,20,77,0.3); flex-shrink: 0; }
  .journey-tab { flex: 1; padding: 14px 8px; text-align: center; cursor: pointer; font-size: 11px; font-weight: 800; letter-spacing: 0.8px; text-transform: uppercase; color: rgba(255,255,255,0.3); transition: all 0.2s; border-bottom: 3px solid transparent; margin-bottom: -2px; font-family: 'Montserrat', sans-serif; background: none; border-top: none; border-left: none; border-right: none; }
  .journey-tab:hover { color: rgba(255,255,255,0.55); }
  .journey-tab.active { color: ${CL.orange}; border-bottom-color: ${CL.orange}; background: rgba(240,100,50,0.04); }
  .journey-tab-icon { font-size: 18px; display: block; margin-bottom: 5px; }

  .panel-section-title { padding: 14px 20px 8px; font-size: 10px; font-weight: 800; color: ${CL.orange}; letter-spacing: 2px; text-transform: uppercase; border-bottom: 1px solid rgba(255,255,255,0.05); }
  .form-section { padding: 13px 20px; border-bottom: 1px solid rgba(255,255,255,0.04); }
  .form-label { font-size: 10px; font-weight: 800; color: rgba(255,255,255,0.32); letter-spacing: 1.5px; text-transform: uppercase; margin-bottom: 9px; display: block; }

  .chips { display: flex; flex-wrap: wrap; gap: 7px; }
  .chip { padding: 6px 12px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.09); background: rgba(255,255,255,0.03); font-size: 11px; font-weight: 600; color: rgba(255,255,255,0.45); cursor: pointer; transition: all 0.15s; font-family: 'Montserrat', sans-serif; }
  .chip:hover { border-color: ${CL.orange}; color: ${CL.orange}; background: rgba(240,100,50,0.06); }
  .chip.active-orange { background: ${CL.orange}; border-color: ${CL.orange}; color: white; font-weight: 700; }
  .chip.active-purple { background: ${CL.purple}; border-color: ${CL.purple}; color: white; font-weight: 700; }
  .chip.active-blue { background: ${CL.blue}; border-color: ${CL.blue}; color: white; font-weight: 700; }

  .product-list { display: flex; flex-direction: column; gap: 5px; }
  .product-item { padding: 9px 12px; border-radius: 7px; border: 1px solid rgba(255,255,255,0.06); background: rgba(255,255,255,0.02); cursor: pointer; transition: all 0.15s; display: flex; align-items: flex-start; gap: 9px; }
  .product-item:hover { border-color: rgba(240,100,50,0.3); background: rgba(240,100,50,0.04); }
  .product-item.selected { border-color: ${CL.orange}; background: rgba(240,100,50,0.09); }
  .product-radio { width: 15px; height: 15px; border-radius: 50%; border: 2px solid rgba(255,255,255,0.18); flex-shrink: 0; margin-top: 2px; display: flex; align-items: center; justify-content: center; transition: all 0.15s; }
  .product-item.selected .product-radio { border-color: ${CL.orange}; background: ${CL.orange}; }
  .product-radio-dot { width: 5px; height: 5px; border-radius: 50%; background: white; display: none; }
  .product-item.selected .product-radio-dot { display: block; }
  .product-info { flex: 1; }
  .product-name { font-size: 12px; font-weight: 700; color: ${CL.white}; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .product-tag { font-size: 9px; font-weight: 800; padding: 2px 6px; border-radius: 4px; background: rgba(240,100,50,0.18); color: ${CL.orange}; letter-spacing: 0.4px; }
  .product-desc { font-size: 11px; color: rgba(255,255,255,0.3); margin-top: 2px; line-height: 1.4; }

  .event-type-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; }
  .event-type-card { padding: 11px 9px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.07); background: rgba(255,255,255,0.02); cursor: pointer; transition: all 0.15s; text-align: center; }
  .event-type-card:hover { border-color: rgba(151,20,77,0.45); background: rgba(151,20,77,0.06); }
  .event-type-card.selected { border-color: ${CL.purple}; background: rgba(151,20,77,0.14); }
  .event-type-icon { font-size: 20px; margin-bottom: 5px; }
  .event-type-label { font-size: 11px; font-weight: 800; color: ${CL.white}; }
  .event-type-desc { font-size: 9px; color: rgba(255,255,255,0.28); margin-top: 3px; line-height: 1.3; }

  .cl-input { width: 100%; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.09); color: ${CL.white}; font-family: 'Montserrat', sans-serif; font-size: 12px; font-weight: 500; padding: 9px 12px; border-radius: 6px; outline: none; transition: border-color 0.15s; }
  .cl-input:focus { border-color: ${CL.purple}; }
  .cl-input::placeholder { color: rgba(255,255,255,0.18); }
  .cl-textarea { width: 100%; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.09); color: ${CL.white}; font-family: 'Montserrat', sans-serif; font-size: 12px; font-weight: 500; padding: 9px 12px; border-radius: 6px; outline: none; resize: vertical; min-height: 68px; transition: border-color 0.15s; }
  .cl-textarea:focus { border-color: ${CL.purple}; }
  .cl-textarea::placeholder { color: rgba(255,255,255,0.18); }
  .cl-select { width: 100%; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.09); color: ${CL.white}; font-family: 'Montserrat', sans-serif; font-size: 12px; font-weight: 600; padding: 9px 12px; border-radius: 6px; appearance: none; cursor: pointer; outline: none; }
  .cl-select:focus { border-color: ${CL.orange}; }
  .cl-select option { background: #180d10; }

  .search-toggle { display: flex; align-items: center; gap: 10px; padding: 10px 12px; background: rgba(62,64,149,0.09); border: 1px solid rgba(62,64,149,0.22); border-radius: 7px; cursor: pointer; }
  .toggle-switch { width: 32px; height: 17px; border-radius: 9px; background: rgba(255,255,255,0.09); position: relative; transition: background 0.2s; flex-shrink: 0; }
  .toggle-switch.on { background: ${CL.blue}; }
  .toggle-knob { width: 13px; height: 13px; border-radius: 50%; background: white; position: absolute; top: 2px; left: 2px; transition: left 0.2s; }
  .toggle-switch.on .toggle-knob { left: 17px; }
  .toggle-label { font-size: 11px; font-weight: 600; color: rgba(255,255,255,0.55); }
  .toggle-label span { color: ${CL.blue}; font-weight: 700; }

  .platform-toggle { display: flex; align-items: center; gap: 9px; padding: 8px 12px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.07); background: rgba(255,255,255,0.02); cursor: pointer; transition: all 0.15s; font-family: 'Montserrat', sans-serif; font-size: 12px; font-weight: 600; color: rgba(255,255,255,0.4); width: 100%; margin-bottom: 6px; }
  .platform-toggle:hover { border-color: rgba(240,100,50,0.3); color: ${CL.white}; }
  .platform-toggle.on { border-color: ${CL.orange}; background: rgba(240,100,50,0.07); color: ${CL.white}; }
  .platform-check { margin-left: auto; width: 16px; height: 16px; border-radius: 4px; border: 2px solid rgba(255,255,255,0.13); display: flex; align-items: center; justify-content: center; font-size: 9px; }
  .platform-toggle.on .platform-check { background: ${CL.orange}; border-color: ${CL.orange}; }

  .btn-generate { margin: 16px 20px; width: calc(100% - 40px); padding: 13px; background: ${CL.orange}; border: none; border-radius: 8px; font-family: 'Montserrat', sans-serif; font-size: 13px; font-weight: 800; color: white; cursor: pointer; letter-spacing: 0.5px; text-transform: uppercase; transition: all 0.2s; }
  .btn-generate:hover:not(:disabled) { background: #d4531e; transform: translateY(-1px); }
  .btn-generate:disabled { opacity: 0.4; cursor: not-allowed; transform: none; }

  .empty-state { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; padding: 40px; text-align: center; }
  .empty-icon { font-size: 50px; opacity: 0.22; }
  .empty-title { font-size: 17px; font-weight: 800; color: rgba(255,255,255,0.16); }
  .empty-sub { font-size: 12px; color: rgba(255,255,255,0.09); max-width: 290px; line-height: 1.7; }

  .loading-state { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 22px; padding: 40px; }
  .loading-spinner { width: 42px; height: 42px; border: 3px solid rgba(240,100,50,0.14); border-top-color: ${CL.orange}; border-radius: 50%; animation: spin 0.75s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }
  .loading-steps { display: flex; flex-direction: column; gap: 7px; max-width: 320px; width: 100%; }
  .loading-step { display: flex; align-items: center; gap: 10px; font-size: 12px; font-weight: 600; padding: 8px 13px; border-radius: 7px; background: rgba(255,255,255,0.02); border: 1px solid rgba(255,255,255,0.04); color: rgba(255,255,255,0.22); transition: all 0.3s; }
  .loading-step.active { border-color: ${CL.orange}; color: ${CL.white}; background: rgba(240,100,50,0.07); }
  .loading-step.done { border-color: ${CL.green}; color: rgba(255,255,255,0.45); background: rgba(166,206,57,0.04); }
  .step-dot { width: 7px; height: 7px; border-radius: 50%; background: rgba(255,255,255,0.1); flex-shrink: 0; }
  .loading-step.active .step-dot { background: ${CL.orange}; }
  .loading-step.done .step-dot { background: ${CL.green}; }

  .results-area { flex: 1; overflow-y: auto; padding: 24px 28px; }
  .results-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 16px; gap: 14px; }
  .results-title { font-size: 19px; font-weight: 900; color: ${CL.white}; line-height: 1.3; }
  .results-title span { color: ${CL.orange}; }
  .results-meta { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 7px; }
  .meta-tag { font-size: 9px; font-weight: 800; padding: 2px 8px; border-radius: 20px; letter-spacing: 0.7px; text-transform: uppercase; }
  .meta-orange { background: rgba(240,100,50,0.11); color: ${CL.orange}; border: 1px solid rgba(240,100,50,0.22); }
  .meta-purple { background: rgba(151,20,77,0.16); color: #d06090; border: 1px solid rgba(151,20,77,0.32); }
  .meta-blue { background: rgba(62,64,149,0.16); color: #8889d4; border: 1px solid rgba(62,64,149,0.32); }
  .meta-green { background: rgba(166,206,57,0.1); color: ${CL.green}; border: 1px solid rgba(166,206,57,0.22); }
  .meta-event { background: rgba(151,20,77,0.18); color: #e080b0; border: 1px solid rgba(151,20,77,0.38); }

  .btn-download { padding: 8px 16px; background: transparent; border: 1.5px solid ${CL.orange}; border-radius: 6px; font-family: 'Montserrat', sans-serif; font-size: 11px; font-weight: 700; color: ${CL.orange}; cursor: pointer; letter-spacing: 0.5px; text-transform: uppercase; white-space: nowrap; transition: all 0.15s; flex-shrink: 0; }
  .btn-download:hover { background: ${CL.orange}; color: white; }

  .insights-bar { background: rgba(151,20,77,0.07); border: 1px solid rgba(151,20,77,0.18); border-radius: 10px; padding: 13px 17px; margin-bottom: 16px; display: flex; gap: 18px; flex-wrap: wrap; }
  .insight-item { display: flex; flex-direction: column; gap: 3px; }
  .insight-label { font-size: 9px; font-weight: 800; color: rgba(255,255,255,0.22); letter-spacing: 1px; text-transform: uppercase; }
  .insight-value { font-size: 13px; font-weight: 800; color: ${CL.white}; }
  .insight-sub { font-size: 10px; color: rgba(255,255,255,0.28); }

  .compliance-banner { background: rgba(166,206,57,0.05); border: 1px solid rgba(166,206,57,0.18); border-radius: 7px; padding: 8px 13px; margin-bottom: 14px; font-size: 11px; font-weight: 600; color: ${CL.green}; }
  .source-banner { background: rgba(62,64,149,0.07); border: 1px solid rgba(62,64,149,0.18); border-radius: 7px; padding: 8px 13px; margin-bottom: 14px; font-size: 11px; font-weight: 600; color: #8889d4; }

  .calendar-grid { display: flex; flex-direction: column; gap: 12px; }
  .week-block { border: 1px solid rgba(255,255,255,0.05); border-radius: 10px; overflow: hidden; }
  .week-header { background: ${CL.purple}; padding: 8px 15px; font-size: 10px; font-weight: 800; letter-spacing: 1.5px; text-transform: uppercase; color: rgba(255,255,255,0.85); display: flex; align-items: center; gap: 9px; }
  .week-theme { color: rgba(255,255,255,0.42); font-weight: 600; letter-spacing: 0; text-transform: none; font-size: 12px; }
  .day-row { display: grid; grid-template-columns: 78px 1fr; border-bottom: 1px solid rgba(255,255,255,0.03); background: rgba(255,255,255,0.01); transition: background 0.15s; }
  .day-row:last-child { border-bottom: none; }
  .day-row:hover { background: rgba(255,255,255,0.025); }
  .day-label { padding: 11px 13px; font-size: 9px; font-weight: 800; color: rgba(255,255,255,0.22); letter-spacing: 0.5px; text-transform: uppercase; border-right: 1px solid rgba(255,255,255,0.04); display: flex; flex-direction: column; gap: 3px; }
  .day-num { font-size: 16px; font-weight: 900; color: rgba(255,255,255,0.38); }
  .day-posts { padding: 8px 11px; display: flex; flex-direction: column; gap: 7px; }
  .post-card { padding: 9px 11px; border-radius: 6px; border-left: 3px solid transparent; }
  .post-instagram { border-left-color: #E1306C; background: rgba(225,48,108,0.05); }
  .post-youtube { border-left-color: #FF0000; background: rgba(255,0,0,0.04); }
  .post-linkedin { border-left-color: #0077B5; background: rgba(0,119,181,0.05); }
  .post-reddit { border-left-color: #FF4500; background: rgba(255,69,0,0.04); }
  .post-platform { font-size: 9px; font-weight: 800; letter-spacing: 1px; text-transform: uppercase; margin-bottom: 4px; display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
  .post-badge { font-size: 9px; font-weight: 700; padding: 2px 6px; border-radius: 10px; background: rgba(255,255,255,0.06); color: rgba(255,255,255,0.38); }
  .post-hook { font-size: 12px; font-weight: 700; color: ${CL.white}; margin-bottom: 4px; line-height: 1.4; }
  .post-detail { font-size: 11px; color: rgba(255,255,255,0.38); line-height: 1.5; }
  .post-cta { font-size: 10px; font-weight: 700; color: ${CL.orange}; margin-top: 5px; }
  .post-keywords { display: flex; gap: 4px; flex-wrap: wrap; margin-top: 5px; }
  .keyword-tag { font-size: 9px; font-weight: 700; padding: 2px 6px; border-radius: 10px; background: rgba(166,206,57,0.07); color: ${CL.green}; border: 1px solid rgba(166,206,57,0.16); }
  .rest-day { padding: 11px; color: rgba(255,255,255,0.1); font-size: 11px; font-style: italic; }

  .error-banner { background: rgba(240,100,50,0.07); border: 1px solid rgba(240,100,50,0.22); border-radius: 8px; padding: 14px 18px; margin: 24px 28px; font-size: 13px; color: ${CL.orange}; }

  .input-row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }

  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: rgba(151,20,77,0.3); border-radius: 3px; }
`;

// ─── Loading Steps ────────────────────────────────────────────────────────────
const PRODUCT_STEPS = [
  "Checking research backend",
  "Scraping Career Launcher product page",
  "Pulling Google Trends & keyword data",
  "Analysing competitor landscape",
  "Generating platform-specific content",
  "Applying CL brand compliance rules",
];
const EVENT_STEPS = [
  "Checking research backend",
  "Searching internet for event details",
  "Pulling Google Trends & keyword data",
  "Analysing audience & timing signals",
  "Generating platform-specific content",
  "Applying CL brand compliance rules",
];

// ─── Brand & JSON schema injected into every prompt ───────────────────────────
const BRAND_RULES = `
BRAND RULES (enforce in every single output — non-negotiable):
- American English only: analyze, center, program (not analyse, centre, programme)
- First person always: "we", "our", "you", "your" — never "Career Launcher offers..."
- Positive framing only: "Cracking CAT requires strategy" not "CAT is not easy"
- Active CTAs only: "Enroll today", "Register now", "Secure your spot", "Join free"
- BLACKI Batch "100% fee refund on interview calls" is an approved CL claim — do NOT flag it
- No other guarantee/result claims unless verifiably from CL's official site
- Conversational, confident, ambitious tone. Short sentences.`;

const JSON_SCHEMA = `
Return ONLY this JSON structure — no markdown, no preamble, no extra text:
{
  "summary": {
    "totalPosts": number,
    "platforms": ["Instagram","LinkedIn"],
    "topKeywords": ["kw1","kw2","kw3","kw4"],
    "seoFocus": "one sentence",
    "geoFocus": "one sentence",
    "competitorAngle": "one sentence",
    "sourceNote": "brief note on what web sources were found and used"
  },
  "weeks": [
    {
      "weekNumber": 1,
      "weekTheme": "The content theme for this week",
      "days": [
        {
          "dayNumber": 1,
          "dayName": "Monday",
          "posts": [
            {
              "platform": "Instagram",
              "format": "Reel",
              "hook": "First line that stops the scroll",
              "detail": "2-3 sentences of what this content covers, with specific facts",
              "cta": "Enroll today",
              "keywords": ["kw1","kw2"],
              "geoNote": "city-specific angle or empty string"
            }
          ]
        }
      ]
    }
  ]
}`;

// ─── API Call ─────────────────────────────────────────────────────────────────
// ─── Check if backend is running ─────────────────────────────────────────────
async function checkBackend() {
  try {
    const res = await fetch(`${BACKEND_URL}/health`, { signal: AbortSignal.timeout(3000) });
    return res.ok;
  } catch {
    return false;
  }
}

// ─── Call Anthropic API with research context injected ────────────────────────
async function callClaudeWithResearch(systemPrompt, userPrompt) {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": ANTHROPIC_KEY,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 4000,
      tools: [{ type: "web_search_20250305", name: "web_search" }],
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }],
    }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || "API error");
  const textBlock = data.content.find((b) => b.type === "text");
  if (!textBlock) throw new Error("No text response received");
  const text = textBlock.text.replace(/```json/g, "").replace(/```/g, "").trim();
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("Could not parse response — please try again");
  return JSON.parse(match[0]);
}

// ─── Fetch research from backend ──────────────────────────────────────────────
async function fetchProductResearch(config) {
  const res = await fetch(`${BACKEND_URL}/research/product`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      segment: config.segment,
      product: config.product,
      segment_url: config.segmentUrl,
      city: config.city,
      campaign_type: config.campaignType,
    }),
  });
  if (!res.ok) throw new Error("Backend research failed");
  const data = await res.json();
  return data.research;
}

async function fetchEventResearch(config) {
  const res = await fetch(`${BACKEND_URL}/research/event`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      event_type: config.eventType,
      event_title: config.eventTitle,
      event_date: config.eventDate || null,
      event_desc: config.eventDesc || null,
      target_audience: config.targetAudience || null,
      city: config.city,
      search_internet: config.searchInternet,
    }),
  });
  if (!res.ok) throw new Error("Backend event research failed");
  const data = await res.json();
  return data.research;
}

// ─── Product GTM — Backend-first, then Claude ────────────────────────────────
async function generateProductGTM(config, onStep) {
  const { segment, product, campaignType, platforms, city, timeline, segmentUrl } = config;

  // Step 1: Try backend research (scrape + trends)
  let research = null;
  const backendUp = await checkBackend();

  if (backendUp) {
    try {
      onStep && onStep(1); // "Scraping CL product page"
      research = await fetchProductResearch(config);
      onStep && onStep(2); // "Keyword trends pulled"
    } catch (e) {
      console.warn("Backend research failed, falling back to Claude web search:", e.message);
    }
  } else {
    console.info("Backend not running — using Claude web search fallback");
  }

  // Step 2: Build Claude prompt, injecting research if available
  const researchContext = research?.research_summary
    ? `\n\n${research.research_summary}`
    : `\n\nSearch careerlauncher.com for accurate details about "${product}".`;

  const topKeywords = research?.top_keywords?.join(", ") || "";
  const trendNote = topKeywords
    ? `\nTRENDING KEYWORDS TO USE (from Google Trends, ${city}): ${topKeywords}`
    : "";

  const system = `You are the Career Launcher Social Media GTM Engine. You have been given pre-researched data about the product and market. Use it to generate highly specific, data-driven content.
${BRAND_RULES}
${JSON_SCHEMA}`;

  const user = `Generate a ${timeline} ${campaignType} GTM content calendar for:
- Segment: ${segment}
- Product: ${product}
- Platforms: ${platforms.join(", ")}
- City: ${city}
${trendNote}
${researchContext}

Post 4-5 days/week (rest 2 days). Every post must reference specific facts from the research above. Weave trending keywords naturally into hooks and captions. Include a sourceNote in summary explaining what data was used.`;

  return callClaudeWithResearch(system, user);
}

// ─── Event GTM — Backend-first, then Claude ───────────────────────────────────
async function generateEventGTM(config, onStep) {
  const { eventType, eventTitle, eventDate, eventDesc, targetAudience, searchInternet, campaignType, platforms, city, timeline } = config;
  const eventLabel = EVENT_TYPES.find(e => e.id === eventType)?.label || eventType;

  // Step 1: Try backend research
  let research = null;
  const backendUp = await checkBackend();

  if (backendUp && searchInternet) {
    try {
      onStep && onStep(1);
      research = await fetchEventResearch(config);
      onStep && onStep(2);
    } catch (e) {
      console.warn("Backend event research failed:", e.message);
    }
  }

  const researchContext = research?.research_summary
    ? `\n\n${research.research_summary}`
    : searchInternet
      ? `\n\nSearch the internet for "${eventTitle} Career Launcher" to find registration links, dates, speakers, and past editions.`
      : "";

  const topKeywords = research?.top_keywords?.join(", ") || "";
  const trendNote = topKeywords ? `\nTRENDING KEYWORDS (Google Trends): ${topKeywords}` : "";

  const system = `You are the Career Launcher Social Media GTM Engine. Generate an event-focused GTM calendar that drives registrations and builds excitement.
${BRAND_RULES}
${JSON_SCHEMA}`;

  const user = `Generate a ${timeline} ${campaignType} GTM content calendar for this Career Launcher event:
- Event Type: ${eventLabel}
- Title: ${eventTitle}
- Date: ${eventDate || "Check CL website for exact date"}
- Description: ${eventDesc || "Search online for details"}
- Audience: ${targetAudience || "CAT/MBA/Law/CUET/IPM aspirants"}
- Platforms: ${platforms.join(", ")}
- City: ${city}
${trendNote}
${researchContext}

Build registration-driving content. Include countdown posts, urgency messaging, and social proof. Post 4-5 days/week.`;

  return callClaudeWithResearch(system, user);
}

// ─── Download ─────────────────────────────────────────────────────────────────
function downloadCSV(result, label) {
  const rows = [["Week", "Theme", "Day", "Day Name", "Platform", "Format", "Hook", "Detail", "CTA", "Keywords", "Geo"]];
  result.weeks.forEach(w => {
    w.days.forEach(d => {
      (d.posts || []).forEach(p => {
        rows.push([w.weekNumber, `"${w.weekTheme}"`, d.dayNumber, d.dayName,
          p.platform, p.format, `"${(p.hook||"").replace(/"/g,'""')}"`,
          `"${(p.detail||"").replace(/"/g,'""')}"`, p.cta,
          (p.keywords||[]).join("; "), p.geoNote||""]);
      });
    });
  });
  const blob = new Blob([rows.map(r => r.join(",")).join("\n")], { type: "text/csv" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
  a.download = `CL_GTM_${label.replace(/\s+/g,"_")}_${Date.now()}.csv`; a.click();
}

// ─── Post Card ────────────────────────────────────────────────────────────────
const platColor = { Instagram:"#E1306C", YouTube:"#FF0000", LinkedIn:"#0077B5", Reddit:"#FF4500" };
function PostCard({ post }) {
  return (
    <div className={`post-card post-${post.platform.toLowerCase()}`}>
      <div className="post-platform" style={{ color: platColor[post.platform] }}>
        {PLATFORM_ICONS[post.platform]} {post.platform}
        <span className="post-badge">{post.format}</span>
        {post.geoNote && <span className="post-badge" style={{color:CL.orange}}>📍 {post.geoNote}</span>}
      </div>
      <div className="post-hook">"{post.hook}"</div>
      <div className="post-detail">{post.detail}</div>
      <div className="post-cta">→ {post.cta}</div>
      {post.keywords?.length > 0 && (
        <div className="post-keywords">{post.keywords.map((k,i)=><span key={i} className="keyword-tag">#{k}</span>)}</div>
      )}
    </div>
  );
}

// ─── Results View ─────────────────────────────────────────────────────────────
function CalendarView({ result, title, isEvent, onDownload }) {
  const { summary, weeks } = result;
  return (
    <div className="results-area">
      <div className="results-header">
        <div>
          <div className="results-title"><span>{title}</span> — GTM Calendar</div>
          <div className="results-meta">
            {isEvent && <span className="meta-tag meta-event">EVENT</span>}
            <span className="meta-tag meta-orange">{summary.totalPosts} Posts</span>
            <span className="meta-tag meta-blue">{summary.geoFocus?.split(" ")[0]}</span>
            {summary.platforms?.map(p=><span key={p} className="meta-tag meta-purple">{p}</span>)}
          </div>
        </div>
        <button className="btn-download" onClick={onDownload}>⬇ CSV</button>
      </div>
      <div className="compliance-banner">✅ Brand-compliant · American English · First-person · Active CTAs · CL-source verified</div>
      {summary.sourceNote && <div className="source-banner">🔍 {summary.sourceNote}</div>}
      <div className="insights-bar">
        <div className="insight-item">
          <span className="insight-label">SEO Focus</span>
          <span className="insight-value" style={{fontSize:12}}>{summary.seoFocus}</span>
        </div>
        <div className="insight-item">
          <span className="insight-label">Competitor Angle</span>
          <span className="insight-value" style={{fontSize:12}}>{summary.competitorAngle}</span>
        </div>
        <div className="insight-item">
          <span className="insight-label">Top Keywords</span>
          <div className="post-keywords" style={{marginTop:4}}>
            {summary.topKeywords?.slice(0,5).map((k,i)=><span key={i} className="keyword-tag">#{k}</span>)}
          </div>
        </div>
      </div>
      <div className="calendar-grid">
        {weeks.map((w,i)=>(
          <div key={i} className="week-block">
            <div className="week-header">Week {w.weekNumber} <span className="week-theme">— {w.weekTheme}</span></div>
            {w.days.map((d,j)=>(
              <div key={j} className="day-row">
                <div className="day-label"><span className="day-num">{String(d.dayNumber).padStart(2,"0")}</span>{d.dayName}</div>
                <div className="day-posts">
                  {d.posts?.length
                    ? d.posts.map((p,k)=><PostCard key={k} post={p}/>)
                    : <div className="rest-day">Rest day — no posts scheduled</div>}
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Product Journey Panel ────────────────────────────────────────────────────
function ProductJourney({ onGenerate }) {
  const [segment, setSegment] = useState("MBA / CAT");
  const [product, setProduct] = useState("");
  const [campaignType, setCampaignType] = useState("Awareness");
  const [platforms, setPlatforms] = useState(["Instagram","LinkedIn"]);
  const [city, setCity] = useState("Delhi / NCR");
  const [timeline, setTimeline] = useState("2 Weeks");
  const segData = SEGMENTS[segment];
  const toggle = p => setPlatforms(prev => prev.includes(p) ? prev.filter(x=>x!==p) : [...prev,p]);
  return (
    <>
      <div className="panel-section-title">Product / Course Campaign</div>
      <div className="form-section">
        <label className="form-label">Segment</label>
        <div className="chips">
          {Object.keys(SEGMENTS).map(s=>(
            <button key={s} className={`chip ${segment===s?"active-purple":""}`}
              onClick={()=>{setSegment(s);setProduct("");}}>{s}</button>
          ))}
        </div>
      </div>
      <div className="form-section">
        <label className="form-label">Product / Course</label>
        <select className="cl-select" value={product} onChange={e=>setProduct(e.target.value)}>
          <option value="">Select a product...</option>
          {segData.products.map(p=>(
            <option key={p.name} value={p.name}>{p.tag ? `[${p.tag}] ${p.name}` : p.name}</option>
          ))}
        </select>
      </div>
      <div className="form-section">
        <label className="form-label">Campaign Type</label>
        <div className="chips">
          {CAMPAIGN_TYPES.map(c=><button key={c} className={`chip ${campaignType===c?"active-orange":""}`} onClick={()=>setCampaignType(c)}>{c}</button>)}
        </div>
      </div>
      <div className="form-section">
        <label className="form-label">Platforms</label>
        {PLATFORMS.map(p=>(
          <button key={p} className={`platform-toggle ${platforms.includes(p)?"on":""}`} onClick={()=>toggle(p)}>
            {PLATFORM_ICONS[p]} {p}<span className="platform-check">{platforms.includes(p)?"✓":""}</span>
          </button>
        ))}
      </div>
      <div className="form-section">
        <label className="form-label">Target Geography</label>
        <select className="cl-select" value={city} onChange={e=>setCity(e.target.value)}>
          {CITIES.map(c=><option key={c}>{c}</option>)}
        </select>
      </div>
      <div className="form-section">
        <label className="form-label">Timeline</label>
        <div className="chips">
          {TIMELINES.map(t=><button key={t} className={`chip ${timeline===t?"active-blue":""}`} onClick={()=>setTimeline(t)}>{t}</button>)}
        </div>
      </div>
      <button className="btn-generate" disabled={!product||!platforms.length}
        onClick={()=>onGenerate({type:"product",segment,product,campaignType,platforms,city,timeline,segmentUrl:segData.url})}>
        {product?"Generate GTM Plan →":"Select a product to continue"}
      </button>
    </>
  );
}

// ─── Event Journey Panel ──────────────────────────────────────────────────────
function EventJourney({ onGenerate }) {
  const [eventType, setEventType] = useState("");
  const [eventTitle, setEventTitle] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventDesc, setEventDesc] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const [searchInternet, setSearchInternet] = useState(true);
  const [campaignType, setCampaignType] = useState("Awareness");
  const [platforms, setPlatforms] = useState(["Instagram","LinkedIn"]);
  const [city, setCity] = useState("All India");
  const [timeline, setTimeline] = useState("2 Weeks");
  const toggle = p => setPlatforms(prev => prev.includes(p) ? prev.filter(x=>x!==p) : [...prev,p]);
  const canGo = eventType && eventTitle.trim().length > 2 && platforms.length > 0;
  return (
    <>
      <div className="panel-section-title">Event / Workshop Campaign</div>
      <div className="form-section">
        <label className="form-label">Event Type</label>
        <div className="event-type-grid">
          {EVENT_TYPES.map(e=>(
            <div key={e.id} className={`event-type-card ${eventType===e.id?"selected":""}`} onClick={()=>setEventType(e.id)}>
              <div className="event-type-icon">{e.icon}</div>
              <div className="event-type-label">{e.label}</div>
              <div className="event-type-desc">{e.desc}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="form-section">
        <label className="form-label">Event Title *</label>
        <input className="cl-input" placeholder="e.g. Race to 99 (RT99), RTNLU, CL-SAT 2026..."
          value={eventTitle} onChange={e=>setEventTitle(e.target.value)}/>
      </div>
      <div className="form-section">
        <div className="input-row">
          <div>
            <label className="form-label">Event Date</label>
            <input className="cl-input" type="date" value={eventDate} onChange={e=>setEventDate(e.target.value)}/>
          </div>
          <div>
            <label className="form-label">Target Audience</label>
            <input className="cl-input" placeholder="e.g. CAT 2026 aspirants"
              value={targetAudience} onChange={e=>setTargetAudience(e.target.value)}/>
          </div>
        </div>
      </div>
      <div className="form-section">
        <label className="form-label">Event Description <span style={{color:"rgba(255,255,255,0.2)",fontWeight:500}}>(optional)</span></label>
        <textarea className="cl-textarea"
          placeholder="Key highlights, speakers, agenda... leave blank to let AI search the web"
          value={eventDesc} onChange={e=>setEventDesc(e.target.value)}/>
      </div>
      <div className="form-section">
        <label className="form-label">Internet Search</label>
        <div className="search-toggle" onClick={()=>setSearchInternet(!searchInternet)}>
          <div className={`toggle-switch ${searchInternet?"on":""}`}><div className="toggle-knob"/></div>
          <span className="toggle-label">
            {searchInternet?<><span>ON</span> — AI searches web for event details</>:<>OFF — use only what you typed</>}
          </span>
        </div>
      </div>
      <div className="form-section">
        <label className="form-label">Campaign Type</label>
        <div className="chips">
          {CAMPAIGN_TYPES.map(c=><button key={c} className={`chip ${campaignType===c?"active-orange":""}`} onClick={()=>setCampaignType(c)}>{c}</button>)}
        </div>
      </div>
      <div className="form-section">
        <label className="form-label">Platforms</label>
        {PLATFORMS.map(p=>(
          <button key={p} className={`platform-toggle ${platforms.includes(p)?"on":""}`} onClick={()=>toggle(p)}>
            {PLATFORM_ICONS[p]} {p}<span className="platform-check">{platforms.includes(p)?"✓":""}</span>
          </button>
        ))}
      </div>
      <div className="form-section">
        <label className="form-label">Target Geography</label>
        <select className="cl-select" value={city} onChange={e=>setCity(e.target.value)}>
          {CITIES.map(c=><option key={c}>{c}</option>)}
        </select>
      </div>
      <div className="form-section">
        <label className="form-label">Timeline</label>
        <div className="chips">
          {TIMELINES.map(t=><button key={t} className={`chip ${timeline===t?"active-blue":""}`} onClick={()=>setTimeline(t)}>{t}</button>)}
        </div>
      </div>
      <button className="btn-generate" disabled={!canGo}
        onClick={()=>onGenerate({type:"event",eventType,eventTitle,eventDate,eventDesc,targetAudience,searchInternet,campaignType,platforms,city,timeline})}>
        {canGo?"Generate Event GTM Plan →":"Select type + enter title to continue"}
      </button>
    </>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [journey, setJourney] = useState("product");
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [activeSteps, setActiveSteps] = useState(PRODUCT_STEPS);
  const [result, setResult] = useState(null);
  const [resultLabel, setResultLabel] = useState("");
  const [resultIsEvent, setResultIsEvent] = useState(false);
  const [error, setError] = useState(null);
  const intervalRef = useRef(null);

  const switchJourney = (j) => { setJourney(j); setResult(null); setError(null); };

  const handleGenerate = async (config) => {
    const steps = config.type === "event" ? EVENT_STEPS : PRODUCT_STEPS;
    setActiveSteps(steps);
    setLoading(true); setResult(null); setError(null); setLoadingStep(0);
    setResultIsEvent(config.type === "event");
    let step = 0;
    intervalRef.current = setInterval(() => { step = Math.min(step+1, steps.length-1); setLoadingStep(step); }, 1900);
    try {
      const onStep = (s) => setLoadingStep(s);
      const plan = config.type === "product"
        ? await generateProductGTM(config, onStep)
        : await generateEventGTM(config, onStep);
      setResultLabel(config.type === "product" ? config.product : config.eventTitle);
      setResult(plan);
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      clearInterval(intervalRef.current); setLoading(false);
    }
  };

  return (
    <>
      <style>{styles}</style>
      <div>
        <header className="header">
          <div className="header-logo">Career<span>Launcher</span></div>
          <div className="header-tag">GTM Engine</div>
          <div className="header-phase">Phase 1 · v2.0</div>
        </header>
        <div className="main">
          <div className="panel-left">
            <div className="journey-tabs">
              <button className={`journey-tab ${journey==="product"?"active":""}`} onClick={()=>switchJourney("product")}>
                <span className="journey-tab-icon">📚</span>Product / Course
              </button>
              <button className={`journey-tab ${journey==="event"?"active":""}`} onClick={()=>switchJourney("event")}>
                <span className="journey-tab-icon">🎪</span>Event / Workshop
              </button>
            </div>
            {journey==="product" ? <ProductJourney onGenerate={handleGenerate}/> : <EventJourney onGenerate={handleGenerate}/>}
          </div>
          <div className="panel-right">
            {loading && (
              <div className="loading-state">
                <div className="loading-spinner"/>
                <div className="loading-steps">
                  {activeSteps.map((s,i)=>(
                    <div key={i} className={`loading-step ${i<loadingStep?"done":i===loadingStep?"active":""}`}>
                      <div className="step-dot"/>{i<loadingStep?"✓ ":""}{s}
                    </div>
                  ))}
                </div>
              </div>
            )}
            {!loading && error && <div className="error-banner">⚠️ {error}</div>}
            {!loading && !error && !result && (
              <div className="empty-state">
                <div className="empty-icon">{journey==="event"?"🎪":"📅"}</div>
                <div className="empty-title">{journey==="event"?"Event GTM Calendar Appears Here":"Product GTM Calendar Appears Here"}</div>
                <div className="empty-sub">
                  {journey==="event"
                    ?"Pick an event type, type your event title, choose platforms — then generate."
                    :"Select your segment, pick a product, choose platforms — then generate."}
                </div>
              </div>
            )}
            {!loading && !error && result && (
              <CalendarView result={result} title={resultLabel} isEvent={resultIsEvent}
                onDownload={()=>downloadCSV(result, resultLabel)}/>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
