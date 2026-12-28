// ===== SECTION: FIREBASE & CLOUDINARY CONFIG =====
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  OAuthProvider,
  sendPasswordResetEmail,
  signOut,
  updateProfile
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  query,
  where,
  increment,
  arrayUnion,
  arrayRemove,
  serverTimestamp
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

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();
const microsoftProvider = new OAuthProvider("microsoft.com");

// ===== SECTION: LEGAL CONTENT =====
const LEGAL_CONTENT = {
  terms: {
    title: "Terms of Service",
    body: `
      <p>Welcome to PNGCrate. By accessing or using our website, you agree to these Terms of Service.</p>
      <h3>1. Free Usage</h3>
      <p>All PNG resources on PNGCrate are provided for personal and creator projects unless otherwise specified.</p>
      <h3>2. User Uploads</h3>
      <p>You must own the rights to any PNG or URL you upload. Copyright-infringing or harmful content will be removed immediately.</p>
      <h3>3. Account Security</h3>
      <p>Keep your login credentials safe. We reserve the right to suspend accounts that abuse the platform.</p>
    `
  },
  privacy: {
    title: "Privacy Policy",
    body: `
      <p>Your privacy matters to us. Here is how PNGCrate handles your data.</p>
      <h3>1. Information We Collect</h3>
      <p>When you sign in, we store your display name, unique username, email, and profile photo via Firebase Authentication and Firestore.</p>
      <h3>2. Saved Items & Preferences</h3>
      <p>Your saved PNGs, likes, following list, and theme preference (Light/Dark Mode) are stored to improve your experience.</p>
      <h3>3. Contact</h3>
      <p>For data removal requests, email us at info@pngcrate.com.</p>
    `
  },
  license: {
    title: "License Terms",
    body: `
      <p>PNGCrate assets are free for creators, gamers, and designers.</p>
      <h3>Allowed</h3>
      <p>You may use downloaded PNGs in YouTube thumbnails, videos, reels, streams, websites, and personal designs.</p>
      <h3>Not Allowed</h3>
      <p>You may not resell, redistribute, or claim ownership of unmodified PNG packs as your own marketplace.</p>
    `
  }
};

// ===== SECTION: CLOUDINARY UPLOAD =====
async function uploadToCloudinary(file, onProgress) {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };
    xhr.onload = () => {
      if (xhr.status === 200) {
        resolve(JSON.parse(xhr.responseText).secure_url);
      } else {
        reject(new Error("Cloudinary upload failed."));
      }
    };
    xhr.onerror = () => reject(new Error("Network error during upload."));
    xhr.send(formData);
  });
}

// ===== SECTION: APP STATE & HELPERS =====
const state = {
  user: null,
  userDoc: null,
  authReady: false,
  pngs: [],
  categories: ["Minecraft", "Gaming", "Arrows", "Effects", "UI & Icons", "Templates"],
  siteConfig: {
    perPage: 20,
    allowUserUploads: true,
    maintenanceMode: false,
    announcementEnabled: false,
    announcementText: "",
    copyright: "© 2026 PNGCrate – All Rights Reserved. Contact Email: info@pngcrate.com",
    contactEmail: "info@pngcrate.com",
    socials: {
      youtube: "https://youtube.com/@RoyalGamerRG06",
      instagram: "https://instagram.com",
      facebook: "https://facebook.com",
      x: "https://x.com",
      pinterest: "https://pinterest.com"
    }
  },
  searchQuery: "",
  currentPage: 1,
  activePng: null,
  activeUploader: null,
  uploadTags: [],
  uploadFile: null,
  uploadSpecs: { width: 0, height: 0, sizeText: "", format: "PNG" }
};

const $ = (id) => document.getElementById(id);

function escapeHtml(str = "") {
  return String(str).replace(/[&<>"']/g, (m) => ({
    "&": "&", "<": "<", ">": ">", '"': "", "": ""
  }[m]));
}

function normalizeUsername(raw = "") {
  return raw.trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
}

// Single bottom-center toast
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

  toastTimer = setTimeout(() => {
    el.remove();
  }, 3000);
}

function customConfirm(title, message, okText = "Logout") {
  return new Promise((resolve) => {
    $("confirmModalTitle").textContent = title;
    $("confirmModalMessage").textContent = message;
    $("confirmOkBtn").textContent = okText;
    $("confirmModal").classList.remove("hidden");
    const done = (val) => {
      $("confirmModal").classList.add("hidden");
      $("confirmOkBtn").onclick = null;
      $("confirmCancelBtn").onclick = null;
      resolve(val);
    };
    $("confirmOkBtn").onclick = () => done(true);
    $("confirmCancelBtn").onclick = () => done(false);
  });
}

