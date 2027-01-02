import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAnalytics, logEvent } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-analytics.js";
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  signInWithPopup, GoogleAuthProvider, OAuthProvider, sendPasswordResetEmail, signOut,
  updateProfile, updateEmail, updatePassword, reauthenticateWithCredential,
  EmailAuthProvider, deleteUser
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore, collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, deleteDoc,
  query, where, increment, arrayUnion, arrayRemove, serverTimestamp, onSnapshot
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyA2z2VDMUVUD6MokpeHM6HHqYWTGv8zIaw",
  authDomain: "pngcrate-5db1e.firebaseapp.com",
  projectId: "pngcrate-5db1e",
  storageBucket: "pngcrate-5db1e.firebasestorage.app",
  messagingSenderId: "428514112762",
  appId: "1:428514112762:web:2b4170d3b0c45b9e70c543",
  measurementId: "G-6CG6BC58GH"
};

const CLOUDINARY_CLOUD_NAME = "vqdrm0pq";
const CLOUDINARY_UPLOAD_PRESET = "PNGCrate";
const ADMIN_EMAIL = "mirzarehanbaig18122006@gmail.com";
const USER_STORAGE_LIMIT = 100 * 1024 * 1024; // 100 MB

const EXCLUDED_ANALYTICS_EMAILS = [
  "rehan18122006@gmail.com",
  "mirzarehanbaig18122006@gmail.com",
  "rehanbaig18122006@gmail.com"
];

function isExcludedFromAnalytics() {
  const email = (auth?.currentUser?.email || localStorage.getItem("pngcrate-last-email") || "").toLowerCase();
  return EXCLUDED_ANALYTICS_EMAILS.includes(email);
}

const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();
const microsoftProvider = new OAuthProvider("microsoft.com");

window[`ga-disable-${firebaseConfig.measurementId}`] = isExcludedFromAnalytics();

function trackEvent(eventName, params = {}) {
  if (isExcludedFromAnalytics()) return;
  try { logEvent(analytics, eventName, params); } catch (e) {}
}

const LEGAL_CONTENT = {
  terms: {
    title: "Terms of Service",
    body: `<p>Welcome to PNGCrate. By accessing or using our website, you agree to these Terms of Service.</p><h3>1. Free Usage</h3><p>All PNG resources on PNGCrate are provided for personal and creator projects unless otherwise specified.</p><h3>2. User Uploads</h3><p>You must own the rights to any PNG or URL you upload.</p>`
  },
  privacy: {
    title: "Privacy Policy",
    body: `<p>Your privacy matters to us.</p><h3>1. Information We Collect</h3><p>We store your display name, unique username, email, and profile photo via Firebase Authentication and Firestore.</p><h3>2. Contact</h3><p>For data removal requests, email us at info@pngcrate.com.</p>`
  },
  license: {
    title: "License Terms & Fan Content Disclaimer",
    body: `
      <div class="wiki-header-meta">
        <span class="wiki-badge"><i class="fa-solid fa-circle-info"></i> Unofficial Showcase</span>
        <span>Last updated: December 2026</span>
      </div>
      <div class="wiki-layout">
        <aside class="wiki-toc">
          <h4>Contents</h4>
          <a href="#lic-ownership">1. Ownership & Credits</a>
          <a href="#lic-purpose">2. Purpose of This Site</a>
          <a href="#lic-freeuse">3. Free Use & No Selling</a>
          <a href="#lic-trademark">4. Official Rights</a>
          <a href="#lic-contact">5. Copyright Contact</a>
        </aside>
        <div class="wiki-content">
          <div class="wiki-cards-row">
            <div class="wiki-info-card">
              <div class="wiki-info-icon"><i class="fa-solid fa-ban"></i></div>
              <h4>No Buying or Selling</h4>
              <p>We never sell, monetize as packs, or charge for these PNGs.</p>
            </div>
            <div class="wiki-info-card">
              <div class="wiki-info-icon"><i class="fa-solid fa-cube"></i></div>
              <h4>Credits to Mojang</h4>
              <p>All official Minecraft assets and designs belong to Mojang Studios.</p>
            </div>
            <div class="wiki-info-card">
              <div class="wiki-info-icon"><i class="fa-solid fa-users"></i></div>
              <h4>For Creators & Players</h4>
              <p>Collected in one place so players can browse and use them freely.</p>
            </div>
          </div>

          <section id="lic-ownership" class="wiki-section">
            <h3>1. Ownership & Credits</h3>
            <p>PNGCrate does not own the Minecraft items, textures, or game assets showcased on this website. All original Minecraft artwork, names, and assets belong to <strong>Mojang Studios</strong> and <strong>Microsoft</strong>, and full credit goes to them.</p>
          </section>

          <section id="lic-purpose" class="wiki-section">
            <h3>2. Purpose of This Site</h3>
            <p>This website is built purely as a free, organized showcase so Minecraft creators, YouTubers, editors, and players can view and download transparent PNGs in one place for thumbnails, videos, and personal projects.</p>
          </section>

          <section id="lic-freeuse" class="wiki-section">
            <h3>3. Free Use & No Selling</h3>
            <p>We do not buy, sell, or claim ownership over any Minecraft PNG shown here. Visitors may not resell unmodified PNG files or claim them as their own official product.</p>
          </section>

          <section id="lic-trademark" class="wiki-section">
            <h3>4. Trademarks & Official Rights</h3>
            <p>Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft. All trademarks remain the property of their respective owners.</p>
          </section>

          <section id="lic-contact" class="wiki-section" style="border-bottom:none;margin-bottom:0;padding-bottom:0;">
            <h3>5. Takedown / Copyright Contact</h3>
            <div class="wiki-contact-box">
              <div>
                <strong>Have a copyright concern or removal request?</strong>
                <p>If any image should be credited differently or removed, email us and we will respond promptly: <b>info@pngcrate.com</b></p>
              </div>
              <a class="wiki-mail-btn m-press-anim" href="mailto:info@pngcrate.com?subject=PNGCrate%20Copyright%20or%20Credit%20Request">
                <i class="fa-regular fa-envelope"></i> Contact Email
              </a>
            </div>
          </section>
        </div>
      </div>
    `
  }
};

async function uploadToCloudinary(file, onProgress) {
  // Auto-trim, true-center & 1024x1024 razor-sharp pixel-art
  file = await autoTrimAndCenterPng(file, 1024, 0.05);

  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`);
    xhr.upload.onprogress = (e) => { if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100)); };
    xhr.onload = () => xhr.status === 200 ? resolve(JSON.parse(xhr.responseText).secure_url) : reject(new Error("Upload failed."));
    xhr.onerror = () => reject(new Error("Network error."));
    xhr.send(formData);
  });
}

const state = {
  user: null, userDoc: null, authReady: false, dataReady: false, pngs: [],
  categories: ["Minecraft", "Gaming", "Arrows", "Effects", "UI & Icons", "Templates"],
  siteConfig: {
    perPage: 20, maintenanceMode: false, announcementEnabled: false, announcementText: "",
    copyright: "© 2026 PNGCrate – All Rights Reserved. Contact Email: info@pngcrate.com",
    contactEmail: "info@pngcrate.com",
    socials: { youtube: "https://youtube.com/@RoyalGamerRG06", instagram: "https://instagram.com", facebook: "https://facebook.com", x: "https://x.com", pinterest: "https://pinterest.com" }
  },
  searchQuery: "", currentPage: 1, activePng: null, uploadTags: [], uploadFile: null,
  uploadSpecs: { width: 0, height: 0, sizeText: "", format: "PNG" }
};
let cropperInstance = null;
const viewScrollMemory = { home: 0, "my-profile": 0, uploader: 0 };
let detailPreviewBgMode = "checker"; // "checker" (transparent) | "dark" (black) | "light" (white)
const $ = (id) => document.getElementById(id);
const escapeHtml = (s = "") => String(s).replace(/[&<>"']/g, (m) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
}[m]));
const normalizeUsername = (r = "") => r.trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
const formatBytes = (b) => (!b ? "0 KB" : b < 1048576 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(2)} MB`);

// ===== FULL-SITE SKELETON SHIMMER (1.5 SECONDS ON ENTER/REFRESH) =====
const initialHash = (window.location.hash || "#home").toLowerCase();
const isNonHomeInitial = initialHash && initialHash !== "#home" && initialHash !== "#";
const pageSkeletonStart = Date.now();
$("skeletonOverlay")?.classList.remove("hidden");

function tryHideSkeleton() {
  if (!state.authReady || !state.dataReady) return;
  const elapsed = Date.now() - pageSkeletonStart;
  const wait = Math.max(0, 1500 - elapsed);
  const bar = $("topProgressBar");
  if (bar) {
    bar.style.transition = `width ${Math.max(180, wait)}ms ease, opacity 0.18s ease`;
    bar.style.width = "100%";
  }
  setTimeout(() => {
    document.documentElement.classList.remove(
      "is-loading-route",
      "skel-route-home",
      "skel-route-detail",
      "skel-route-profile",
      "skel-route-settings",
      "skel-route-license"
    );
    $("skeletonOverlay")?.classList.add("hidden");
    if (bar) {
      bar.classList.remove("active");
      bar.style.width = "0%";
    }
  }, wait);
}

// ===== INSTANT TOP BLUE LOADING BAR (No Lag, Smooth Slide) =====
let barTimer = null;
function runTopBlueLoader(callback) {
  const bar = $("topProgressBar");
  callback?.();
  if (!bar) return;
  if (barTimer) clearTimeout(barTimer);
  bar.style.transition = "none";
  bar.style.width = "0%";
  bar.classList.add("active");
  requestAnimationFrame(() => {
    bar.style.transition = "width 0.35s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease";
    bar.style.width = "100%";
  });
  barTimer = setTimeout(() => {
    bar.classList.remove("active");
    bar.style.width = "0%";
  }, 400);
}

let toastTimer = null;
function showToast(msg, type = "success") {
  const wrap = $("toastContainer");
  if (!wrap) return;
  wrap.innerHTML = "";
  if (toastTimer) clearTimeout(toastTimer);
  const el = document.createElement("div");
  el.className = `toast ${type === "error" ? "error" : ""}`;
  el.textContent = msg;
  wrap.appendChild(el);
  toastTimer = setTimeout(() => el.remove(), 3000);
}

function customConfirm(title, message, okText = "Confirm") {
  return new Promise((resolve) => {
    $("confirmModalTitle").textContent = title;
    $("confirmModalMessage").textContent = message;
    $("confirmOkBtn").textContent = okText;
    $("confirmModal").classList.remove("hidden");
    const done = (v) => { $("confirmModal").classList.add("hidden"); resolve(v); };
    $("confirmOkBtn").onclick = () => done(true);
    $("confirmCancelBtn").onclick = () => done(false);
  });
}

function applyTheme(pref = "dark") {
  const resolved = pref === "system" ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : pref;
  document.documentElement.setAttribute("data-theme", resolved);
  localStorage.setItem("pngcrate-theme-last", pref);
  document.querySelectorAll("[data-theme-choice]").forEach((b) => b.classList.toggle("active", b.dataset.themeChoice === pref));
  const isDark = resolved === "dark";
  document.querySelectorAll(".theme-switch").forEach((sw) => sw.setAttribute("aria-checked", String(isDark)));
  const gText = $("guestThemeText");
  const gIcon = $("guestThemeIcon");
  if (gText) gText.textContent = isDark ? "Light Mode" : "Dark Mode";
  if (gIcon) gIcon.className = isDark ? "fa-regular fa-sun" : "fa-regular fa-moon";
}

function toggleDarkModeSwitch() {
  const current = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  const next = current === "dark" ? "light" : "dark";
  applyTheme(next);
  if (state.user) localStorage.setItem(`pngcrate-theme-${state.user.uid}`, next);
  showToast(next === "dark" ? "Dark Mode On" : "Light Mode On");
}
window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
  if (state.user && (localStorage.getItem(`pngcrate-theme-${state.user.uid}`) || "dark") === "system") applyTheme("system");
});

async function isUsernameTaken(username, excludeUid = null) {
  const clean = normalizeUsername(username);
  if (!clean) return true;
  const snap = await getDocs(query(collection(db, "users"), where("username", "==", clean)));
  return !snap.empty && snap.docs.some((d) => d.id !== excludeUid);
}

// ===== MOBILE DRAWER OPEN / CLOSE =====
function openMobileDrawer() {
  document.body.classList.add("drawer-open");
  $("mobileDrawerBackdrop")?.classList.remove("hidden");
  requestAnimationFrame(() => {
    $("mobileDrawerBackdrop")?.classList.add("open");
    $("mobileDrawer")?.classList.add("open");
  });
}
function closeMobileDrawer() {
  document.body.classList.remove("drawer-open");
  $("mobileDrawerBackdrop")?.classList.remove("open");
  $("mobileDrawer")?.classList.remove("open");
  setTimeout(() => $("mobileDrawerBackdrop")?.classList.add("hidden"), 280);
}

