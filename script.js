import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  signInWithPopup, GoogleAuthProvider, OAuthProvider, sendPasswordResetEmail, signOut,
  updateProfile, updateEmail, updatePassword, reauthenticateWithCredential,
  EmailAuthProvider, deleteUser
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore, collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, deleteDoc,
  query, where, increment, arrayUnion, arrayRemove, serverTimestamp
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

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();
const microsoftProvider = new OAuthProvider("microsoft.com");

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
    title: "License Terms",
    body: `<p>PNGCrate assets are free for creators, gamers, and designers.</p><h3>Allowed</h3><p>You may use downloaded PNGs in YouTube thumbnails, videos, reels, streams, and personal designs.</p><h3>Not Allowed</h3><p>You may not resell or redistribute unmodified PNG packs as your own marketplace.</p>`
  }
};

async function uploadToCloudinary(file, onProgress) {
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
  user: null, userDoc: null, authReady: false, pngs: [],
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
const $ = (id) => document.getElementById(id);
const escapeHtml = (s = "") => String(s).replace(/[&<>"']/g, (m) => ({ "&": "&", "<": "<", ">": ">", '"': "", "": "" }[m]));
const normalizeUsername = (r = "") => r.trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
const formatBytes = (b) => (!b ? "0 KB" : b < 1048576 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(2)} MB`);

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

function applyTheme(pref = "light") {
  const resolved = pref === "system" ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : pref;
  document.documentElement.setAttribute("data-theme", resolved);
  document.querySelectorAll("[data-theme-choice]").forEach((b) => b.classList.toggle("active", b.dataset.themeChoice === pref));
}
window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
  if (state.user && (localStorage.getItem(`pngcrate-theme-${state.user.uid}`) || "light") === "system") applyTheme("system");
});

async function isUsernameTaken(username, excludeUid = null) {
  const clean = normalizeUsername(username);
  if (!clean) return true;
  const snap = await getDocs(query(collection(db, "users"), where("username", "==", clean)));
  return !snap.empty && snap.docs.some((d) => d.id !== excludeUid);
}

// ===== MOBILE DRAWER OPEN / CLOSE =====
function openMobileDrawer() {
  $("mobileDrawerBackdrop")?.classList.remove("hidden");
  requestAnimationFrame(() => {
    $("mobileDrawerBackdrop")?.classList.add("open");
    $("mobileDrawer")?.classList.add("open");
  });
}

function closeMobileDrawer() {
  $("mobileDrawerBackdrop")?.classList.remove("open");
  $("mobileDrawer")?.classList.remove("open");
  setTimeout(() => $("mobileDrawerBackdrop")?.classList.add("hidden"), 280);
}

function updateActiveNav(viewName) {
  document.querySelectorAll(".nav-link, .drawer-link").forEach((el) => {
    el.classList.toggle("active", el.dataset.nav === viewName);
  });
}

function showView(viewName, hashOverride = null, push = true) {
  document.querySelectorAll(".page-view").forEach((v) => v.classList.remove("active"));
  $(`view-${viewName}`)?.classList.add("active");
  updateActiveNav(viewName);
  if (hashOverride && window.location.hash !== hashOverride) window.history[push ? "pushState" : "replaceState"](null, "", hashOverride);
  window.scrollTo({ top: 0, behavior: "smooth" });
  $("profileDropdown")?.classList.add("hidden");
  closeMobileDrawer();
}

function openLegalPage(type) {
  const d = LEGAL_CONTENT[type] || LEGAL_CONTENT.terms;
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
  if (h.startsWith("uploader/")) return openUploaderPage(h.slice(9), null, false);
  if (h === "affiliate" || h === "contact") return showView(h, `#${h}`, false);
  if (h === "upload") return state.authReady && !state.user ? showView("auth", "#auth", false) : showView("upload", "#upload", false);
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

async function loadPngs() {
  try {
    const snap = await getDocs(collection(db, "pngs"));
    state.pngs = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      .filter((p) => p.status !== "pending" && p.status !== "rejected")
      .sort((a, b) => ((b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0)));
  } catch (e) { showToast("Could not load PNGs.", "error"); }
  renderHomeGrid();
  handleHashRoute();
}

function createPngCard(png) {
  const isSaved = (state.userDoc?.saved || []).includes(png.id);
  const card = document.createElement("article");
  card.className = "png-card";
  card.innerHTML = `<div class="png-card-stage"><img src="${escapeHtml(png.imageUrl)}" alt="${escapeHtml(png.title)}" loading="lazy" /><button type="button" class="card-save-btn ${isSaved ? "saved" : ""}"><i class="fa-${isSaved ? "solid" : "regular"} fa-bookmark"></i></button></div><div class="png-card-body"><h3 class="png-card-title">${escapeHtml(png.title)}</h3></div>`;
  card.querySelector(".card-save-btn").addEventListener("click", (e) => { e.stopPropagation(); toggleSavePng(png.id); });
  card.addEventListener("click", () => openDetailPage(png, true));
  return card;
}

function renderHomeGrid() {
  const q = state.searchQuery.trim().toLowerCase();
  const list = state.pngs.filter((p) => !q || (p.title || "").toLowerCase().includes(q) || (p.category || "").toLowerCase().includes(q) || (p.tags || []).some((t) => t.toLowerCase().includes(q)));
  const perPage = Number(state.siteConfig.perPage) || 20;
  const totalPages = Math.max(1, Math.ceil(list.length / perPage));
  if (state.currentPage > totalPages) state.currentPage = totalPages;
  const items = list.slice((state.currentPage - 1) * perPage, state.currentPage * perPage);
  $("pngGrid").innerHTML = "";
  $("homeEmptyState").classList.toggle("hidden", items.length > 0);
  items.forEach((p) => $("pngGrid").appendChild(createPngCard(p)));
  const bar = $("paginationBar");
  if (totalPages <= 1) return (bar.innerHTML = "");
  bar.innerHTML = Array.from({ length: totalPages }, (_, i) => `<button type="button" class="page-btn ${i + 1 === state.currentPage ? "active" : ""}" data-page="${i + 1}">${i + 1}</button>`).join("");
  bar.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { state.currentPage = Number(b.dataset.page); renderHomeGrid(); window.scrollTo({ top: 0, behavior: "smooth" }); }));
}

function openDetailPage(png, push = true) {
  state.activePng = png;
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

  // Uploader info + Verified Tick + Non-clickable Admin Profile
  const uploaderId = png.uploaderId || "admin";
  const isAdminUpload = png.uploaderVerified || (png.uploaderEmail || "").toLowerCase() === ADMIN_EMAIL.toLowerCase() || (png.uploaderUsername || "").toLowerCase() === "admin";
  $("detailUploaderAvatar").src = png.uploaderAvatar || `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(png.uploaderName || "A")}`;
  $("detailUploaderName").textContent = png.uploaderName || "PNGCrate Official";
  $("detailUploaderHandle").textContent = `@${png.uploaderUsername || "admin"}`;
  $("detailUploaderBadge").classList.toggle("hidden", !isAdminUpload);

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

// One like per account per PNG
async function toggleLikePng() {
  if (!state.user) { showToast("Please log in to like PNGs.", "error"); return showView("auth", "#auth", true); }
  const png = state.activePng;
  if (!png) return;
  const likes = state.userDoc?.likes || [];
  const alreadyLiked = likes.includes(png.id);
  try {
    await updateDoc(doc(db, "users", state.user.uid), {
      likes: alreadyLiked ? arrayRemove(png.id) : arrayUnion(png.id)
    });
    await updateDoc(doc(db, "pngs", png.id), {
      likes: increment(alreadyLiked ? -1 : 1)
    });
    state.userDoc.likes = alreadyLiked ? likes.filter((id) => id !== png.id) : [...likes, png.id];
    png.likes = Math.max(0, (png.likes || 0) + (alreadyLiked ? -1 : 1));
    updateDetailButtons();
    showToast(alreadyLiked ? "Like removed." : "Liked!");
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
  const items = state.pngs.filter((p) => (p.uploaderId || "admin") === uid);
  $("pubUploaderAvatar").src = fb?.uploaderAvatar || `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(uid)}`;
  $("pubUploaderName").textContent = fb?.uploaderName || "Creator";
  $("pubUploaderHandle").textContent = `@${fb?.uploaderUsername || "creator"}`;
  $("pubStatUploads").textContent = items.length;
  $("pubStatDownloads").textContent = items.reduce((s, p) => s + (p.downloads || 0), 0);
  $("pubTabCount").textContent = items.length;
  $("pubUploaderGrid").innerHTML = "";
  $("pubEmptyState").classList.toggle("hidden", items.length > 0);
  items.forEach((p) => $("pubUploaderGrid").appendChild(createPngCard(p)));
  showView("uploader", `#uploader/${uid}`, push);
}

function renderSavedGrid() {
  const items = state.pngs.filter((p) => (state.userDoc?.saved || []).includes(p.id));
  $("savedTabCount").textContent = items.length;
  $("savedPngGrid").innerHTML = "";
  $("savedEmptyState").classList.toggle("hidden", items.length > 0);
  items.forEach((p) => $("savedPngGrid").appendChild(createPngCard(p)));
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
  applyTheme(localStorage.getItem(`pngcrate-theme-${state.user.uid}`) || "light");
}

onAuthStateChanged(auth, async (user) => {
  state.authReady = true; state.user = user;
  if (user) {
    const snap = await getDoc(doc(db, "users", user.uid));
    state.userDoc = snap.exists() ? snap.data() : { uid: user.uid, name: user.displayName || "Creator", username: "creator", avatar: user.photoURL || `https://api.dicebear.com/9.x/initials/svg?seed=U`, saved: [], likes: [], following: [] };
    if (!snap.exists()) await setDoc(doc(db, "users", user.uid), state.userDoc);
    applyTheme(localStorage.getItem(`pngcrate-theme-${user.uid}`) || "light");
    $("loggedOutActions").classList.add("hidden"); $("loggedInActions").classList.remove("hidden");
    $("navUserAvatar").src = state.userDoc.avatar; $("myProfileAvatar").src = state.userDoc.avatar;
    $("myProfileName").textContent = state.userDoc.name; $("myProfileHandle").textContent = `@${state.userDoc.username}`;
    if (window.location.hash === "#auth") showView("home", "#home", false);
  } else {
    state.userDoc = null; applyTheme("light");
    $("loggedOutActions").classList.remove("hidden"); $("loggedInActions").classList.add("hidden");
  }
  renderHomeGrid();
});

function initEvents() {
  window.addEventListener("hashchange", handleHashRoute);
  $("brandLogo").addEventListener("click", (e) => { e.preventDefault(); showView("home", "#home", true); });

  // Mobile Menu Drawer events
  $("mobileMenuBtn")?.addEventListener("click", openMobileDrawer);
  $("closeDrawerBtn")?.addEventListener("click", closeMobileDrawer);
  $("mobileDrawerBackdrop")?.addEventListener("click", closeMobileDrawer);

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
  $("uploaderBackBtn").addEventListener("click", () => window.history.back());
  $("profileBackBtn").addEventListener("click", () => showView("home", "#home", true));
  $("settingsBackBtn").addEventListener("click", () => showView("home", "#home", true));
  $("legalBackBtn")?.addEventListener("click", () => showView("home", "#home", true));
  $("affiliateBackHomeBtn")?.addEventListener("click", () => showView("home", "#home", true));
  $("navSignInBtn").addEventListener("click", () => showView("auth", "#auth", true));

  document.querySelectorAll(".toggle-password-btn").forEach((b) => b.addEventListener("click", () => {
    const inp = $(b.dataset.target); const h = inp.type === "password";
    inp.type = h ? "text" : "password";
    b.innerHTML = h ? `<i class="fa-regular fa-eye-slash"></i>` : `<i class="fa-regular fa-eye"></i>`;
  }));

  // Settings Tabs (PC only — Mobile shows all sections vertically stacked)
  document.querySelectorAll(".settings-tab").forEach((tab) => tab.addEventListener("click", () => {
    document.querySelectorAll(".settings-tab").forEach((t) => t.classList.remove("active"));
    document.querySelectorAll(".settings-panel").forEach((p) => p.classList.add("hidden"));
    tab.classList.add("active"); $(`stab-${tab.dataset.stab}`)?.classList.remove("hidden");
  }));
  document.querySelectorAll("[data-theme-choice]").forEach((btn) => btn.addEventListener("click", () => {
    applyTheme(btn.dataset.themeChoice);
    if (state.user) localStorage.setItem(`pngcrate-theme-${state.user.uid}`, btn.dataset.themeChoice);
    showToast(`Theme: ${btn.dataset.themeChoice}`);
  }));

  // Profile Photo Crop & Remove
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

  // Account Save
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

  // 2-Step Delete Account & ZIP Download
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

  $("profileMenuBtn").addEventListener("click", (e) => { e.stopPropagation(); $("profileDropdown").classList.toggle("hidden"); });
  document.addEventListener("click", (e) => { if (!e.target.closest(".profile-dropdown-wrap")) $("profileDropdown").classList.add("hidden"); });
  $("profileDropdown").querySelectorAll("[data-nav]").forEach((btn) => btn.addEventListener("click", () => {
    if (btn.dataset.nav === "my-profile") renderSavedGrid();
    if (btn.dataset.nav === "settings") populateSettings();
    showView(btn.dataset.nav, `#${btn.dataset.nav}`, true);
  }));
  $("navLogoutBtn").addEventListener("click", async () => {
    if (await customConfirm("Logout", "Are you sure you want to logout?", "Logout")) { await signOut(auth); showToast("Logged out."); showView("home", "#home", true); }
  });

  // Search Bar (with X clear button toggle)
  const sInput = $("globalSearchInput");
  const sClear = $("globalSearchClear");
  sInput.addEventListener("input", () => {
    sClear.classList.toggle("hidden", !sInput.value);
    state.searchQuery = sInput.value;
    state.currentPage = 1;
    renderHomeGrid();
  });
  $("globalSearchBtn").addEventListener("click", () => { state.searchQuery = sInput.value; state.currentPage = 1; renderHomeGrid(); });
  sInput.addEventListener("keydown", (e) => { if (e.key === "Enter") { state.searchQuery = sInput.value; state.currentPage = 1; renderHomeGrid(); } });
  sClear.addEventListener("click", () => { sInput.value = ""; state.searchQuery = ""; sClear.classList.add("hidden"); renderHomeGrid(); });
  $("resetFiltersBtn")?.addEventListener("click", () => { sInput.value = ""; state.searchQuery = ""; sClear.classList.add("hidden"); renderHomeGrid(); });

  // Detail Actions (Like Button Wired!)
  $("detailLikeBtn").addEventListener("click", toggleLikePng);
  $("detailSaveBtn").addEventListener("click", () => state.activePng && toggleSavePng(state.activePng.id));
  $("detailCopyBtn").addEventListener("click", () => { if (state.activePng) { navigator.clipboard.writeText(`${location.origin}${location.pathname}#png/${state.activePng.slug || state.activePng.id}`); showToast("Link copied!"); } });
  $("detailDownloadBtn").addEventListener("click", () => state.activePng && window.open(state.activePng.imageUrl, "_blank"));
  document.querySelectorAll(".bg-toggle").forEach((btn) => btn.addEventListener("click", () => {
    document.querySelectorAll(".bg-toggle").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    $("detailPreviewBg").className = `detail-preview-stage ${btn.dataset.bg}`;
  }));

  // Auth
  $("switchToRegisterBtn").addEventListener("click", () => { $("loginForm").classList.add("hidden"); $("registerForm").classList.remove("hidden"); $("welcomeToLogin").classList.add("hidden"); $("welcomeToRegister").classList.remove("hidden"); });
  $("switchToLoginBtn").addEventListener("click", () => { $("loginForm").classList.remove("hidden"); $("registerForm").classList.add("hidden"); $("welcomeToLogin").classList.remove("hidden"); $("welcomeToRegister").classList.add("hidden"); });
  $("loginForm").addEventListener("submit", async (e) => { e.preventDefault(); try { await signInWithEmailAndPassword(auth, $("loginEmail").value.trim(), $("loginPassword").value); showToast("Welcome back!"); showView("home", "#home", true); } catch (err) { showToast(err.message, "error"); } });
  $("registerForm").addEventListener("submit", async (e) => { e.preventDefault(); try { const c = await createUserWithEmailAndPassword(auth, $("regEmail").value.trim(), $("regPassword").value); await setDoc(doc(db, "users", c.user.uid), { uid: c.user.uid, name: $("regName").value.trim(), username: normalizeUsername($("regUsername").value), avatar: `https://api.dicebear.com/9.x/initials/svg?seed=U`, saved: [], likes: [], following: [] }); showToast("Account created!"); showView("home", "#home", true); } catch (err) { showToast(err.message, "error"); } });
  $("googleSignInBtn").addEventListener("click", () => signInWithPopup(auth, googleProvider).then(() => showView("home", "#home", true)).catch((e) => showToast(e.message, "error")));
  $("microsoftSignInBtn").addEventListener("click", () => signInWithPopup(auth, microsoftProvider).then(() => showView("home", "#home", true)).catch((e) => showToast(e.message, "error")));

  // Upload
  $("userUploadFile").addEventListener("change", (e) => { const f = e.target.files[0]; if (!f) return; state.uploadFile = f; $("userUploadPreview").src = URL.createObjectURL(f); $("userUploadPreview").classList.remove("hidden"); $("userDropPlaceholder").classList.add("hidden"); });
  $("userUploadForm").addEventListener("submit", async (e) => {
    e.preventDefault(); const ext = $("uExternalUrl").value.trim(); if (!state.uploadFile && !ext) return showToast("Select PNG or URL.", "error");
    const url = state.uploadFile ? await uploadToCloudinary(state.uploadFile) : ext;
    await addDoc(collection(db, "pngs"), { title: $("uTitle").value.trim(), slug: $("uTitle").value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString().slice(-4), category: $("uCategory").value, license: $("uLicense").value, description: $("uDescription").value.trim(), imageUrl: url, fileSize: state.uploadFile ? state.uploadFile.size : 0, status: "approved", downloads: 0, likes: 0, uploaderId: state.user.uid, uploaderName: state.userDoc.name, uploaderUsername: state.userDoc.username, uploaderAvatar: state.userDoc.avatar, createdAt: serverTimestamp() });
    showToast("PNG published!"); await loadPngs(); showView("home", "#home", true);
  });
}

initEvents();
loadSiteConfig();
loadCategories();
loadPngs();