function formatBytes(bytes) {
  if (!bytes) return "0 KB";
  const k = 1024;
  return bytes < k * k ? `${(bytes / k).toFixed(1)} KB` : `${(bytes / (k * k)).toFixed(2)} MB`;
}

// ===== SECTION: THEME (SETTINGS ONLY FOR LOGGED-IN USERS) =====
function applyTheme(theme) {
  const t = theme === "dark" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", t);
  const btn = $("settingsThemeToggle");
  if (btn) {
    btn.innerHTML = t === "dark"
      ? `<i class="fa-regular fa-sun"></i> <span>Light Mode</span>`
      : `<i class="fa-regular fa-moon"></i> <span>Dark Mode</span>`;
  }
}

// ===== SECTION: UNIQUE USERNAME CHECK =====
async function isUsernameTaken(username, excludeUid = null) {
  const clean = normalizeUsername(username);
  if (!clean) return true;
  const q = query(collection(db, "users"), where("username", "==", clean));
  const snap = await getDocs(q);
  if (snap.empty) return false;
  return snap.docs.some((d) => d.id !== excludeUid);
}

async function generateUniqueUsername(baseName, excludeUid = null) {
  let base = normalizeUsername(baseName) || "creator";
  if (!(await isUsernameTaken(base, excludeUid))) return base;
  let counter = 1;
  while (await isUsernameTaken(`${base}${counter}`, excludeUid)) {
    counter++;
  }
  return `${base}${counter}`;
}

// ===== SECTION: ROUTING =====
function updateNavActive(viewName) {
  document.querySelectorAll(".nav-link").forEach((a) => {
    a.classList.toggle("active", a.dataset.nav === viewName);
  });
}