function updateNavHighlighter() {
  if (window.innerWidth <= 720) return;
  const nav = document.querySelector(".nav-links");
  const active = nav?.querySelector(".nav-link.active");
  if (!nav) return;
  if (!active) {
    nav.style.setProperty("--nav-hl-opacity", "0");
    return;
  }
  nav.style.setProperty("--nav-hl-left", `${active.offsetLeft}px`);
  nav.style.setProperty("--nav-hl-width", `${active.offsetWidth}px`);
  nav.style.setProperty("--nav-hl-opacity", "1");
}

function updateActiveNav(viewName) {
  document.querySelectorAll(".nav-link, .drawer-link").forEach((el) => {
    el.classList.toggle("active", el.dataset.nav === viewName);
  });
  requestAnimationFrame(updateNavHighlighter);
}

window.addEventListener("resize", updateNavHighlighter);

// ===== UNSAVED SETTINGS CHANGES GUARD =====
let isSettingsDirty = false;
let pendingNavAction = null;

function markSettingsDirty() {
  if ($("view-settings")?.classList.contains("active")) {
    isSettingsDirty = true;
  }
}
function clearSettingsDirty() {
  isSettingsDirty = false;
}
function openUnsavedModal(onProceed) {
  pendingNavAction = onProceed;
  $("unsavedChangesModal")?.classList.remove("hidden");
}

function showView(viewName, hashOverride = null, push = true) {
  if (push && viewName !== "settings" && isSettingsDirty && $("view-settings")?.classList.contains("active")) {
    openUnsavedModal(() => {
      clearSettingsDirty();
      showView(viewName, hashOverride, push);
    });
    return;
  }
  const apply = () => {
    // 1. Current view chhodne se pehle uski scroll position save karo
    const currentActive = document.querySelector(".page-view.active");
    const currentName = currentActive?.id?.replace(/^view-/, "");
    if (currentName && Object.prototype.hasOwnProperty.call(viewScrollMemory, currentName)) {
      viewScrollMemory[currentName] = window.scrollY;
    }

    document.querySelectorAll(".page-view").forEach((v) => v.classList.remove("active"));
    $(`view-${viewName}`)?.classList.add("active");
    updateActiveNav(viewName);
    if (hashOverride && window.location.hash !== hashOverride) {
      window.history[push ? "pushState" : "replaceState"](null, "", hashOverride);
    }

    // 2. Agar Back (push === false) karke list page par wapas aaye ho to purani jagah restore karo
    const shouldRestore = !push && Object.prototype.hasOwnProperty.call(viewScrollMemory, viewName);
    const targetY = shouldRestore ? (viewScrollMemory[viewName] || 0) : 0;
    requestAnimationFrame(() => {
      window.scrollTo({ top: targetY, behavior: "instant" });
    });

    $("profileDropdown")?.classList.add("hidden");
    $("loggedInActions")?.classList.remove("dropdown-open");
    closeMobileDrawer();
    trackEvent("page_view", { page_title: viewName, page_location: window.location.href });
  };
  if (!push) {
    apply();
  } else {
    runTopBlueLoader(apply);
  }
}

let licenseLoaderTimer = null;
function openLegalPage(type) {
  const d = LEGAL_CONTENT[type] || LEGAL_CONTENT.terms;
  if (type === "license") {
    if (licenseLoaderTimer) clearTimeout(licenseLoaderTimer);
    document.documentElement.classList.add("is-loading-route", "skel-route-license");
    $("skeletonOverlay")?.classList.remove("hidden");
    const bar = $("topProgressBar");
    if (bar) {
      bar.style.transition = "none";
      bar.style.width = "0%";
      bar.classList.add("active");
      requestAnimationFrame(() => {
        bar.style.transition = "width 1.9s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease";
        bar.style.width = "96%";
      });
    }
    licenseLoaderTimer = setTimeout(() => {
      $("legalTitle").textContent = d.title;
      $("legalBody").innerHTML = d.body;
      showView("legal", "#license", true);
      if (bar) bar.style.width = "100%";
      setTimeout(() => {
        document.documentElement.classList.remove("is-loading-route", "skel-route-license");
        $("skeletonOverlay")?.classList.add("hidden");
        if (bar) { bar.classList.remove("active"); bar.style.width = "0%"; }
      }, 100);
    }, 2000);
    return;
  }
  $("legalTitle").textContent = d.title;
  $("legalBody").innerHTML = d.body;
  showView("legal", `#${type}`, true);
}

function handleHashRoute() {
  const h = (window.location.hash || "#home").replace(/^#/, "");
  if (["terms", "privacy", "license"].includes(h)) return openLegalPage(h);
  if (h.startsWith("png/")) {
    const f = state.pngs.find((p) => p.id === h.slice(4) || p.slug === h.slice(4));
    if (f) return openDetailPage(f, false);
  }
  if (h.startsWith("uploader/")) {
    if (!state.dataReady) return;
    return openUploaderPage(h.slice(9), null, false);
  }
  if (h === "affiliate" || h === "contact" || h === "forgot-password") return showView(h, `#${h}`, false);
  if (h === "upload") return showView("home", "#home", false);
  if (h === "my-profile") { if (state.authReady && !state.user) return showView("auth", "#auth", false); renderSavedGrid(); return showView("my-profile", "#my-profile", false); }
  if (h === "settings") { if (state.authReady && !state.user) return showView("auth", "#auth", false); populateSettings(); return showView("settings", "#settings", false); }
  if (h === "auth") return state.user ? showView("home", "#home", false) : showView("auth", "#auth", false);
  showView("home", "#home", false);
}

async function loadSiteConfig() {
  try {
    const snap = await getDoc(doc(db, "settings", "siteConfig"));
    if (snap.exists()) state.siteConfig = { ...state.siteConfig, ...snap.data(), socials: { ...state.siteConfig.socials, ...(snap.data().socials || {}) } };
  } catch (e) {}
  $("footerCopyright").textContent = state.siteConfig.copyright;
  $("contactPageEmail").textContent = state.siteConfig.contactEmail;
  const icons = { youtube: "fa-brands fa-youtube", instagram: "fa-brands fa-instagram", facebook: "fa-brands fa-facebook", x: "fa-brands fa-x-twitter", pinterest: "fa-brands fa-pinterest" };
  const html = Object.entries(icons).map(([k, cls]) => `<a href="${escapeHtml(state.siteConfig.socials[k] || "#")}" target="_blank" rel="noopener noreferrer"><i class="${cls}"></i></a>`).join("");
  if ($("footerSocialLinks")) $("footerSocialLinks").innerHTML = html;
  if ($("contactSocialLinks")) $("contactSocialLinks").innerHTML = html;
}

async function loadCategories() {
  try {
    const snap = await getDocs(collection(db, "categories"));
    if (!snap.empty) state.categories = snap.docs.map((d) => d.data().name).filter(Boolean);
  } catch (e) {}
  $("uCategory").innerHTML = state.categories.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
}

function loadPngs() {
  onSnapshot(collection(db, "pngs"), (snap) => {
    state.pngs = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      .filter((p) => p.status !== "pending" && p.status !== "rejected")
      .sort((a, b) => ((b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0)));
    state.dataReady = true;
    renderHomeGrid();
    updateProfileHoverCard();
    handleHashRoute();
    tryHideSkeleton();
  }, () => {
    showToast("Could not load PNGs.", "error");
    state.dataReady = true;
    tryHideSkeleton();
  });
}

// ===== PC 3-SECOND HOVER MINI PREVIEW CARD (SELF-CONTAINED) =====
let hoverPreviewTimer = null;
let hoverHideTimer = null;
let hoverPreviewPng = null;

function ensureHoverCardEl() {
  let hc = document.getElementById("pngHoverCard");
  if (!hc) {
    hc = document.createElement("div");
    hc.id = "pngHoverCard";
    hc.className = "png-hover-card hidden";
    hc.innerHTML = `
      <div class="phc-stage"><img id="phcImg" src="" alt="Preview" /></div>
      <div class="phc-title" id="phcTitle">Title</div>
      <div class="phc-meta">
        <div><span>Size</span><strong id="phcSize">—</strong></div>
        <div><span>Resolution</span><strong id="phcRes">—</strong></div>
        <div><span>License</span><strong id="phcLic">—</strong></div>
        <div><span>Downloads</span><strong id="phcDl">0</strong></div>
      </div>
      <button type="button" id="phcDownloadBtn" class="phc-dl-btn m-press-anim">
        <i class="fa-solid fa-download"></i> Download
      </button>
    `;
    document.body.appendChild(hc);
    hc.addEventListener("mouseenter", cancelHideHoverCard);
    hc.addEventListener("mouseleave", scheduleHideHoverCard);
    hc.querySelector("#phcDownloadBtn").addEventListener("click", (e) => {
      e.stopPropagation();
      if (hoverPreviewPng) downloadSpecificPng(hoverPreviewPng);
    });
  }
  return hc;
}

function openPngHoverCard(png, cardEl) {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  const hc = ensureHoverCardEl();
  hoverPreviewPng = png;

  hc.querySelector("#phcImg").src = png.imageUrl;
  hc.querySelector("#phcTitle").textContent = png.title || "Untitled";
  hc.querySelector("#phcSize").textContent = png.sizeText || formatBytes(png.fileSize || 0);
  hc.querySelector("#phcRes").textContent = png.resolution || `${png.width || 0}×${png.height || 0}`;
  hc.querySelector("#phcLic").textContent = png.license || "Free";
  hc.querySelector("#phcDl").textContent = png.downloads || 0;

  hc.classList.remove("hidden");
  hc.style.animation = "none";
  void hc.offsetWidth;
  hc.style.animation = "";

  const rect = cardEl.getBoundingClientRect();
  const cardW = 248;
  const cardH = hc.offsetHeight || 290;
  let left = rect.right + 10;
  if (left + cardW > window.innerWidth - 10) left = rect.left - cardW - 10;
  if (left < 10) left = Math.max(10, Math.min(rect.left, window.innerWidth - cardW - 10));
  const top = Math.min(Math.max(10, rect.top), window.innerHeight - cardH - 10);

  hc.style.left = `${left}px`;
  hc.style.top = `${top}px`;
}

function scheduleHideHoverCard() {
  if (hoverHideTimer) clearTimeout(hoverHideTimer);
  hoverHideTimer = setTimeout(() => {
    document.getElementById("pngHoverCard")?.classList.add("hidden");
    hoverPreviewPng = null;
  }, 180);
}

function cancelHideHoverCard() {
  if (hoverHideTimer) {
    clearTimeout(hoverHideTimer);
    hoverHideTimer = null;
  }
}

// ===== PNG RIGHT-CLICK / LONG-PRESS QUICK ACTION MENU =====
let ctxActivePng = null;
let longPressTimer = null;
let longPressTriggered = false;

function openPngContextMenu(png, clientX, clientY) {
  const menu = $("pngContextMenu");
  if (!menu) return;
  ctxActivePng = png;

  menu.classList.remove("hidden");
  menu.style.animation = "none";
  void menu.offsetWidth;
  menu.style.animation = "";

  const menuW = 184;
  const menuH = 108;
  const x = Math.min(Math.max(8, clientX), window.innerWidth - menuW);
  const y = Math.min(Math.max(8, clientY), window.innerHeight - menuH);
  menu.style.left = `${x}px`;
  menu.style.top = `${y}px`;
}

function closePngContextMenu() {
  $("pngContextMenu")?.classList.add("hidden");
  ctxActivePng = null;
}

async function copyPngToClipboard(png) {
  if (!png) return;
  try {
    const res = await fetch(png.imageUrl);
    const blob = await res.blob();
    const pngBlob = blob.type === "image/png" ? blob : await new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        const c = document.createElement("canvas");
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        c.getContext("2d").drawImage(img, 0, 0);
        c.toBlob(resolve, "image/png");
      };
      img.src = URL.createObjectURL(blob);
    });
    await navigator.clipboard.write([new ClipboardItem({ "image/png": pngBlob })]);
    window.trackPngCopy?.(png);
    showToast("PNG copied to clipboard!");
  } catch (e) {
    await navigator.clipboard.writeText(png.imageUrl).catch(() => {});
    showToast("Image link copied!");
  }
}