function showView(viewName, hashOverride = null, push = true) {
  document.querySelectorAll(".page-view").forEach((v) => v.classList.remove("active"));
  const target = $(`view-${viewName}`);
  if (target) target.classList.add("active");
  updateNavActive(viewName);

  if (hashOverride && window.location.hash !== hashOverride) {
    if (push) window.history.pushState(null, "", hashOverride);
    else window.history.replaceState(null, "", hashOverride);
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
  $("profileDropdown")?.classList.add("hidden");
}

function openLegalPage(type) {
  const data = LEGAL_CONTENT[type] || LEGAL_CONTENT.terms;
  $("legalTitle").textContent = data.title;
  $("legalBody").innerHTML = data.body;
  showView("legal", `#${type}`, true);
}

function handleHashRoute() {
  const hash = (window.location.hash || "#home").replace(/^#/, "");

  if (["terms", "privacy", "license"].includes(hash)) {
    return openLegalPage(hash);
  }
  if (hash.startsWith("png/")) {
    const key = decodeURIComponent(hash.slice(4));
    const found = state.pngs.find((p) => p.id === key || p.slug === key);
    if (found) return openDetailPage(found, false);
  }
  if (hash.startsWith("uploader/")) {
    return openUploaderPage(hash.slice(9), null, false);
  }
  if (hash === "affiliate") return showView("affiliate", "#affiliate", false);
  if (hash === "contact") return showView("contact", "#contact", false);
  if (hash === "upload") {
    if (state.authReady && !state.user) {
      showToast("Please log in to upload PNGs.", "error");
      return showView("auth", "#auth", false);
    }
    return showView("upload", "#upload", false);
  }
  if (hash === "my-profile") {
    if (state.authReady && !state.user) return showView("auth", "#auth", false);
    renderSavedGrid();
    return showView("my-profile", "#my-profile", false);
  }
  if (hash === "settings") {
    if (state.authReady && !state.user) return showView("auth", "#auth", false);
    populateSettings();
    return showView("settings", "#settings", false);
  }
  if (hash === "auth") {
    if (state.user) return showView("home", "#home", false);
    return showView("auth", "#auth", false);
  }
  showView("home", "#home", false);
}

// ===== SECTION: FIRESTORE LOADERS =====
async function loadSiteConfig() {
  try {
    const snap = await getDoc(doc(db, "settings", "siteConfig"));
    if (snap.exists()) {
      const data = snap.data();
      state.siteConfig = {
        ...state.siteConfig,
        ...data,
        socials: { ...state.siteConfig.socials, ...(data.socials || {}) }
      };
    }
  } catch (e) {}

  const isAdmin = state.user && (state.user.email || "").toLowerCase() === ADMIN_EMAIL.toLowerCase();
  $("maintenanceOverlay").classList.toggle("hidden", !(state.siteConfig.maintenanceMode && !isAdmin));
  if (state.siteConfig.announcementEnabled && state.siteConfig.announcementText) {
    $("announcementText").textContent = state.siteConfig.announcementText;
    $("announcementBar").classList.remove("hidden");
  }
  $("footerCopyright").textContent = state.siteConfig.copyright;
  $("contactPageEmail").textContent = state.siteConfig.contactEmail;
  renderSocialLinks("footerSocialLinks");
  renderSocialLinks("contactSocialLinks");
}

function renderSocialLinks(containerId) {
  const el = $(containerId);
  if (!el) return;
  const icons = {
    youtube: "fa-brands fa-youtube",
    instagram: "fa-brands fa-instagram",
    facebook: "fa-brands fa-facebook",
    x: "fa-brands fa-x-twitter",
    pinterest: "fa-brands fa-pinterest"
  };
  const socials = state.siteConfig.socials || {};
  el.innerHTML = Object.entries(icons)
    .map(([k, cls]) => {
      const url = socials[k] || "#";
      return `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" aria-label="${k}"><i class="${cls}"></i></a>`;
    })
    .join("");
}

async function loadCategories() {
  try {
    const snap = await getDocs(collection(db, "categories"));
    if (!snap.empty) state.categories = snap.docs.map((d) => d.data().name).filter(Boolean);
  } catch (e) {}

  $("uCategory").innerHTML = state.categories
    .map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`)
    .join("");
}

async function loadPngs() {
  try {
    const snap = await getDocs(collection(db, "pngs"));
    const items = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((p) => p.status !== "pending" && p.status !== "rejected");

    items.sort((a, b) => {
      const tA = a.createdAt?.toMillis ? a.createdAt.toMillis() : (a.createdAt?.seconds ? a.createdAt.seconds * 1000 : 0);
      const tB = b.createdAt?.toMillis ? b.createdAt.toMillis() : (b.createdAt?.seconds ? b.createdAt.seconds * 1000 : 0);
      return tB - tA;
    });

    state.pngs = items;
  } catch (e) {
    showToast("Could not load PNGs. Please refresh.", "error");
  }

  renderHomeGrid();
  handleHashRoute();
}

// ===== SECTION: CLEAN CARDS & GALLERY =====
function createPngCard(png) {
  const isSaved = (state.userDoc?.saved || []).includes(png.id);
  const card = document.createElement("article");
  card.className = "png-card";
  card.innerHTML = `
    <div class="png-card-stage">
      <img src="${escapeHtml(png.imageUrl)}" alt="${escapeHtml(png.title)} transparent PNG" loading="lazy" />
      <button type="button" class="card-save-btn ${isSaved ? "saved" : ""}" aria-label="Save PNG">
        <i class="fa-${isSaved ? "solid" : "regular"} fa-bookmark"></i>
      </button>
    </div>
    <div class="png-card-body">
      <h3 class="png-card-title">${escapeHtml(png.title)}</h3>
    </div>
  `;
  card.querySelector(".card-save-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    toggleSavePng(png.id);
  });
  card.addEventListener("click", () => openDetailPage(png, true));
  return card;
}

function getFilteredPngs() {
  let list = [...state.pngs];
  if (state.searchQuery.trim()) {
    const q = state.searchQuery.trim().toLowerCase();
    list = list.filter((p) =>
      (p.title || "").toLowerCase().includes(q) ||
      (p.description || "").toLowerCase().includes(q) ||
      (p.category || "").toLowerCase().includes(q) ||
      (p.tags || []).some((t) => t.toLowerCase().includes(q))
    );
  }
  return list;
}

function renderHomeGrid() {
  const list = getFilteredPngs();
  const perPage = Number(state.siteConfig.perPage) || 20;
  const totalPages = Math.max(1, Math.ceil(list.length / perPage));
  if (state.currentPage > totalPages) state.currentPage = totalPages;
  const pageItems = list.slice((state.currentPage - 1) * perPage, state.currentPage * perPage);

  const grid = $("pngGrid");
  grid.innerHTML = "";
  $("homeEmptyState").classList.toggle("hidden", pageItems.length > 0);
  pageItems.forEach((p) => grid.appendChild(createPngCard(p)));
  renderPagination(totalPages);
}

function renderPagination(totalPages) {
  const bar = $("paginationBar");
  if (totalPages <= 1) return (bar.innerHTML = "");
  let html = "";
  for (let i = 1; i <= totalPages; i++) {
    html += `<button type="button" class="page-btn ${i === state.currentPage ? "active" : ""}" data-page="${i}">${i}</button>`;
  }
  if (state.currentPage < totalPages) {
    html += `<button type="button" class="page-btn page-next-btn" data-page="${state.currentPage + 1}"><i class="fa-solid fa-arrow-right"></i></button>`;
  }
  bar.innerHTML = html;
  bar.querySelectorAll("button").forEach((b) => {
    b.addEventListener("click", () => {
      state.currentPage = Number(b.dataset.page);
      renderHomeGrid();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });
}

// ===== SECTION: DETAIL PAGE =====
function openDetailPage(png, push = true) {
  state.activePng = png;
  $("detailImage").src = png.imageUrl;
  $("detailImage").alt = `${png.title} transparent PNG`;
  $("detailTitle").textContent = png.title;
  $("detailDescription").textContent = png.description || `Download ${png.title} transparent PNG for free.`;
  $("detailTags").innerHTML = (png.tags || []).map((t) => `<button type="button" class="tag-pill" data-tag="${escapeHtml(t)}">#${escapeHtml(t)}</button>`).join("");
  $("detailTags").querySelectorAll(".tag-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.searchQuery = btn.dataset.tag;
      $("globalSearchInput").value = btn.dataset.tag;
      $("globalSearchClear").classList.remove("hidden");
      state.currentPage = 1;
      renderHomeGrid();
      showView("home", "#home", true);
    });
  });
  $("detailResolution").textContent = png.resolution || `${png.width || 0} × ${png.height || 0} px`;
  $("detailSize").textContent = png.sizeText || formatBytes(png.fileSize || 0);
  $("detailFormat").textContent = png.format || "PNG";
  $("detailCategory").textContent = png.category || "General";
  $("detailDownloads").textContent = png.downloads || 0;
  $("detailLicense").textContent = png.license || "Free for Creators";
  updateDetailButtons();

  const uploaderId = png.uploaderId || "admin";
  const isVerified = png.uploaderVerified || (png.uploaderEmail || "").toLowerCase() === ADMIN_EMAIL.toLowerCase();
  $("detailUploaderAvatar").src = png.uploaderAvatar || `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(png.uploaderName || "A")}`;
  $("detailUploaderName").textContent = png.uploaderName || "PNGCrate Official";
  $("detailUploaderHandle").textContent = `@${png.uploaderUsername || "admin"}`;
  $("detailUploaderBadge").classList.toggle("hidden", !isVerified);
  $("detailUploaderLink").onclick = () => openUploaderPage(uploaderId, png, true);

  updateFollowButton(uploaderId);

  const rel = state.pngs.filter((p) => p.id !== png.id && p.category === png.category).slice(0, 6);
  const relGrid = $("relatedPngGrid");
  relGrid.innerHTML = "";
  rel.forEach((p) => relGrid.appendChild(createPngCard(p)));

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
  if (state.user && state.user.uid === uploaderId) {
    btn.classList.add("hidden");
    return;
  }
  btn.classList.remove("hidden");
  const following = (state.userDoc?.following || []).includes(uploaderId);
  btn.textContent = following ? "Following" : "Follow";
  btn.classList.toggle("following", following);
  btn.onclick = () => toggleFollowCreator(uploaderId);
}

async function toggleFollowCreator(uploaderId) {
  if (!state.user) return showView("auth", "#auth", true);
  if (state.user.uid === uploaderId) return;
  const following = state.userDoc?.following || [];
  const exists = following.includes(uploaderId);
  try {
    await updateDoc(doc(db, "users", state.user.uid), {
      following: exists ? arrayRemove(uploaderId) : arrayUnion(uploaderId)
    });
    await updateDoc(doc(db, "users", uploaderId), {
      followersCount: increment(exists ? -1 : 1)
    }).catch(() => {});
    state.userDoc.following = exists ? following.filter((id) => id !== uploaderId) : [...following, uploaderId];
    updateFollowButton(uploaderId);
    showToast(exists ? "Unfollowed creator." : "Following creator!");
  } catch (err) {
    showToast("Could not update follow status.", "error");
  }
}

async function toggleSavePng(pngId) {
  if (!state.user) {
    showToast("Please log in first.", "error");
    return showView("auth", "#auth", true);
  }
  const saved = state.userDoc?.saved || [];
  const exists = saved.includes(pngId);
  await updateDoc(doc(db, "users", state.user.uid), {
    saved: exists ? arrayRemove(pngId) : arrayUnion(pngId)
  });
  state.userDoc.saved = exists ? saved.filter((id) => id !== pngId) : [...saved, pngId];
  showToast(exists ? "Removed from saved." : "Saved to your profile!");
  renderHomeGrid();
  updateDetailButtons();
}

async function toggleLikePng() {
  if (!state.user) {
    showToast("Please log in first.", "error");
    return showView("auth", "#auth", true);
  }
  const png = state.activePng;
  if (!png) return;
  const likes = state.userDoc?.likes || [];
  const exists = likes.includes(png.id);
  await updateDoc(doc(db, "users", state.user.uid), {
    likes: exists ? arrayRemove(png.id) : arrayUnion(png.id)
  });
  await updateDoc(doc(db, "pngs", png.id), { likes: increment(exists ? -1 : 1) });
  state.userDoc.likes = exists ? likes.filter((id) => id !== png.id) : [...likes, png.id];
  png.likes = Math.max(0, (png.likes || 0) + (exists ? -1 : 1));
  updateDetailButtons();
  showToast(exists ? "Like removed." : "Liked PNG!");
}