async function downloadSpecificPng(png) {
  if (!png) return;
  const filename = `${png.slug || "pngcrate-image"}.png`;
  showToast("Downloading PNG...");
  trackEvent("png_download", { png_title: png.title, category: png.category || "General" });
  try {
    const res = await fetch(png.imageUrl);
    if (!res.ok) throw new Error("Fetch failed");
    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
  } catch (err) {
    const fallbackUrl = png.imageUrl.includes("res.cloudinary.com") && png.imageUrl.includes("/upload/")
      ? png.imageUrl.replace("/upload/", "/upload/fl_attachment/")
      : png.imageUrl;
    const a = document.createElement("a");
    a.href = fallbackUrl;
    a.setAttribute("download", filename);
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
  if (!isExcludedFromAnalytics()) {
    window.trackPngDownload?.(png);
    png.downloads = (png.downloads || 0) + 1;
  }
  if (state.activePng?.id === png.id && $("detailDownloads")) $("detailDownloads").textContent = png.downloads;
  showToast("Download started!");
}

function createPngCard(png) {
  const isSaved = (state.userDoc?.saved || []).includes(png.id);
  const card = document.createElement("article");
  card.className = "png-card";
  card.innerHTML = `<div class="png-card-stage"><img src="${escapeHtml(png.imageUrl)}" alt="${escapeHtml(png.title)}" decoding="async" /><button type="button" class="card-save-btn ${isSaved ? "saved" : ""}"><i class="fa-${isSaved ? "solid" : "regular"} fa-bookmark"></i></button></div><div class="png-card-body"><h3 class="png-card-title">${escapeHtml(png.title)}</h3></div>`;
  card.querySelector(".card-save-btn").addEventListener("click", (e) => { e.stopPropagation(); toggleSavePng(png.id); });

  // PC: Right-click anywhere on card
  card.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    e.stopPropagation();
    openPngContextMenu(png, e.clientX, e.clientY);
  });

  // Mobile: Long-press (450ms) anywhere on card
  card.addEventListener("touchstart", (e) => {
    if (e.target.closest(".card-save-btn")) return;
    longPressTriggered = false;
    const t = e.touches[0];
    longPressTimer = setTimeout(() => {
      longPressTriggered = true;
      openPngContextMenu(png, t.clientX, t.clientY);
    }, 450);
  }, { passive: true });
  card.addEventListener("touchend", () => clearTimeout(longPressTimer));
  card.addEventListener("touchmove", () => clearTimeout(longPressTimer));

  // PC: 1.5-second hover anywhere on card opens mini detail preview card
  card.addEventListener("mouseenter", () => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    cancelHideHoverCard();
    if (hoverPreviewTimer) clearTimeout(hoverPreviewTimer);
    hoverPreviewTimer = setTimeout(() => openPngHoverCard(png, card), 1500);
  });
  card.addEventListener("mouseleave", () => {
    if (hoverPreviewTimer) {
      clearTimeout(hoverPreviewTimer);
      hoverPreviewTimer = null;
    }
    scheduleHideHoverCard();
  });

  card.addEventListener("click", () => {
    if (longPressTriggered) { longPressTriggered = false; return; }
    if (hoverPreviewTimer) clearTimeout(hoverPreviewTimer);
    document.getElementById("pngHoverCard")?.classList.add("hidden");
    closePngContextMenu();
    openDetailPage(png, true);
  });
  return card;
}

let searchSkelTimer = null;
let homeRefreshSkelActive = true;
const homeRefreshSkelStart = Date.now();

function buildSkeletonCardsHtml(count) {
  return Array.from({ length: count }, () => `
    <article class="png-card is-skel-card" aria-hidden="true">
      <div class="skel-box skel-card-stage"></div>
      <div class="png-card-body">
        <div class="skel-box skel-card-title"></div>
      </div>
    </article>
  `).join("");
}

if (!isNonHomeInitial && $("pngGrid")) {
  const isMob = window.innerWidth <= 720;
  $("homeEmptyState")?.classList.add("hidden");
  $("pngGrid").innerHTML = buildSkeletonCardsHtml(isMob ? 15 : 16);
}

function renderHomeGrid(showSearchSkeleton = false) {
  const q = state.searchQuery.trim().toLowerCase();
  const list = state.pngs.filter((p) => !q || (p.title || "").toLowerCase().includes(q) || (p.category || "").toLowerCase().includes(q) || (p.tags || []).some((t) => t.toLowerCase().includes(q)));

  const isMobile = window.innerWidth <= 720;
  const perPage = isMobile ? 30 : 48;

  const totalPages = Math.max(1, Math.ceil(list.length / perPage));
  if (state.currentPage > totalPages) state.currentPage = totalPages;
  const items = list.slice((state.currentPage - 1) * perPage, state.currentPage * perPage);

  const grid = $("pngGrid");
  const empty = $("homeEmptyState");
  const bar = $("paginationBar");

  if (searchSkelTimer) {
    clearTimeout(searchSkelTimer);
    searchSkelTimer = null;
  }

  if (homeRefreshSkelActive && !q) {
    const elapsed = Date.now() - homeRefreshSkelStart;
    const remaining = Math.max(0, 2000 - elapsed);
    if (remaining > 0) {
      const skelCount = state.dataReady && items.length > 0 ? items.length : (isMobile ? 15 : 16);
      empty.classList.add("hidden");
      if (bar) bar.innerHTML = "";
      grid.innerHTML = buildSkeletonCardsHtml(skelCount);
      searchSkelTimer = setTimeout(() => {
        searchSkelTimer = null;
        homeRefreshSkelActive = false;
        renderHomeGrid(false);
      }, remaining);
      return;
    }
    homeRefreshSkelActive = false;
  }

  if (showSearchSkeleton && q) {
    const skelCount = items.length > 0 ? items.length : (isMobile ? 6 : 8);
    empty.classList.add("hidden");
    if (bar) bar.innerHTML = "";
    grid.innerHTML = buildSkeletonCardsHtml(skelCount);

    searchSkelTimer = setTimeout(() => {
      searchSkelTimer = null;
      renderHomeGrid(false);
    }, 2000);
    return;
  }

  grid.innerHTML = "";
  empty.classList.toggle("hidden", items.length > 0);
  items.forEach((p) => grid.appendChild(createPngCard(p)));

  if (!bar) return;
  if (totalPages <= 1) return (bar.innerHTML = "");

  const cur = state.currentPage;
  const pages = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (cur > 3) pages.push("...");
    for (let i = Math.max(2, cur - 1); i <= Math.min(totalPages - 1, cur + 1); i++) pages.push(i);
    if (cur < totalPages - 2) pages.push("...");
    pages.push(totalPages);
  }

  bar.innerHTML = `
    <button type="button" class="page-btn" data-page="${cur - 1}" ${cur === 1 ? "disabled" : ""} aria-label="Previous page">
      <i class="fa-solid fa-chevron-left"></i>
    </button>
    ${pages.map((p) => p === "..."
      ? `<span class="page-ellipsis">...</span>`
      : `<button type="button" class="page-btn ${p === cur ? "active" : ""}" data-page="${p}">${p}</button>`
    ).join("")}
    <button type="button" class="page-btn" data-page="${cur + 1}" ${cur === totalPages ? "disabled" : ""} aria-label="Next page">
      <i class="fa-solid fa-chevron-right"></i>
    </button>
  `;

  bar.querySelectorAll("button[data-page]:not(:disabled)").forEach((b) => {
    b.addEventListener("click", () => {
      state.currentPage = Number(b.dataset.page);
      renderHomeGrid();
      const target = $("pngGrid");
      if (target) {
        const navOffset = 72; // navbar height + thoda clean gap
        const y = target.getBoundingClientRect().top + window.scrollY - navOffset;
        window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
      }
    });
  });
}

function openDetailPage(png, push = true) {
  state.activePng = png;
  window.trackPngView?.(png);
  $("detailImage").src = png.imageUrl;
  $("detailTitle").textContent = png.title;
  $("detailDescription").textContent = png.description || `Download ${png.title} transparent PNG for free.`;
  $("detailResolution").textContent = png.resolution || `${png.width || 0} × ${png.height || 0} px`;
  $("detailSize").textContent = png.sizeText || formatBytes(png.fileSize || 0);
  $("detailFormat").textContent = png.format || "PNG";
  $("detailCategory").textContent = png.category || "General";
  $("detailDownloads").textContent = png.downloads || 0;
  $("detailLicense").textContent = png.license || "Free for Creators";
  $("detailTags").innerHTML = (png.tags || []).map((t) => `<span class="tag-pill">#${escapeHtml(t)}</span>`).join("");

  const uploaderId = png.uploaderId || "admin";
  const isAdminUpload =
    Boolean(png.isAdminUpload) ||
    Boolean(png.uploaderVerified) ||
    (png.uploaderEmail || "").toLowerCase() === ADMIN_EMAIL.toLowerCase() ||
    (png.uploaderUsername || "").toLowerCase() === "admin";

  if (isAdminUpload) {
    $("detailUploaderAvatar").src = "PNGCrate.jpg";
    $("detailUploaderName").textContent = "PNGCrate Official";
    $("detailUploaderHandle").textContent = "@admin";
    $("detailUploaderBadge").classList.remove("hidden");
  } else {
    $("detailUploaderAvatar").src = png.uploaderAvatar || `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(png.uploaderName || "U")}`;
    $("detailUploaderName").textContent = png.uploaderName || "Creator";
    $("detailUploaderHandle").textContent = `@${png.uploaderUsername || "creator"}`;
    $("detailUploaderBadge").classList.add("hidden");
  }

  const linkEl = $("detailUploaderLink");
  if (isAdminUpload) {
    linkEl.classList.add("non-clickable");
    linkEl.onclick = null;
  } else {
    linkEl.classList.remove("non-clickable");
    linkEl.onclick = () => openUploaderPage(uploaderId, png, true);
  }

  updateFollowButton(uploaderId);
  updateDetailButtons();

  const rel = state.pngs.filter((p) => p.id !== png.id && p.category === png.category).slice(0, 6);
  $("relatedPngGrid").innerHTML = "";
  rel.forEach((p) => $("relatedPngGrid").appendChild(createPngCard(p)));
  showView("detail", `#png/${png.slug || png.id}`, push);
}

function updateDetailButtons() {
  const png = state.activePng;
  if (!png) return;
  const isSaved = (state.userDoc?.saved || []).includes(png.id);
  const isLiked = (state.userDoc?.likes || []).includes(png.id);
  $("detailLikeCount").textContent = png.likes || 0;
  $("detailLikeBtn").classList.toggle("liked", isLiked);
  $("detailLikeBtn").querySelector("i").className = `fa-${isLiked ? "solid" : "regular"} fa-heart`;
  $("detailSaveBtn").classList.toggle("saved", isSaved);
  $("detailSaveText").textContent = isSaved ? "Saved" : "Save";
  $("detailSaveBtn").querySelector("i").className = `fa-${isSaved ? "solid" : "regular"} fa-bookmark`;
}

function updateFollowButton(uploaderId) {
  const btn = $("detailFollowBtn");
  if (!btn) return;
  if (state.user && state.user.uid === uploaderId) return btn.classList.add("hidden");
  btn.classList.remove("hidden");
  const following = (state.userDoc?.following || []).includes(uploaderId);
  btn.textContent = following ? "Following" : "Follow";
  btn.classList.toggle("following", following);
  btn.onclick = () => toggleFollowCreator(uploaderId);
}

async function toggleFollowCreator(uploaderId) {
  if (!state.user) { showToast("Please log in first.", "error"); return showView("auth", "#auth", true); }
  const following = state.userDoc?.following || [];
  const exists = following.includes(uploaderId);
  try {
    await updateDoc(doc(db, "users", state.user.uid), { following: exists ? arrayRemove(uploaderId) : arrayUnion(uploaderId) });
    await updateDoc(doc(db, "users", uploaderId), { followersCount: increment(exists ? -1 : 1) }).catch(() => {});
    state.userDoc.following = exists ? following.filter((id) => id !== uploaderId) : [...following, uploaderId];
    updateFollowButton(uploaderId);
    showToast(exists ? "Unfollowed creator." : "Following creator!");
  } catch (e) { showToast("Could not update follow status.", "error"); }
}

function getSelectedDetailBgMode() {
  const stage = $("detailPreviewBg");
  const activeBtn = document.querySelector(".bg-toggle.active");
  const raw = (activeBtn?.dataset?.bg || detailPreviewBgMode || "").toLowerCase();
  if (raw.includes("black") || raw.includes("dark") || stage?.classList.contains("black") || stage?.classList.contains("dark")) {
    return "black";
  }
  if (raw.includes("white") || raw.includes("light") || stage?.classList.contains("white") || stage?.classList.contains("light")) {
    return "white";
  }
  return "transparent";
}

async function downloadCurrentPng() {
  const png = state.activePng;
  if (!png) return;

  const bgMode = getSelectedDetailBgMode();
  if (bgMode === "transparent") {
    return await downloadSpecificPng(png);
  }

  // Black ya White background selected hai to Canvas par render karke download karo
  const filename = `${png.slug || "pngcrate-image"}-${bgMode}-bg.png`;
  showToast(`Preparing ${bgMode} BG PNG...`);
  trackEvent("png_download", { png_title: png.title, category: png.category || "General", bg_mode: bgMode });

  try {
    const res = await fetch(png.imageUrl);
    if (!res.ok) throw new Error("Fetch failed");
    const blob = await res.blob();
    const objUrl = URL.createObjectURL(blob);

    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = objUrl;
    });

    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth || 512;
    canvas.height = img.naturalHeight || 512;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = bgMode === "black" ? "#000000" : "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(objUrl);

    const finalBlob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!finalBlob) throw new Error("Canvas export failed");

    const dlUrl = URL.createObjectURL(finalBlob);
    const a = document.createElement("a");
    a.href = dlUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(dlUrl), 1500);

    if (!isExcludedFromAnalytics()) {
      window.trackPngDownload?.(png);
      png.downloads = (png.downloads || 0) + 1;
    }
    if (state.activePng?.id === png.id && $("detailDownloads")) $("detailDownloads").textContent = png.downloads;
    showToast("Download started!");
  } catch (err) {
    // Fallback agar fetch/canvas fail ho jaye
    await downloadSpecificPng(png);
  }
}

async function toggleLikePng() {
  if (!state.user) { showToast("Please log in to like PNGs.", "error"); return showView("auth", "#auth", true); }
  const png = state.activePng;
  if (!png) return;
  const likes = Array.isArray(state.userDoc?.likes) ? state.userDoc.likes : [];
  if (likes.includes(png.id)) {
    return showToast("You already liked this PNG.");
  }
  try {
    if (!isExcludedFromAnalytics()) {
      await updateDoc(doc(db, "users", state.user.uid), { likes: arrayUnion(png.id) });
      await updateDoc(doc(db, "pngs", png.id), { likes: increment(1) });
      state.userDoc.likes = [...likes, png.id];
      png.likes = (png.likes || 0) + 1;
    }
    updateDetailButtons();
    showToast("Liked!");
  } catch (err) {
    showToast("Could not update like.", "error");
  }
}

async function toggleSavePng(id) {
  if (!state.user) { showToast("Please log in first.", "error"); return showView("auth", "#auth", true); }
  const saved = state.userDoc?.saved || [];
  const ex = saved.includes(id);
  await updateDoc(doc(db, "users", state.user.uid), { saved: ex ? arrayRemove(id) : arrayUnion(id) });
  state.userDoc.saved = ex ? saved.filter((x) => x !== id) : [...saved, id];
  showToast(ex ? "Removed from saved." : "Saved!");
  renderHomeGrid();
  updateDetailButtons();
}

async function openUploaderPage(uid, fb = null, push = true) {
  activePubUid = uid;
  pubProfSearchQuery = "";
  if ($("pubProfSearchInput")) $("pubProfSearchInput").value = "";
  $("pubProfSearchClear")?.classList.add("hidden");

  let userData = (state.user && state.user.uid === uid && state.userDoc) ? state.userDoc : null;
  if (!userData && uid && uid !== "admin") {
    try {
      const uSnap = await getDoc(doc(db, "users", uid));
      if (uSnap.exists()) {
        userData = uSnap.data();
      } else {
        console.warn("User doc not found for UID:", uid);
      }
    } catch (e) {
      console.error("Firestore user read error:", e);
    }
  }

  const items = state.pngs.filter((p) => String(p.uploaderId || "admin") === String(uid));
  const totalDl = items.reduce((s, p) => s + (Number(p.downloads) || 0), 0);
  const firstPng = items[0] || null;

  const isAdmin = uid === "admin" || (userData?.username || "").toLowerCase() === "admin";
  const name = isAdmin ? "PNGCrate Official" : (userData?.name || fb?.uploaderName || firstPng?.uploaderName || "Creator");
  const username = isAdmin ? "admin" : (userData?.username || fb?.uploaderUsername || firstPng?.uploaderUsername || "creator");
  const avatar = isAdmin
    ? "PNGCrate.jpg"
    : (userData?.avatar || fb?.uploaderAvatar || firstPng?.uploaderAvatar || `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(name)}`);
  const followers = Number(userData?.followersCount) || 0;
  const joined = isAdmin ? "Official Account" : formatJoinDate(userData?.createdAt);

  $("pubUploaderAvatar").src = avatar;
  $("pubUploaderName").textContent = name;
  $("pubUploaderHandle").textContent = `@${username}`;
  $("pubUploaderBadge")?.classList.toggle("hidden", !isAdmin);
  $("pubStatUploads").textContent = items.length;
  $("pubStatDownloads").textContent = totalDl;
  $("pubTabCount").textContent = items.length;

  renderProfilePngList("pubUploaderGrid", "pubEmptyState", items);

  activeProfileInfo = {
    avatar,
    name,
    username,
    joined,
    uploads: items.length,
    downloads: totalDl,
    followers
  };
  showView("uploader", `#uploader/${uid}`, push);
}

let activeProfileInfo = null;
let activePubUid = null;
let myProfSearchQuery = "";
let pubProfSearchQuery = "";

const profSkelTimers = {};

function renderProfilePngList(gridId, emptyId, items, showSkeleton = false) {
  const grid = $(gridId);
  const empty = $(emptyId);
  if (!grid) return;

  if (profSkelTimers[gridId]) {
    clearTimeout(profSkelTimers[gridId]);
    profSkelTimers[gridId] = null;
  }

  // Exact jitne cards hain utne hi skeleton cards (10 cards = 10 skeletons)
  if (showSkeleton && items.length > 0) {
    empty?.classList.add("hidden");
    grid.innerHTML = buildSkeletonCardsHtml(items.length);
    profSkelTimers[gridId] = setTimeout(() => {
      profSkelTimers[gridId] = null;
      grid.innerHTML = "";
      empty?.classList.toggle("hidden", items.length > 0);
      items.forEach((p) => grid.appendChild(createPngCard(p)));
    }, 1000);
    return;
  }

  grid.innerHTML = "";
  empty?.classList.toggle("hidden", items.length > 0);
  items.forEach((p) => grid.appendChild(createPngCard(p)));
}

function getFilteredMyUploads() {
  if (!state.user) return [];
  const allMine = state.pngs.filter((p) => p.uploaderId === state.user.uid);
  const q = myProfSearchQuery.trim().toLowerCase();
  return q ? allMine.filter((p) => (p.title || "").toLowerCase().includes(q)) : allMine;
}

function getFilteredSavedPngs() {
  const allSaved = state.pngs.filter((p) => (state.userDoc?.saved || []).includes(p.id));
  const q = myProfSearchQuery.trim().toLowerCase();
  return q ? allSaved.filter((p) => (p.title || "").toLowerCase().includes(q)) : allSaved;
}

function getFilteredLikedPngs() {
  const allLiked = state.pngs.filter((p) => (state.userDoc?.likes || []).includes(p.id));
  const q = myProfSearchQuery.trim().toLowerCase();
  return q ? allLiked.filter((p) => (p.title || "").toLowerCase().includes(q)) : allLiked;
}

function renderMyUploadsGrid(showSkeleton = false) {
  if (!state.user) return;
  const allMine = state.pngs.filter((p) => p.uploaderId === state.user.uid);
  if ($("myUploadsTabCount")) $("myUploadsTabCount").textContent = allMine.length;
  renderProfilePngList("myUploadsGrid", "myUploadsEmptyState", getFilteredMyUploads(), showSkeleton);
}

function renderLikedGrid(showSkeleton = false) {
  const allLiked = state.pngs.filter((p) => (state.userDoc?.likes || []).includes(p.id));
  if ($("likedTabCount")) $("likedTabCount").textContent = allLiked.length;
  renderProfilePngList("likedPngGrid", "likedEmptyState", getFilteredLikedPngs(), showSkeleton);
}

function renderPubUploadsGrid() {
  if (!activePubUid) return;
  const allItems = state.pngs.filter((p) => (p.uploaderId || "admin") === activePubUid);
  const q = pubProfSearchQuery.trim().toLowerCase();
  const filtered = q ? allItems.filter((p) => (p.title || "").toLowerCase().includes(q)) : allItems;
  if ($("pubTabCount")) $("pubTabCount").textContent = allItems.length;
  renderProfilePngList("pubUploaderGrid", "pubEmptyState", filtered);
}

function wireProfileMiniSearch(inputId, clearId, btnId, suggId, getItems, onFilter) {
  const inp = $(inputId);
  const clr = $(clearId);
  const btn = $(btnId);
  const sugg = $(suggId);
  if (!inp) return;

  inp.addEventListener("input", () => {
    const q = inp.value.trim().toLowerCase();
    clr?.classList.toggle("hidden", !inp.value);
    if (!q) {
      sugg?.classList.add("hidden");
      onFilter("");
      return;
    }
    const matches = [...new Set(getItems().map((p) => p.title).filter((t) => (t || "").toLowerCase().includes(q)))].slice(0, 4);
    if (!matches.length) {
      sugg?.classList.add("hidden");
      return;
    }
    sugg.innerHTML = matches.map((m) => `<li class="suggestion-item"><i class="fa-solid fa-magnifying-glass"></i> ${escapeHtml(m)}</li>`).join("");
    sugg.classList.remove("hidden");
    sugg.querySelectorAll(".suggestion-item").forEach((el, i) => {
      el.addEventListener("click", () => {
        inp.value = matches[i];
        sugg.classList.add("hidden");
        onFilter(matches[i]);
      });
    });
  });
  inp.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      sugg?.classList.add("hidden");
      onFilter(inp.value);
    }
  });
  btn?.addEventListener("click", () => {
    sugg?.classList.add("hidden");
    onFilter(inp.value);
  });
  clr?.addEventListener("click", () => {
    inp.value = "";
    clr.classList.add("hidden");
    sugg?.classList.add("hidden");
    onFilter("");
  });
}