async function downloadCurrentPng() {
  const png = state.activePng;
  if (!png) return;
  try {
    const res = await fetch(png.imageUrl);
    const blob = await res.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${png.slug || "pngcrate-image"}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(a.href);
    await updateDoc(doc(db, "pngs", png.id), { downloads: increment(1) }).catch(() => {});
    png.downloads = (png.downloads || 0) + 1;
    $("detailDownloads").textContent = png.downloads;
    showToast("Download started!");
  } catch (e) {
    window.open(png.imageUrl, "_blank");
  }
}

// ===== SECTION: PROFILES =====
async function openUploaderPage(uid, fallbackPng = null, push = true) {
  let profile = {
    uid,
    name: fallbackPng?.uploaderName || "Creator",
    username: fallbackPng?.uploaderUsername || "creator",
    avatar: fallbackPng?.uploaderAvatar || `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(uid)}`,
    verified: fallbackPng?.uploaderVerified || false,
    followers: 0
  };
  try {
    const snap = await getDoc(doc(db, "users", uid));
    if (snap.exists()) {
      const d = snap.data();
      profile = {
        uid,
        name: d.name || profile.name,
        username: d.username || profile.username,
        avatar: d.avatar || profile.avatar,
        verified: d.verified || false,
        followers: d.followersCount || 0
      };
    }
  } catch (e) {}

  state.activeUploader = profile;
  $("pubUploaderAvatar").src = profile.avatar;
  $("pubUploaderName").textContent = profile.name;
  $("pubUploaderHandle").textContent = `@${profile.username}`;
  $("pubUploaderBadge").classList.toggle("hidden", !profile.verified);

  const items = state.pngs.filter((p) => (p.uploaderId || "admin") === uid);
  $("pubStatUploads").textContent = items.length;
  $("pubStatDownloads").textContent = items.reduce((s, p) => s + (p.downloads || 0), 0);
  $("pubStatFollowers").textContent = profile.followers;
  $("pubTabCount").textContent = items.length;

  const grid = $("pubUploaderGrid");
  grid.innerHTML = "";
  $("pubEmptyState").classList.toggle("hidden", items.length > 0);
  items.forEach((p) => grid.appendChild(createPngCard(p)));
  showView("uploader", `#uploader/${uid}`, push);
}

function renderSavedGrid() {
  const savedIds = state.userDoc?.saved || [];
  const items = state.pngs.filter((p) => savedIds.includes(p.id));
  $("savedTabCount").textContent = items.length;
  const grid = $("savedPngGrid");
  grid.innerHTML = "";
  $("savedEmptyState").classList.toggle("hidden", items.length > 0);
  items.forEach((p) => grid.appendChild(createPngCard(p)));
}

function populateSettings() {
  if (!state.userDoc) return;
  $("setName").value = state.userDoc.name || "";
  $("setUsername").value = state.userDoc.username || "";
  $("setAvatarUrl").value = state.userDoc.avatar || "";
}

// ===== SECTION: AUTH STATE =====
onAuthStateChanged(auth, async (user) => {
  state.authReady = true;
  state.user = user;
  if (user) {
    const uRef = doc(db, "users", user.uid);
    const snap = await getDoc(uRef);
    if (snap.exists()) {
      state.userDoc = snap.data();
    } else {
      const uniqueUsername = await generateUniqueUsername((user.email || "creator").split("@")[0], user.uid);
      state.userDoc = {
        uid: user.uid,
        name: user.displayName || "Creator",
        username: uniqueUsername,
        avatar: user.photoURL || `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(user.displayName || "U")}`,
        saved: [],
        likes: [],
        following: [],
        followersCount: 0,
        verified: (user.email || "").toLowerCase() === ADMIN_EMAIL.toLowerCase(),
        createdAt: serverTimestamp()
      };
      await setDoc(uRef, state.userDoc);
    }

    const savedTheme = localStorage.getItem(`pngcrate-theme-${user.uid}`) || "light";
    applyTheme(savedTheme);

    $("loggedOutActions").classList.add("hidden");
    $("loggedInActions").classList.remove("hidden");
    $("navUserAvatar").src = state.userDoc.avatar;
    $("myProfileAvatar").src = state.userDoc.avatar;
    $("myProfileName").textContent = state.userDoc.name;
    $("myProfileHandle").textContent = `@${state.userDoc.username}`;

    if (window.location.hash === "#auth") {
      showView("home", "#home", false);
    }
  } else {
    state.userDoc = null;
    applyTheme("light");
    $("loggedOutActions").classList.remove("hidden");
    $("loggedInActions").classList.add("hidden");
  }
  renderHomeGrid();
});