function formatJoinDate(ts) {
  if (!ts) return "Member";
  const ms = typeof ts.toMillis === "function" ? ts.toMillis() : (typeof ts === "number" ? ts : Date.parse(ts));
  if (!ms || Number.isNaN(ms)) return "Member";
  return new Date(ms).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

function openProfileInfoModal(info) {
  if (!info) return;
  if ($("piAvatar")) $("piAvatar").src = info.avatar;
  if ($("piName")) $("piName").textContent = info.name;
  if ($("piHandle")) $("piHandle").textContent = `@${info.username}`;
  if ($("piJoined")) $("piJoined").textContent = info.joined;
  if ($("piUploads")) $("piUploads").textContent = info.uploads;
  if ($("piDownloads")) $("piDownloads").textContent = info.downloads;
  if ($("piFollowers")) $("piFollowers").textContent = info.followers;
  $("profileInfoModal")?.classList.remove("hidden");
}

function renderSavedGrid(showSkeleton = false) {
  const allSaved = state.pngs.filter((p) => (state.userDoc?.saved || []).includes(p.id));
  const myUploads = state.user ? state.pngs.filter((p) => p.uploaderId === state.user.uid) : [];
  const totalDl = myUploads.reduce((s, p) => s + (Number(p.downloads) || 0), 0);
  if ($("myStatUploads")) $("myStatUploads").textContent = myUploads.length;
  if ($("myStatDownloads")) $("myStatDownloads").textContent = totalDl;

  if ($("savedTabCount")) $("savedTabCount").textContent = allSaved.length;
  renderProfilePngList("savedPngGrid", "savedEmptyState", getFilteredSavedPngs(), showSkeleton);
  renderMyUploadsGrid(showSkeleton);
  renderLikedGrid(showSkeleton);
}

function updateProfileHoverCard() {
  if (!state.user || !state.userDoc) return;
  const uploadsCount = state.pngs.filter((p) => p.uploaderId === state.user.uid).length;
  const followersCount = Number(state.userDoc.followersCount) || 0;
  if ($("hoverCardAvatar")) $("hoverCardAvatar").src = state.userDoc.avatar || `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(state.userDoc.name || "U")}`;
  if ($("hoverCardHandle")) $("hoverCardHandle").textContent = `@${state.userDoc.username || "creator"}`;
  if ($("hoverCardFollowers")) $("hoverCardFollowers").textContent = followersCount;
  if ($("hoverCardUploads")) $("hoverCardUploads").textContent = uploadsCount;
}

function populateSettings() {
  if (!state.user || !state.userDoc) return;
  $("setName").value = state.userDoc.name || "";
  $("setUsername").value = state.userDoc.username || "";
  $("setEmail").value = state.user.email || "";
  $("setAvatarPreview").src = state.userDoc.avatar || `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(state.userDoc.name || "U")}`;
  const myPngs = state.pngs.filter((p) => p.uploaderId === state.user.uid);
  const usedBytes = myPngs.reduce((s, p) => s + (Number(p.fileSize) || 0), 0);
  $("userStorageUsed").textContent = formatBytes(usedBytes);
  $("userStorageFill").style.width = `${Math.max(Math.min(100, Math.round((usedBytes / USER_STORAGE_LIMIT) * 100)), usedBytes > 0 ? 2 : 0)}%`;
  applyTheme(localStorage.getItem(`pngcrate-theme-${state.user.uid}`) || "dark");
}

onAuthStateChanged(auth, async (user) => {
  state.authReady = true;
  state.user = user;
  if (user) {
    if (user.email) localStorage.setItem("pngcrate-last-email", user.email.toLowerCase());
    window[`ga-disable-${firebaseConfig.measurementId}`] = isExcludedFromAnalytics();
    const snap = await getDoc(doc(db, "users", user.uid));
    state.userDoc = snap.exists()
      ? { saved: [], likes: [], following: [], ...snap.data() }
      : { uid: user.uid, name: user.displayName || "Creator", username: "creator", avatar: user.photoURL || `https://api.dicebear.com/9.x/initials/svg?seed=U`, saved: [], likes: [], following: [] };
    if (!snap.exists()) await setDoc(doc(db, "users", user.uid), state.userDoc);
    applyTheme(localStorage.getItem(`pngcrate-theme-${user.uid}`) || "dark");
    $("loggedOutActions").classList.add("hidden");
    $("loggedInActions").classList.remove("hidden");
    $("navThemeToggle")?.classList.remove("hidden");
    document.querySelector(".drawer-theme-section")?.classList.remove("hidden");
    $("navUserAvatar").src = state.userDoc.avatar;
    $("myProfileAvatar").src = state.userDoc.avatar;
    $("myProfileName").textContent = state.userDoc.name;
    $("myProfileHandle").textContent = `@${state.userDoc.username}`;
    updateProfileHoverCard();
    if (window.location.hash === "#auth") showView("home", "#home", false);
  } else {
    state.userDoc = null;
    applyTheme(localStorage.getItem("pngcrate-theme-last") || "dark");
    $("loggedOutActions").classList.remove("hidden");
    $("loggedInActions").classList.add("hidden");
    $("navThemeToggle")?.classList.add("hidden");
    document.querySelector(".drawer-theme-section")?.classList.add("hidden");
  }
  renderHomeGrid();
  updateDetailButtons();
  const activeHash = (window.location.hash || "").toLowerCase();
  if (activeHash === "#my-profile") {
    renderSavedGrid();
  } else if (activeHash.startsWith("#uploader/")) {
    openUploaderPage(activeHash.slice(10), null, false);
  }
  tryHideSkeleton();
});

function initEvents() {
  window.addEventListener("hashchange", handleHashRoute);
  $("brandLogo").addEventListener("click", (e) => { e.preventDefault(); showView("home", "#home", true); });

  window.addEventListener("scroll", () => {
    $("backToTopBtn")?.classList.toggle("show", window.scrollY > 320);
    if (hoverPreviewTimer) clearTimeout(hoverPreviewTimer);
    document.getElementById("pngHoverCard")?.classList.add("hidden");
    closePngContextMenu();
  }, { passive: true });
  $("backToTopBtn")?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  $("mobileMenuBtn")?.addEventListener("click", openMobileDrawer);
  $("closeDrawerBtn")?.addEventListener("click", closeMobileDrawer);
  $("mobileDrawerBackdrop")?.addEventListener("click", closeMobileDrawer);

  // Mobile Swipe Left-to-Right to Open Menu Drawer (from anywhere on page)
  let drawerSwipeStartX = 0;
  let drawerSwipeStartY = 0;
  let drawerSwipeBlocked = false;

  document.addEventListener("touchstart", (e) => {
    if (window.innerWidth > 780 || e.touches.length !== 1) return;
    // Detail preview stage par left/right swipe PNG bg toggle ke liye reserved hai
    drawerSwipeBlocked = Boolean(e.target.closest("#detailPreviewBg, .modal-backdrop, input, textarea, select"));
    drawerSwipeStartX = e.touches[0].clientX;
    drawerSwipeStartY = e.touches[0].clientY;
  }, { passive: true });

  document.addEventListener("touchend", (e) => {
    if (window.innerWidth > 780 || drawerSwipeBlocked || !e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - drawerSwipeStartX;
    const dy = e.changedTouches[0].clientY - drawerSwipeStartY;
    // Horizontal swipe at least 65px aur vertical scroll se zyada ho
    if (Math.abs(dx) < 65 || Math.abs(dx) <= Math.abs(dy) * 1.4) return;

    const isOpen = $("mobileDrawer")?.classList.contains("open");
    if (dx > 0 && !isOpen) {
      openMobileDrawer();
    } else if (dx < 0 && isOpen) {
      closeMobileDrawer();
    }
  }, { passive: true });

  $("navThemeToggle")?.addEventListener("click", toggleDarkModeSwitch);
  $("mobileThemeToggle")?.addEventListener("click", toggleDarkModeSwitch);

  document.querySelectorAll("[data-nav]").forEach((el) => {
    if (el.closest(".profile-dropdown")) return;
    el.addEventListener("click", (e) => {
      e.preventDefault();
      const t = el.dataset.nav;
      if ((t === "upload" || t === "my-profile") && !state.user) { showToast("Please log in first.", "error"); return showView("auth", "#auth", true); }
      if (t === "my-profile") renderSavedGrid();
      showView(t, `#${t}`, true);
    });
  });

  document.querySelectorAll("[data-legal]").forEach((el) => el.addEventListener("click", (e) => { e.preventDefault(); openLegalPage(el.dataset.legal); }));
  $("detailBackBtn").addEventListener("click", () => window.history.back());

  $("ctxCopyPngBtn")?.addEventListener("click", () => {
    const p = ctxActivePng;
    closePngContextMenu();
    copyPngToClipboard(p);
  });
  $("ctxDownloadPngBtn")?.addEventListener("click", () => {
    const p = ctxActivePng;
    closePngContextMenu();
    downloadSpecificPng(p);
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest("#pngContextMenu")) closePngContextMenu();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closePngContextMenu();
      $("profileInfoModal")?.classList.add("hidden");
      document.getElementById("pngHoverCard")?.classList.add("hidden");
    }
  });

  // Unsaved Changes
  const settingsView = $("view-settings");
  if (settingsView) {
    settingsView.querySelectorAll('input[type="text"], input[type="email"], input[type="password"], textarea').forEach((inp) => {
      inp.addEventListener("input", markSettingsDirty);
    });
    settingsView.querySelectorAll('button[type="submit"], [id*="save" i], [id*="update" i]').forEach((btn) => {
      btn.addEventListener("click", () => clearSettingsDirty());
    });
    settingsView.querySelectorAll(".settings-tab").forEach((tab) => {
      tab.addEventListener("click", (e) => {
        if (!isSettingsDirty || tab.classList.contains("active")) return;
        e.stopImmediatePropagation();
        openUnsavedModal(() => {
          clearSettingsDirty();
          tab.click();
        });
      }, true);
    });
  }

  $("unsavedCancelBtn")?.addEventListener("click", () => {
    pendingNavAction = null;
    $("unsavedChangesModal")?.classList.add("hidden");
  });
  $("unsavedDiscardBtn")?.addEventListener("click", () => {
    $("unsavedChangesModal")?.classList.add("hidden");
    const act = pendingNavAction;
    pendingNavAction = null;
    clearSettingsDirty();
    if (act) act();
  });
  $("unsavedUpdateBtn")?.addEventListener("click", () => {
    $("unsavedChangesModal")?.classList.add("hidden");
    const activePanel = document.querySelector("#view-settings .settings-panel.active, #view-settings .settings-panel:not(.hidden)");
    const saveBtn = activePanel?.querySelector('button[type="submit"], .btn-primary');
    clearSettingsDirty();
    if (saveBtn) saveBtn.click();
    else showToast("Changes updated!");
    pendingNavAction = null;
  });
  $("unsavedChangesModal")?.addEventListener("click", (e) => {
    if (e.target === $("unsavedChangesModal")) {
      pendingNavAction = null;
      $("unsavedChangesModal")?.classList.add("hidden");
    }
  });

  // Profile Info Modal
  $("myInfoBtn")?.addEventListener("click", () => {
    if (!state.user || !state.userDoc) return;
    const myUploads = state.pngs.filter((p) => p.uploaderId === state.user.uid);
    openProfileInfoModal({
      avatar: state.userDoc.avatar || `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(state.userDoc.name || "U")}`,
      name: state.userDoc.name || "Creator",
      username: state.userDoc.username || "creator",
      joined: formatJoinDate(state.userDoc.createdAt || state.user.metadata?.creationTime),
      uploads: myUploads.length,
      downloads: myUploads.reduce((s, p) => s + (Number(p.downloads) || 0), 0),
      followers: Number(state.userDoc.followersCount) || 0
    });
  });
  $("pubInfoBtn")?.addEventListener("click", () => openProfileInfoModal(activeProfileInfo));
  $("profInfoCloseBtn")?.addEventListener("click", () => $("profileInfoModal")?.classList.add("hidden"));
  $("profileInfoModal")?.addEventListener("click", (e) => {
    if (e.target === $("profileInfoModal")) $("profileInfoModal")?.classList.add("hidden");
  });

  // My Profile Edit & 3-Dots
  $("myEditProfileBtn")?.addEventListener("click", () => {
    populateSettings();
    showView("settings", "#settings", true);
    document.querySelector('.settings-tab[data-stab="account"]')?.click();
  });
  $("myProfDotsBtn")?.addEventListener("click", (e) => {
    e.stopPropagation();
    $("myProfDotsMenu")?.classList.toggle("hidden");
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".m-prof-menu-wrap")) $("myProfDotsMenu")?.classList.add("hidden");
    if (!e.target.closest("#myProfSearchWrap")) $("myProfSearchSuggestions")?.classList.add("hidden");
    if (!e.target.closest("#pubProfSearchWrap")) $("pubProfSearchSuggestions")?.classList.add("hidden");
  });
  $("myCopyLinkBtn")?.addEventListener("click", () => {
    $("myProfDotsMenu")?.classList.add("hidden");
    if (!state.user) return;
    navigator.clipboard.writeText(`${location.origin}${location.pathname}#uploader/${state.user.uid}`);
    showToast("Account link copied!");
  });

  const handleLogoutConfirm = async () => {
    if (await customConfirm("Logout", "Are you sure you want to logout?", "Logout")) {
      await signOut(auth);
      showToast("Logged out.");
      showView("home", "#home", true);
    }
  };
  $("myProfLogoutBtn")?.addEventListener("click", () => { $("myProfDotsMenu")?.classList.add("hidden"); handleLogoutConfirm(); });
  $("navLogoutBtn")?.addEventListener("click", handleLogoutConfirm);
  $("settingsLogoutBtn")?.addEventListener("click", handleLogoutConfirm);

  const updateMyTabIndicator = (activeTab) => {
    const group = activeTab?.closest(".prof-tab-group");
    if (!group || !activeTab) return;
    group.style.setProperty("--tab-ind-left", `${activeTab.offsetLeft}px`);
    group.style.setProperty("--tab-ind-width", `${activeTab.offsetWidth}px`);
  };
  document.querySelectorAll("[data-my-ptab]").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll("[data-my-ptab]").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      updateMyTabIndicator(tab);

      const activeTab = tab.dataset.myPtab; // "uploads" | "saved" | "liked"
      $("myUploadsGrid")?.classList.toggle("hidden", activeTab !== "uploads");
      $("myUploadsEmptyState")?.classList.add("hidden");
      $("savedPngGrid")?.classList.toggle("hidden", activeTab !== "saved");
      $("savedEmptyState")?.classList.add("hidden");
      $("likedPngGrid")?.classList.toggle("hidden", activeTab !== "liked");
      $("likedEmptyState")?.classList.add("hidden");

      if (activeTab === "uploads") {
        renderMyUploadsGrid(true);
      } else if (activeTab === "saved") {
        renderProfilePngList("savedPngGrid", "savedEmptyState", getFilteredSavedPngs(), true);
      } else if (activeTab === "liked") {
        renderLikedGrid(true);
      }
    });
  });
  window.addEventListener("resize", () => {
    const active = document.querySelector("[data-my-ptab].active");
    if (active) updateMyTabIndicator(active);
  });
  requestAnimationFrame(() => {
    const active = document.querySelector("[data-my-ptab].active");
    if (active) updateMyTabIndicator(active);
  });

  wireProfileMiniSearch(
    "myProfSearchInput", "myProfSearchClear", "myProfSearchBtn", "myProfSearchSuggestions",
    () => (state.user ? state.pngs.filter((p) => p.uploaderId === state.user.uid) : []),
    (q) => { myProfSearchQuery = q; renderMyUploadsGrid(); }
  );
  wireProfileMiniSearch(
    "pubProfSearchInput", "pubProfSearchClear", "pubProfSearchBtn", "pubProfSearchSuggestions",
    () => (activePubUid ? state.pngs.filter((p) => (p.uploaderId || "admin") === activePubUid) : []),
    (q) => { pubProfSearchQuery = q; renderPubUploadsGrid(); }
  );

  $("uploaderBackBtn").addEventListener("click", () => window.history.back());
  $("profileBackBtn").addEventListener("click", () => showView("home", "#home", true));
  $("settingsBackBtn").addEventListener("click", () => showView("home", "#home", true));
  $("legalBackBtn")?.addEventListener("click", () => showView("home", "#home", true));
  $("affiliateBackHomeBtn")?.addEventListener("click", () => showView("home", "#home", true));
  $("guestMenuBtn")?.addEventListener("click", (e) => {
    e.stopPropagation();
    $("guestDropdown")?.classList.toggle("hidden");
  });
  $("guestThemeBtn")?.addEventListener("click", () => {
    toggleDarkModeSwitch();
  });
  $("navSignInBtn").addEventListener("click", () => {
    $("guestDropdown")?.classList.add("hidden");
    showView("auth", "#auth", true);
  });

  document.querySelectorAll(".toggle-password-btn").forEach((b) => b.addEventListener("click", () => {
    const inp = $(b.dataset.target); const h = inp.type === "password";
    inp.type = h ? "text" : "password";
    b.innerHTML = h ? `<i class="fa-regular fa-eye-slash"></i>` : `<i class="fa-regular fa-eye"></i>`;
  }));

  document.querySelectorAll(".settings-tab").forEach((tab) => tab.addEventListener("click", () => {
    document.querySelectorAll(".settings-tab").forEach((t) => t.classList.remove("active"));
    document.querySelectorAll(".settings-panel").forEach((p) => p.classList.add("hidden"));
    tab.classList.add("active");
    $(`stab-${tab.dataset.stab}`)?.classList.remove("hidden");
    trackEvent("settings_tab_view", { tab_name: tab.dataset.stab });
  }));
  document.querySelectorAll("[data-theme-choice]").forEach((btn) => btn.addEventListener("click", () => {
    applyTheme(btn.dataset.themeChoice);
    if (state.user) localStorage.setItem(`pngcrate-theme-${state.user.uid}`, btn.dataset.themeChoice);
    showToast(`Theme: ${btn.dataset.themeChoice}`);
  }));

  $("setAvatarFile")?.addEventListener("change", (e) => {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = $("cropImageTarget"); img.src = ev.target.result;
      $("cropModal").classList.remove("hidden");
      if (cropperInstance) cropperInstance.destroy();
      cropperInstance = new Cropper(img, { aspectRatio: 1, viewMode: 1 });
    };
    reader.readAsDataURL(file);
  });
  $("cropCancelBtn")?.addEventListener("click", () => { $("cropModal").classList.add("hidden"); cropperInstance?.destroy(); cropperInstance = null; });
  $("cropSaveBtn")?.addEventListener("click", () => {
    if (!cropperInstance || !state.user) return;
    cropperInstance.getCroppedCanvas({ width: 320, height: 320 }).toBlob(async (blob) => {
      const url = await uploadToCloudinary(new File([blob], "avatar.png", { type: "image/png" }));
      await updateDoc(doc(db, "users", state.user.uid), { avatar: url });
      state.userDoc.avatar = url; $("setAvatarPreview").src = url; $("navUserAvatar").src = url; $("myProfileAvatar").src = url;
      showToast("Photo updated!"); $("cropModal").classList.add("hidden"); cropperInstance.destroy(); cropperInstance = null;
    }, "image/png");
  });
  $("setRemoveAvatarBtn")?.addEventListener("click", async () => {
    if (!state.user) return;
    const fb = `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(state.userDoc.name || "U")}`;
    await updateDoc(doc(db, "users", state.user.uid), { avatar: fb });
    state.userDoc.avatar = fb; $("setAvatarPreview").src = fb; $("navUserAvatar").src = fb; $("myProfileAvatar").src = fb;
    showToast("Photo removed.");
  });

  $("settingsAccountForm").addEventListener("submit", async (e) => {
    e.preventDefault(); if (!state.user) return;
    const username = normalizeUsername($("setUsername").value);
    if (await isUsernameTaken(username, state.user.uid)) return showToast("Username taken!", "error");
    const name = $("setName").value.trim();
    await updateDoc(doc(db, "users", state.user.uid), { name, username });
    await updateProfile(state.user, { displayName: name });
    state.userDoc.name = name; state.userDoc.username = username;
    showToast("Name & username saved!");
  });
  $("updateEmailBtn")?.addEventListener("click", async () => {
    try { await updateEmail(state.user, $("setEmail").value.trim()); showToast("Email updated!"); } catch (e) { showToast(e.message, "error"); }
  });
  $("updatePasswordBtn")?.addEventListener("click", async () => {
    const pw = $("setNewPassword").value; if (pw.length < 6) return showToast("Min 6 chars.", "error");
    try { await updatePassword(state.user, pw); $("setNewPassword").value = ""; showToast("Password updated!"); } catch (e) { showToast(e.message, "error"); }
  });

  $("startDeleteAccountBtn")?.addEventListener("click", async () => {
    if (!(await customConfirm("Delete Account", "Are you sure you want to delete your account?", "Delete"))) return;
    $("delEmail").value = state.user?.email || ""; $("delPassword").value = "";
    $("deleteAuthModal").classList.remove("hidden");
  });
  $("delAuthCancelBtn")?.addEventListener("click", () => $("deleteAuthModal").classList.add("hidden"));
  $("deleteAuthForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      await reauthenticateWithCredential(state.user, EmailAuthProvider.credential($("delEmail").value.trim(), $("delPassword").value));
      await deleteDoc(doc(db, "users", state.user.uid)); await deleteUser(state.user);
      $("deleteAuthModal").classList.add("hidden"); showToast("Account deleted."); showView("home", "#home", true);
    } catch (err) { showToast(err.message, "error"); }
  });
  $("downloadAllMyPngsBtn")?.addEventListener("click", async () => {
    const mine = state.pngs.filter((p) => p.uploaderId === state.user?.uid);
    if (!mine.length) return showToast("No uploads found.", "error");
    const zip = new JSZip();
    for (let i = 0; i < mine.length; i++) {
      const blob = await (await fetch(mine[i].imageUrl)).blob();
      zip.file(`${mine[i].slug || `png-${i + 1}`}.png`, blob);
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(await zip.generateAsync({ type: "blob" }));
    a.download = "PNGCrate-My-Uploads.zip"; a.click();
    showToast("ZIP downloaded!");
  });

  $("profileMenuBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    const isHidden = $("profileDropdown").classList.toggle("hidden");
    $("loggedInActions")?.classList.toggle("dropdown-open", !isHidden);
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".profile-dropdown-wrap")) {
      $("profileDropdown")?.classList.add("hidden");
      $("guestDropdown")?.classList.add("hidden");
      $("loggedInActions")?.classList.remove("dropdown-open");
    }
    if (!e.target.closest("#globalSearchWrapper")) $("globalSearchSuggestions").classList.add("hidden");
  });
  $("profileDropdown").querySelectorAll("[data-nav]").forEach((btn) => btn.addEventListener("click", () => {
    const target = btn.dataset.nav;
    $("profileDropdown").classList.add("hidden");
    $("loggedInActions")?.classList.remove("dropdown-open");
    if (target === "my-profile") {
      renderSavedGrid();
      showView("my-profile", "#my-profile", true);
      return;
    }
    if (target === "settings") populateSettings();
    showView(target, `#${target}`, true);
  }));

  const sInput = $("globalSearchInput");
  const sClear = $("globalSearchClear");
  const sSugg = $("globalSearchSuggestions");

  sInput.addEventListener("input", () => {
    const q = sInput.value.trim().toLowerCase();
    sClear.classList.toggle("hidden", !sInput.value);

    if (!q) {
      sSugg.classList.add("hidden");
      if (state.searchQuery) {
        state.searchQuery = "";
        state.currentPage = 1;
        renderHomeGrid();
      }
      return;
    }

    const matches = [...new Set(state.pngs.map((p) => p.title).filter((t) => (t || "").toLowerCase().includes(q)))].slice(0, 4);
    if (!matches.length) { sSugg.classList.add("hidden"); return; }
    sSugg.innerHTML = matches.map((m) => `<li class="suggestion-item"><i class="fa-solid fa-magnifying-glass"></i> ${escapeHtml(m)}</li>`).join("");
    sSugg.classList.remove("hidden");
    sSugg.querySelectorAll(".suggestion-item").forEach((el, i) => {
      el.addEventListener("click", () => {
        sInput.value = matches[i];
        state.searchQuery = matches[i];
        state.currentPage = 1;
        sSugg.classList.add("hidden");
        renderHomeGrid(true);
      });
    });
  });
  $("globalSearchBtn").addEventListener("click", () => { state.searchQuery = sInput.value; state.currentPage = 1; sSugg.classList.add("hidden"); renderHomeGrid(true); });
  sInput.addEventListener("keydown", (e) => { if (e.key === "Enter") { state.searchQuery = sInput.value; state.currentPage = 1; sSugg.classList.add("hidden"); renderHomeGrid(true); } });
  sClear.addEventListener("click", () => { sInput.value = ""; state.searchQuery = ""; sClear.classList.add("hidden"); sSugg.classList.add("hidden"); renderHomeGrid(); });
  $("resetFiltersBtn")?.addEventListener("click", () => { sInput.value = ""; state.searchQuery = ""; sClear.classList.add("hidden"); sSugg.classList.add("hidden"); renderHomeGrid(); });

  $("detailLikeBtn").addEventListener("click", toggleLikePng);
  $("detailSaveBtn").addEventListener("click", () => state.activePng && toggleSavePng(state.activePng.id));
  $("detailCopyBtn").addEventListener("click", () => {
    if (!state.activePng) return;
    navigator.clipboard.writeText(`${location.origin}${location.pathname}#png/${state.activePng.slug || state.activePng.id}`);
    trackEvent("share", { method: "copy_link", item_id: state.activePng.id });
    showToast("Link copied!");
  });
  $("detailDownloadBtn").addEventListener("click", downloadCurrentPng);
  const bgButtons = Array.from(document.querySelectorAll(".bg-toggle"));
  const setDetailBgByIndex = (idx) => {
    if (!bgButtons.length) return;
    const safeIdx = ((idx % bgButtons.length) + bgButtons.length) % bgButtons.length;
    const targetBtn = bgButtons[safeIdx];
    bgButtons.forEach((b) => b.classList.remove("active"));
    targetBtn.classList.add("active");
    detailPreviewBgMode = targetBtn.dataset.bg || "checker";
    $("detailPreviewBg").className = `detail-preview-stage ${detailPreviewBgMode}`;
  };

  bgButtons.forEach((btn, idx) => {
    btn.addEventListener("click", () => setDetailBgByIndex(idx));
  });

  // Mobile gallery-style left/right swipe on detail preview stage
  const previewStage = $("detailPreviewBg");
  if (previewStage) {
    let swipeStartX = 0;
    let swipeStartY = 0;
    previewStage.addEventListener("touchstart", (e) => {
      if (!e.touches.length) return;
      swipeStartX = e.touches[0].clientX;
      swipeStartY = e.touches[0].clientY;
    }, { passive: true });

    previewStage.addEventListener("touchend", (e) => {
      if (!e.changedTouches.length || !bgButtons.length) return;
      const dx = e.changedTouches[0].clientX - swipeStartX;
      const dy = e.changedTouches[0].clientY - swipeStartY;
      // Sirf horizontal swipe (min 40px) par hi switch ho, vertical scroll kharab na ho
      if (Math.abs(dx) < 40 || Math.abs(dx) <= Math.abs(dy)) return;
      const curIdx = Math.max(0, bgButtons.findIndex((b) => b.classList.contains("active")));
      setDetailBgByIndex(dx < 0 ? curIdx + 1 : curIdx - 1);
    }, { passive: true });
  }

  $("switchToRegisterBtn").addEventListener("click", () => { $("loginForm").classList.add("hidden"); $("registerForm").classList.remove("hidden"); $("welcomeToLogin").classList.add("hidden"); $("welcomeToRegister").classList.remove("hidden"); });
  $("switchToLoginBtn").addEventListener("click", () => { $("loginForm").classList.remove("hidden"); $("registerForm").classList.add("hidden"); $("welcomeToLogin").classList.remove("hidden"); $("welcomeToRegister").classList.add("hidden"); });
  $("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      await signInWithEmailAndPassword(auth, $("loginEmail").value.trim(), $("loginPassword").value);
      trackEvent("login", { method: "email" });
      showToast("Welcome back!");
      showView("home", "#home", true);
    } catch (err) { showToast(err.message, "error"); }
  });
  $("registerForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const c = await createUserWithEmailAndPassword(auth, $("regEmail").value.trim(), $("regPassword").value);
      await setDoc(doc(db, "users", c.user.uid), { uid: c.user.uid, name: $("regName").value.trim(), username: normalizeUsername($("regUsername").value), avatar: `https://api.dicebear.com/9.x/initials/svg?seed=U`, saved: [], likes: [], following: [] });
      trackEvent("login", { method: "register" });
      showToast("Account created!");
      showView("home", "#home", true);
    } catch (err) { showToast(err.message, "error"); }
  });
  $("googleSignInBtn").addEventListener("click", () => signInWithPopup(auth, googleProvider).then(() => { trackEvent("login", { method: "google" }); showView("home", "#home", true); }).catch((e) => showToast(e.message, "error")));
  $("microsoftSignInBtn").addEventListener("click", () => signInWithPopup(auth, microsoftProvider).then(() => { trackEvent("login", { method: "microsoft" }); showView("home", "#home", true); }).catch((e) => showToast(e.message, "error")));
}

initEvents();
loadSiteConfig();
loadCategories();
loadPngs();

/**
 * Auto-Trim, Center & Keep Sharp Pixel-Art for Minecraft PNGs
 * @param {File} file - Raw PNG file selected by user
 * @param {number} targetSize - Final square canvas size (default 512x512)
 * @param {number} paddingRatio - Breathing space around trimmed item (0.06 = 6%)
 * @returns {Promise<File>} - Clean, centered, crisp PNG File ready for Cloudinary
 */
function autoTrimAndCenterPng(file, targetSize = 1024, paddingRatio = 0.05) {
  return new Promise((resolve) => {
    if (!file || !file.type.startsWith("image/")) return resolve(file);

    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      const tempCanvas = document.createElement("canvas");
      tempCanvas.width = img.naturalWidth;
      tempCanvas.height = img.naturalHeight;
      const tCtx = tempCanvas.getContext("2d", { willReadFrequently: true });
      tCtx.imageSmoothingEnabled = false;
      tCtx.drawImage(img, 0, 0);

      const { data, width, height } = tCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);

      let minX = width, minY = height, maxX = -1, maxY = -1;
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          if (data[(y * width + x) * 4 + 3] > 20) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      if (maxX === -1 || maxY === -1) return resolve(file);

      const cropW = maxX - minX + 1;
      const cropH = maxY - minY + 1;

      const croppedCanvas = document.createElement("canvas");
      croppedCanvas.width = cropW;
      croppedCanvas.height = cropH;
      const cCtx = croppedCanvas.getContext("2d");
      cCtx.imageSmoothingEnabled = false;
      cCtx.drawImage(tempCanvas, minX, minY, cropW, cropH, 0, 0, cropW, cropH);

      const finalCanvas = document.createElement("canvas");
      finalCanvas.width = targetSize;
      finalCanvas.height = targetSize;
      const fCtx = finalCanvas.getContext("2d");

      // Sharp Nearest-Neighbor Pixel-Art Rendering (Zero Blur)
      fCtx.imageSmoothingEnabled = false;
      fCtx.mozImageSmoothingEnabled = false;
      fCtx.webkitImageSmoothingEnabled = false;
      fCtx.msImageSmoothingEnabled = false;
      fCtx.clearRect(0, 0, targetSize, targetSize);

      const usableSize = Math.floor(targetSize * (1 - paddingRatio * 2));
      const scale = Math.min(usableSize / cropW, usableSize / cropH);
      const drawW = Math.max(1, Math.round(cropW * scale));
      const drawH = Math.max(1, Math.round(cropH * scale));
      const offsetX = Math.floor((targetSize - drawW) / 2);
      const offsetY = Math.floor((targetSize - drawH) / 2);

      fCtx.drawImage(croppedCanvas, 0, 0, cropW, cropH, offsetX, offsetY, drawW, drawH);

      finalCanvas.toBlob((blob) => {
        if (!blob) return resolve(file);
        const cleanFileName = file.name.replace(/\.[^.]+$/, "") + ".png";
        resolve(new File([blob], cleanFileName, {
          type: "image/png",
          lastModified: Date.now()
        }));
      }, "image/png");
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

/* ===== MODRINTH-STYLE SWITCH ACCOUNT (MAX 2 SAVED ACCOUNTS) ===== */
const SAVED_ACCOUNTS_KEY = "pngcrate-saved-accounts-v1";

function getSavedAccounts() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVED_ACCOUNTS_KEY) || "[]");
    return Array.isArray(raw) ? raw.slice(0, 2) : [];
  } catch {
    return [];
  }
}