// ===== SECTION: UPLOAD STUDIO =====
function handleUploadFileSelect(file) {
  if (!file) return;
  state.uploadFile = file;
  if ($("uExternalUrl")) $("uExternalUrl").value = "";
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      state.uploadSpecs = {
        width: img.width,
        height: img.height,
        sizeText: formatBytes(file.size),
        format: file.type.includes("webp") ? "WEBP" : "PNG"
      };
      $("uSpecRes").textContent = `${img.width} × ${img.height} px`;
      $("uSpecSize").textContent = state.uploadSpecs.sizeText;
      $("uSpecFmt").textContent = state.uploadSpecs.format;
    };
    img.src = e.target.result;
    $("userUploadPreview").src = e.target.result;
    $("userUploadPreview").classList.remove("hidden");
    $("userDropPlaceholder").classList.add("hidden");
  };
  reader.readAsDataURL(file);
}

function renderUploadTags() {
  $("uTagsList").innerHTML = state.uploadTags
    .map((t, i) => `<span class="tag-chip-edit">${escapeHtml(t)} <button type="button" data-idx="${i}"><i class="fa-solid fa-xmark"></i></button></span>`)
    .join("");
  $("uTagsList").querySelectorAll("button").forEach((b) => {
    b.addEventListener("click", () => {
      state.uploadTags.splice(Number(b.dataset.idx), 1);
      renderUploadTags();
    });
  });
}