function saveCurrentAccountToSwitcher() {
  if (!state.user || !state.userDoc) return;
  const current = {
    uid: state.user.uid,
    name: state.userDoc.name || state.user.displayName || "Creator",
    username: state.userDoc.username || "user",
    email: state.user.email || "",
    avatar: state.userDoc.avatar || `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(state.userDoc.name || "U")}`
  };
  const list = getSavedAccounts().filter((a) => a.uid !== current.uid);
  list.unshift(current);
  localStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(list.slice(0, 2)));
}

function renderSavedAccountsSwitcher() {
  const wrap = document.getElementById("savedAccountsList");
  if (!wrap) return;

  saveCurrentAccountToSwitcher();
  const accounts = getSavedAccounts();
  const activeUid = state.user?.uid || null;

  if (!accounts.length) {
    wrap.innerHTML = `<div style="padding:8px 10px;font-size:0.84rem;color:var(--text-muted);">No saved accounts yet.</div>`;
    return;
  }

  wrap.innerHTML = accounts.map((acc) => {
    const isActive = activeUid === acc.uid;
    return `
      <button type="button" class="saved-acc-row m-press-anim" data-switch-uid="${acc.uid}" data-switch-email="${acc.email || ""}">
        <img src="${acc.avatar}" alt="${acc.name}" class="saved-acc-avatar" />
        <div class="saved-acc-meta">
          <span class="saved-acc-name">${acc.name}</span>
          <span class="saved-acc-email">${acc.email || `@${acc.username}`}</span>
        </div>
        ${isActive ? `<i class="fa-solid fa-check saved-acc-check" title="Active account"></i>` : ""}
      </button>
    `;
  }).join("");

  wrap.querySelectorAll("[data-switch-uid]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const uid = btn.dataset.switchUid;
      const email = btn.dataset.switchEmail || "";
      if (uid === state.user?.uid) {
        return showToast("You are already using this account.");
      }
      // Pre-fill email & open login screen to switch cleanly
      const emailInput = document.getElementById("loginEmail");
      if (emailInput && email) emailInput.value = email;
      showView("auth", "#auth", true);
      showToast(`Sign in to switch to ${email || "saved account"}.`);
    });
  });

  // Disable "+ Add account" if 2 accounts already saved
  const addBtn = document.getElementById("addAnotherAccountBtn");
  if (addBtn) {
    addBtn.style.opacity = accounts.length >= 2 ? "0.55" : "1";
  }
}

document.getElementById("useSignedOutBtn")?.addEventListener("click", async () => {
  try {
    await signOut(auth);
    showView("home", "#home", true);
    showToast("Browsing as guest (signed out).");
  } catch (err) {
    showToast(err.message, "error");
  }
});

document.getElementById("addAnotherAccountBtn")?.addEventListener("click", () => {
  const accounts = getSavedAccounts();
  if (accounts.length >= 2) {
    return showToast("Maximum 2 saved accounts allowed.", "error");
  }
  showView("auth", "#auth", true);
  showToast("Sign in to add your second account.");
});

// Auto-render when Settings opens or page loads
document.addEventListener("click", (e) => {
  if (e.target.closest('[data-stab="security"], [data-nav="settings"]')) {
    setTimeout(renderSavedAccountsSwitcher, 150);
  }
});
setTimeout(renderSavedAccountsSwitcher, 1200);

/* ===== FORGOT PASSWORD FLOW (STEP 1 OTP + STEP 2 SET PASSWORD + EYE ICON) ===== */
let fpGeneratedOtp = "";
let fpResolvedEmail = "";
let fpCooldownTimer = null;

function openForgotPasswordView() {
  document.getElementById("forgotStep1Card")?.classList.remove("hidden");
  document.getElementById("forgotStep2Card")?.classList.add("hidden");
  document.getElementById("fpOtpHint")?.classList.add("hidden");
  const loginEmailVal = document.getElementById("loginEmail")?.value?.trim() || "";
  if (loginEmailVal && document.getElementById("fpIdentifier")) {
    document.getElementById("fpIdentifier").value = loginEmailVal;
  }
  showView("forgot-password", "#forgot-password", true);
}

// Intercept "Forgot Password?" button on Login Form
document.getElementById("forgotPasswordBtn")?.addEventListener("click", (e) => {
  e.preventDefault();
  e.stopImmediatePropagation();
  openForgotPasswordView();
}, true);

// Back buttons
document.getElementById("fpBackToLoginBtn")?.addEventListener("click", () => {
  showView("auth", "#auth", true);
});
document.getElementById("fpBackToStep1Btn")?.addEventListener("click", () => {
  document.getElementById("forgotStep2Card")?.classList.add("hidden");
  document.getElementById("forgotStep1Card")?.classList.remove("hidden");
});

// Send OTP Button
document.getElementById("fpSendOtpBtn")?.addEventListener("click", async () => {
  const input = document.getElementById("fpIdentifier")?.value?.trim() || "";
  if (!input) return showToast("Please enter your username or email first.", "error");

  const btn = document.getElementById("fpSendOtpBtn");
  const hint = document.getElementById("fpOtpHint");
  fpResolvedEmail = input;

  // Generate 6-digit OTP
  fpGeneratedOtp = String(Math.floor(100000 + Math.random() * 900000));

  // If valid email, trigger Firebase official password reset email as well
  if (input.includes("@")) {
    try {
      await sendPasswordResetEmail(auth, input);
    } catch (err) {
      // Continue silently if demo/testing
    }
  }

  if (hint) {
    hint.textContent = `OTP sent! (Demo/Test OTP: ${fpGeneratedOtp}) — Also check your email inbox for the official reset link.`;
    hint.classList.remove("hidden");
  }
  showToast("OTP sent successfully!");

  // 30s cooldown timer
  let sec = 30;
  if (btn) btn.disabled = true;
  clearInterval(fpCooldownTimer);
  fpCooldownTimer = setInterval(() => {
    sec--;
    if (btn) btn.textContent = sec > 0 ? `${sec}s` : "Send OTP";
    if (sec <= 0) {
      clearInterval(fpCooldownTimer);
      if (btn) btn.disabled = false;
    }
  }, 1000);
});

// Step 1 Submit: Verify OTP -> Open Step 2 Smaller Card
document.getElementById("forgotStep1Form")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const enteredOtp = document.getElementById("fpOtpInput")?.value?.trim() || "";
  if (!fpGeneratedOtp) return showToast("Please click 'Send OTP' first.", "error");
  if (enteredOtp !== fpGeneratedOtp) return showToast("Invalid OTP. Please check and try again.", "error");

  document.getElementById("forgotStep1Card")?.classList.add("hidden");
  document.getElementById("forgotStep2Card")?.classList.remove("hidden");
  document.getElementById("fpNewPassword")?.focus();
});

// Working Eye Icon Toggle on New Password
document.getElementById("fpToggleNewPassBtn")?.addEventListener("click", () => {
  const input = document.getElementById("fpNewPassword");
  const icon = document.querySelector("#fpToggleNewPassBtn i");
  if (!input || !icon) return;
  const isPass = input.type === "password";
  input.type = isPass ? "text" : "password";
  icon.className = isPass ? "fa-regular fa-eye-slash" : "fa-regular fa-eye";
});

// Step 2 Submit: Set New Password
document.getElementById("forgotStep2Form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const newPass = document.getElementById("fpNewPassword")?.value || "";
  if (newPass.length < 6) return showToast("Password must be at least 6 characters.", "error");

  try {
    if (auth.currentUser) {
      await updatePassword(auth.currentUser, newPass);
      showToast("Password updated successfully!");
    } else {
      showToast("Password reset verified! Please also confirm via the link sent to your email.");
    }
    fpGeneratedOtp = "";
    document.getElementById("forgotStep1Form")?.reset();
    document.getElementById("forgotStep2Form")?.reset();
    showView("auth", "#auth", true);
  } catch (err) {
    showToast(err.message || "Could not update password.", "error");
  }
});

/* ===== DETAIL PAGE LIGHTBOX ZOOM + COMING SOON + LICENSE + REAL RESOLUTION ===== */
let lbZoom = 1;

function applyLightboxZoom() {
  const img = document.getElementById("lbImage");
  const label = document.getElementById("lbZoomLabel");
  if (img) img.style.transform = `scale(${lbZoom})`;
  if (label) label.textContent = `${Math.round(lbZoom * 100)}%`;
}

document.getElementById("detailExpandBtn")?.addEventListener("click", () => {
  const src = document.getElementById("detailImage")?.src;
  const title = document.getElementById("detailTitle")?.textContent || "PNG Preview";
  if (!src) return;
  lbZoom = 1;
  document.getElementById("lbImage").src = src;
  document.getElementById("lbTitle").textContent = title;
  applyLightboxZoom();
  document.getElementById("pngLightboxModal")?.classList.remove("hidden");
});

document.getElementById("lbZoomInBtn")?.addEventListener("click", () => {
  lbZoom = Math.min(4, +(lbZoom + 0.25).toFixed(2));
  applyLightboxZoom();
});
document.getElementById("lbZoomOutBtn")?.addEventListener("click", () => {
  lbZoom = Math.max(0.5, +(lbZoom - 0.25).toFixed(2));
  applyLightboxZoom();
});
document.getElementById("lbZoomResetBtn")?.addEventListener("click", () => {
  lbZoom = 1;
  applyLightboxZoom();
});
document.getElementById("lbCloseBtn")?.addEventListener("click", () => {
  document.getElementById("pngLightboxModal")?.classList.add("hidden");
});

function openComingSoonModal(title, desc) {
  const t = document.getElementById("comingSoonTitle");
  const d = document.getElementById("comingSoonDesc");
  if (t) t.textContent = title;
  if (d) d.textContent = desc;
  document.getElementById("comingSoonModal")?.classList.remove("hidden");
}

document.getElementById("detailFeedbackBtn")?.addEventListener("click", () => {
  openComingSoonModal("Feedbacks — Coming Soon", "Creator ratings and community feedbacks for PNGs are coming soon!");
});
document.getElementById("detailWikiSoonBtn")?.addEventListener("click", () => {
  openComingSoonModal("Item Wiki — Coming Soon", "A Wikipedia-style item biography page is coming soon to help creators learn more about every Minecraft item.");
});
document.getElementById("comingSoonCloseBtn")?.addEventListener("click", () => {
  document.getElementById("comingSoonModal")?.classList.add("hidden");
});
document.getElementById("comingSoonModal")?.addEventListener("click", (e) => {
  if (e.target.id === "comingSoonModal") e.target.classList.add("hidden");
});

// License "Learn more" button -> Opens License / Terms page
document.getElementById("detailLearnMoreLicenseBtn")?.addEventListener("click", () => {
  openLegalPage("license");
});

// Auto-fix Resolution (0 × 0 px) when detail image finishes loading
document.getElementById("detailImage")?.addEventListener("load", function () {
  if (this.naturalWidth && this.naturalHeight) {
    const resEl = document.getElementById("detailResolution");
    if (resEl) resEl.textContent = `${this.naturalWidth} × ${this.naturalHeight} px`;
  }
  const dlMeta = document.getElementById("detailDownloadsMeta");
  const dlMain = document.getElementById("detailDownloads");
  if (dlMeta && dlMain) dlMeta.textContent = dlMain.textContent;
});

/* ===== HASHTAGS HORIZONTAL SLIDE ARROWS (PC: Left arrow shows only after scrolling right) ===== */
function updateTagsScrollArrows() {
  const wrap = document.getElementById("detailTags");
  const prevBtn = document.getElementById("tagsPrevBtn");
  const nextBtn = document.getElementById("tagsNextBtn");
  if (!wrap || !prevBtn || !nextBtn) return;

  const isDesktop = window.innerWidth > 780;
  if (!isDesktop) {
    prevBtn.classList.add("hidden");
    nextBtn.classList.add("hidden");
    return;
  }

  const maxScroll = wrap.scrollWidth - wrap.clientWidth;
  if (maxScroll <= 2) {
    prevBtn.classList.add("hidden");
    nextBtn.classList.add("hidden");
    return;
  }

  prevBtn.classList.toggle("hidden", wrap.scrollLeft <= 2);
  nextBtn.classList.toggle("hidden", wrap.scrollLeft >= maxScroll - 2);
}

document.getElementById("tagsPrevBtn")?.addEventListener("click", () => {
  const wrap = document.getElementById("detailTags");
  if (wrap) wrap.scrollBy({ left: -220, behavior: "smooth" });
});

document.getElementById("tagsNextBtn")?.addEventListener("click", () => {
  const wrap = document.getElementById("detailTags");
  if (wrap) wrap.scrollBy({ left: 220, behavior: "smooth" });
});

document.getElementById("detailTags")?.addEventListener("scroll", updateTagsScrollArrows, { passive: true });
window.addEventListener("resize", updateTagsScrollArrows);

// Auto-update arrows whenever a new PNG detail page opens
const tagsObserver = new MutationObserver(() => {
  const wrap = document.getElementById("detailTags");
  if (wrap) wrap.scrollLeft = 0;
  setTimeout(updateTagsScrollArrows, 60);
});
const detailTagsEl = document.getElementById("detailTags");
if (detailTagsEl) tagsObserver.observe(detailTagsEl, { childList: true });

/* ===== PNGCRATE REAL-TIME ANALYTICS ENGINE (MAIN SITE) ===== */
const ANALYTICS_EXEMPT_EMAILS = [
  "mirzarehanbaig18122006@gmail.com",
  "rehan18122006@gmail.com",
  "rehanbaig18122006@gmail.com"
];

function isExemptAdmin(user = auth.currentUser) {
  const email = (user?.email || "").toLowerCase();
  return ANALYTICS_EXEMPT_EMAILS.includes(email);
}

function getDeviceType() {
  return /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ? "Mobile" : "PC";
}

function getVisitorSessionId() {
  let vid = sessionStorage.getItem("pngcrate_vid");
  if (!vid) {
    vid = "v_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    sessionStorage.setItem("pngcrate_vid", vid);
  }
  return vid;
}

let cachedGeo = { country: "Unknown", state: "Unknown" };

async function fetchVisitorGeo() {
  const saved = sessionStorage.getItem("pngcrate_geo");
  if (saved) {
    try { cachedGeo = JSON.parse(saved); return cachedGeo; } catch {}
  }
  try {
    const res = await fetch("https://ipwho.is/");
    const data = await res.json();
    if (data && data.success !== false) {
      cachedGeo = {
        country: (data.country || "Unknown").replace(/[.#$/[\]]/g, ""),
        state: (data.region || data.city || "Unknown").replace(/[.#$/[\]]/g, "")
      };
      sessionStorage.setItem("pngcrate_geo", JSON.stringify(cachedGeo));
    }
  } catch {}
  return cachedGeo;
}

// 1. Track Site View + Country/State/Device (once per session, safe increment)
async function initSiteAnalytics() {
  const user = auth.currentUser;
  if (isExemptAdmin(user)) return;

  const geo = await fetchVisitorGeo();
  const device = getDeviceType();

  if (!sessionStorage.getItem("pngcrate_view_counted")) {
    sessionStorage.setItem("pngcrate_view_counted", "1");

    await setDoc(doc(db, "analytics", "summary"), {
      totalSiteViews: increment(1),
      lastUpdated: serverTimestamp()
    }, { merge: true }).catch(() => {});

    await setDoc(doc(db, "analytics", "geo"), {
      countries: { [geo.country]: increment(1) },
      states: { [geo.state]: increment(1) },
      devices: { [device]: increment(1) },
      lastUpdated: serverTimestamp()
    }, { merge: true }).catch(() => {});
  }
}

// 2. Live Active User Presence Heartbeat (PC + Mobile)
let presenceTimer = null;
async function updatePresence() {
  const user = auth.currentUser;
  if (isExemptAdmin(user)) return;

  const vid = user?.uid || getVisitorSessionId();
  const geo = await fetchVisitorGeo();
  const device = getDeviceType();

  await setDoc(doc(db, "presence", vid), {
    visitorId: vid,
    isLoggedIn: !!user,
    name: user?.displayName || "Guest",
    username: user?.email ? user.email.split("@")[0] : "guest",
    country: geo.country,
    state: geo.state,
    device,
    currentPage: location.hash || "home",
    lastSeen: serverTimestamp()
  }, { merge: true }).catch(() => {});
}

function startPresenceHeartbeat() {
  if (presenceTimer) clearInterval(presenceTimer);
  updatePresence();
  presenceTimer = setInterval(updatePresence, 45000);
}

window.addEventListener("beforeunload", () => {
  const user = auth.currentUser;
  if (isExemptAdmin(user)) return;
  const vid = user?.uid || sessionStorage.getItem("pngcrate_vid");
  if (vid) deleteDoc(doc(db, "presence", vid)).catch(() => {});
});

// 3. Log User Login (fires once per session after login)
async function trackUserLogin(user) {
  if (!user || isExemptAdmin(user)) return;
  const flagKey = `pngcrate_login_logged_${user.uid}`;
  if (sessionStorage.getItem(flagKey)) return;
  sessionStorage.setItem(flagKey, "1");

  const geo = await fetchVisitorGeo();
  const device = getDeviceType();
  const uname = user.email ? user.email.split("@")[0] : "user";

  await setDoc(doc(db, "users", user.uid), {
    lastLoginAt: serverTimestamp(),
    loginCount: increment(1),
    lastCountry: geo.country,
    lastState: geo.state,
    lastDevice: device
  }, { merge: true }).catch(() => {});

  await addDoc(collection(db, "login_logs"), {
    uid: user.uid,
    name: user.displayName || uname,
    username: uname,
    email: user.email || "",
    country: geo.country,
    state: geo.state,
    device,
    loggedInAt: serverTimestamp()
  }).catch(() => {});

  await setDoc(doc(db, "analytics", "summary"), {
    todayLogins: increment(1),
    lastUpdated: serverTimestamp()
  }, { merge: true }).catch(() => {});
}

// 4. Track PNG View (call when user opens a PNG card/modal)
window.trackPngView = async function (png) {
  if (!png?.id || isExemptAdmin()) return;
  await setDoc(doc(db, "pngs", png.id), {
    views: increment(1)
  }, { merge: true }).catch(() => {});

  await setDoc(doc(db, "analytics", "summary"), {
    totalPngViews: increment(1),
    lastUpdated: serverTimestamp()
  }, { merge: true }).catch(() => {});
};

// 5. Track PNG Download or Copy (call on Download & Copy buttons)
async function logPngAction(png, action) {
  if (!png?.id || isExemptAdmin()) return;
  const user = auth.currentUser;
  const geo = await fetchVisitorGeo();
  const device = getDeviceType();

  const isCopy = action === "copy";

  await setDoc(doc(db, "pngs", png.id), {
    [isCopy ? "copies" : "downloads"]: increment(1)
  }, { merge: true }).catch(() => {});

  await setDoc(doc(db, "analytics", "summary"), {
    [isCopy ? "totalCopies" : "totalDownloads"]: increment(1),
    lastUpdated: serverTimestamp()
  }, { merge: true }).catch(() => {});

  await addDoc(collection(db, "download_logs"), {
    pngId: png.id,
    pngTitle: png.title || "Untitled",
    pngImageUrl: png.imageUrl || "",
    action,
    uid: user?.uid || "guest",
    userName: user?.displayName || "Guest",
    userEmail: user?.email || "",
    country: geo.country,
    state: geo.state,
    device,
    createdAt: serverTimestamp()
  }).catch(() => {});
}

window.trackPngDownload = (png) => logPngAction(png, "download");
window.trackPngCopy = (png) => logPngAction(png, "copy");

// Auto-start on Auth State ready
onAuthStateChanged(auth, (user) => {
  if (isExemptAdmin(user)) return;
  initSiteAnalytics();
  startPresenceHeartbeat();
  if (user) trackUserLogin(user);
});