// ===== SECTION: EVENTS =====
function initEvents() {
  window.addEventListener("hashchange", handleHashRoute);
  window.addEventListener("popstate", handleHashRoute);

  $("brandLogo").addEventListener("click", (e) => {
    e.preventDefault();
    showView("home", "#home", true);
  });

  document.querySelectorAll("[data-nav]").forEach((el) => {
    if (el.closest(".profile-dropdown")) return;
    el.addEventListener("click", (e) => {
      e.preventDefault();
      const target = el.dataset.nav;
      if ((target === "upload" || target === "my-profile") && !state.user) {
        showToast("Please log in first.", "error");
        return showView("auth", "#auth", true);
      }
      if (target === "my-profile") renderSavedGrid();
      showView(target, `#${target}`, true);
    });
  });

  document.querySelectorAll("[data-legal]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      openLegalPage(el.dataset.legal);
    });
  });

  $("detailBackBtn").addEventListener("click", () => window.history.back());
  $("uploaderBackBtn").addEventListener("click", () => window.history.back());
  $("profileBackBtn").addEventListener("click", () => showView("home", "#home", true));
  $("settingsBackBtn").addEventListener("click", () => showView("home", "#home", true));
  $("legalBackBtn")?.addEventListener("click", () => showView("home", "#home", true));
  $("affiliateBackHomeBtn")?.addEventListener("click", () => showView("home", "#home", true));

  $("navSignInBtn").addEventListener("click", () => {
    $("loginForm").classList.remove("hidden");
    $("registerForm").classList.add("hidden");
    $("welcomeToLogin").classList.remove("hidden");
    $("welcomeToRegister").classList.add("hidden");
    showView("auth", "#auth", true);
  });

  document.querySelectorAll(".toggle-password-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetInput = $(btn.dataset.target);
      if (!targetInput) return;
      const isHidden = targetInput.type === "password";
      targetInput.type = isHidden ? "text" : "password";
      btn.innerHTML = isHidden
        ? `<i class="fa-regular fa-eye-slash"></i>`
        : `<i class="fa-regular fa-eye"></i>`;
      btn.setAttribute("aria-label", isHidden ? "Hide password" : "Show password");
    });
  });

  $("settingsThemeToggle")?.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme") || "light";
    const next = current === "dark" ? "light" : "dark";
    applyTheme(next);
    if (state.user) localStorage.setItem(`pngcrate-theme-${state.user.uid}`, next);
    showToast(next === "dark" ? "Dark Mode enabled!" : "Light Mode enabled!");
  });

  $("profileMenuBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    $("profileDropdown").classList.toggle("hidden");
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".profile-dropdown-wrap")) $("profileDropdown").classList.add("hidden");
    if (!e.target.closest("#globalSearchWrapper")) $("globalSearchSuggestions").classList.add("hidden");
  });
  $("profileDropdown").querySelectorAll("[data-nav]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const t = btn.dataset.nav;
      if (t === "my-profile") renderSavedGrid();
      if (t === "settings") populateSettings();
      showView(t, `#${t}`, true);
    });
  });

  $("navLogoutBtn").addEventListener("click", async () => {
    $("profileDropdown").classList.add("hidden");
    const ok = await customConfirm("Logout", "Are you sure you want to logout from PNGCrate?", "Logout");
    if (ok) {
      await signOut(auth);
      showToast("Logged out successfully.");
      showView("home", "#home", true);
    }
  });

  const input = $("globalSearchInput");
  const clear = $("globalSearchClear");
  const sugg = $("globalSearchSuggestions");

  const runSearch = () => {
    state.searchQuery = input.value;
    state.currentPage = 1;
    sugg.classList.add("hidden");
    renderHomeGrid();
  };

  input.addEventListener("input", () => {
    clear.classList.toggle("hidden", !input.value);
    const q = input.value.trim().toLowerCase();
    if (!q) {
      sugg.classList.add("hidden");
      state.searchQuery = "";
      renderHomeGrid();
      return;
    }
    const matches = [...new Set(state.pngs.map((p) => p.title).filter((t) => (t || "").toLowerCase().includes(q)))].slice(0, 6);
    if (!matches.length) return sugg.classList.add("hidden");
    sugg.innerHTML = matches.map((m) => `<li class="suggestion-item"><i class="fa-solid fa-magnifying-glass"></i> ${escapeHtml(m)}</li>`).join("");
    sugg.classList.remove("hidden");
    sugg.querySelectorAll(".suggestion-item").forEach((el, i) => {
      el.addEventListener("click", () => {
        input.value = matches[i];
        runSearch();
      });
    });
  });
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") runSearch(); });
  $("globalSearchBtn").addEventListener("click", runSearch);
  clear.addEventListener("click", () => {
    input.value = "";
    clear.classList.add("hidden");
    sugg.classList.add("hidden");
    state.searchQuery = "";
    renderHomeGrid();
  });
  $("resetFiltersBtn")?.addEventListener("click", () => {
    input.value = "";
    clear.classList.add("hidden");
    state.searchQuery = "";
    renderHomeGrid();
  });

  document.querySelectorAll(".bg-toggle").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".bg-toggle").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      $("detailPreviewBg").className = `detail-preview-stage ${btn.dataset.bg}`;
    });
  });
  $("detailLikeBtn").addEventListener("click", toggleLikePng);
  $("detailSaveBtn").addEventListener("click", () => state.activePng && toggleSavePng(state.activePng.id));
  $("detailDownloadBtn").addEventListener("click", downloadCurrentPng);

  $("detailCopyBtn").addEventListener("click", async () => {
    if (!state.activePng) return;
    const shareUrl = `${window.location.origin}${window.location.pathname}#png/${state.activePng.slug || state.activePng.id}`;
    await navigator.clipboard.writeText(shareUrl).catch(() => {});
    showToast("PNG page link copied!");
  });

  $("switchToRegisterBtn").addEventListener("click", () => {
    $("loginForm").classList.add("hidden");
    $("registerForm").classList.remove("hidden");
    $("welcomeToLogin").classList.add("hidden");
    $("welcomeToRegister").classList.remove("hidden");
  });
  $("switchToLoginBtn").addEventListener("click", () => {
    $("loginForm").classList.remove("hidden");
    $("registerForm").classList.add("hidden");
    $("welcomeToLogin").classList.remove("hidden");
    $("welcomeToRegister").classList.add("hidden");
  });
  $("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      await signInWithEmailAndPassword(auth, $("loginEmail").value.trim(), $("loginPassword").value);
      showToast("Welcome back!");
      showView("home", "#home", true);
    } catch (err) {
      showToast(err.message, "error");
    }
  });
  $("registerForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const username = normalizeUsername($("regUsername").value);
    if (username.length < 3) return showToast("Username must be at least 3 characters.", "error");
    try {
      if (await isUsernameTaken(username)) {
        return showToast("Username already taken! Please choose another.", "error");
      }
      const cred = await createUserWithEmailAndPassword(auth, $("regEmail").value.trim(), $("regPassword").value);
      const name = $("regName").value.trim();
      await updateProfile(cred.user, { displayName: name });
      await setDoc(doc(db, "users", cred.user.uid), {
        uid: cred.user.uid,
        name,
        username,
        avatar: `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(name)}`,
        saved: [],
        likes: [],
        following: [],
        followersCount: 0,
        verified: (cred.user.email || "").toLowerCase() === ADMIN_EMAIL.toLowerCase(),
        createdAt: serverTimestamp()
      });
      showToast("Account created!");
      showView("home", "#home", true);
    } catch (err) {
      showToast(err.message, "error");
    }
  });
  $("googleSignInBtn").addEventListener("click", async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast("Logged in with Google!");
      showView("home", "#home", true);
    } catch (err) {
      showToast(err.message, "error");
    }
  });
  $("microsoftSignInBtn").addEventListener("click", async () => {
    try {
      await signInWithPopup(auth, microsoftProvider);
      showToast("Logged in with Microsoft!");
      showView("home", "#home", true);
    } catch (err) {
      showToast(err.message, "error");
    }
  });
  $("forgotPasswordBtn").addEventListener("click", async () => {
    const email = $("loginEmail").value.trim();
    if (!email) return showToast("Enter your email first.", "error");
    try {
      await sendPasswordResetEmail(auth, email);
      showToast("Reset link sent!");
    } catch (err) {
      showToast(err.message, "error");
    }
  });

  $("settingsAccountForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!state.user) return;
    const username = normalizeUsername($("setUsername").value);
    if (username.length < 3) return showToast("Username must be at least 3 characters.", "error");
    try {
      if (await isUsernameTaken(username, state.user.uid)) {
        return showToast("Username already taken! Choose another.", "error");
      }
      const updates = {
        name: $("setName").value.trim(),
        username,
        avatar: $("setAvatarUrl").value.trim() || state.userDoc.avatar
      };
      await updateDoc(doc(db, "users", state.user.uid), updates);
      state.userDoc = { ...state.userDoc, ...updates };
      $("navUserAvatar").src = updates.avatar;
      $("myProfileAvatar").src = updates.avatar;
      $("myProfileName").textContent = updates.name;
      $("myProfileHandle").textContent = `@${updates.username}`;
      showToast("Profile updated!");
    } catch (err) {
      showToast(err.message, "error");
    }
  });

  // Upload Studio (File + External URL)
  $("userUploadFile").addEventListener("change", (e) => handleUploadFileSelect(e.target.files[0]));
  $("uExternalUrl")?.addEventListener("input", (e) => {
    const url = e.target.value.trim();
    if (url.startsWith("http")) {
      state.uploadFile = null;
      const img = new Image();
      img.onload = () => {
        state.uploadSpecs = {
          width: img.width,
          height: img.height,
          sizeText: "External URL",
          format: url.toLowerCase().includes(".webp") ? "WEBP" : "PNG"
        };
        $("uSpecRes").textContent = `${img.width} × ${img.height} px`;
        $("uSpecSize").textContent = "External";
        $("uSpecFmt").textContent = state.uploadSpecs.format;
      };
      img.src = url;
      $("userUploadPreview").src = url;
      $("userUploadPreview").classList.remove("hidden");
      $("userDropPlaceholder").classList.add("hidden");
    }
  });

  $("uTagInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const val = e.target.value.trim().replace(/^#/, "");
      if (val && !state.uploadTags.includes(val)) {
        state.uploadTags.push(val);
        renderUploadTags();
      }
      e.target.value = "";
    }
  });

  $("userUploadForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const externalUrl = $("uExternalUrl")?.value.trim();
    if (!state.uploadFile && !externalUrl) {
      return showToast("Please select a PNG image or paste an image URL.", "error");
    }
    const btn = $("uSubmitBtn");
    btn.disabled = true;
    try {
      const title = $("uTitle").value.trim();
      const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString().slice(-4);
      let imageUrl = externalUrl;
      if (state.uploadFile) {
        $("uUploadProgressWrap").classList.remove("hidden");
        imageUrl = await uploadToCloudinary(state.uploadFile, (pct) => {
          $("uUploadProgressBar").style.width = `${pct}%`;
          $("uUploadProgressText").textContent = `${pct}%`;
        });
      }
      const isAdmin = (state.user.email || "").toLowerCase() === ADMIN_EMAIL.toLowerCase();
      await addDoc(collection(db, "pngs"), {
        title,
        slug,
        category: $("uCategory").value,
        license: $("uLicense").value,
        tags: state.uploadTags,
        description: $("uDescription").value.trim(),
        imageUrl,
        width: state.uploadSpecs.width,
        height: state.uploadSpecs.height,
        resolution: `${state.uploadSpecs.width} × ${state.uploadSpecs.height} px`,
        fileSize: state.uploadFile ? state.uploadFile.size : 0,
        sizeText: state.uploadSpecs.sizeText || "External",
        format: state.uploadSpecs.format,
        status: isAdmin ? "approved" : "pending",
        downloads: 0,
        likes: 0,
        uploaderId: state.user.uid,
        uploaderName: state.userDoc.name,
        uploaderUsername: state.userDoc.username,
        uploaderAvatar: state.userDoc.avatar,
        uploaderVerified: isAdmin,
        createdAt: serverTimestamp()
      });
      showToast(isAdmin ? "PNG published live!" : "Submitted for admin approval!");
      $("userUploadForm").reset();
      state.uploadFile = null;
      state.uploadTags = [];
      renderUploadTags();
      $("userUploadPreview").classList.add("hidden");
      $("userDropPlaceholder").classList.remove("hidden");
      $("uUploadProgressWrap").classList.add("hidden");
      await loadPngs();
      showView("home", "#home", true);
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      btn.disabled = false;
    }
  });

  $("closeAnnouncementBtn")?.addEventListener("click", () => $("announcementBar").classList.add("hidden"));
}

initEvents();
loadSiteConfig();
loadCategories();
loadPngs();
