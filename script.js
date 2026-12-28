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
  updateProfile,
  deleteUser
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
  deleteDoc,
  query,
  where,
  orderBy,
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

// Official Admin Email (Exact match with Firebase Auth User)
const ADMIN_EMAIL = "your-admin-email@gmail.com";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();
const microsoftProvider = new OAuthProvider("microsoft.com");

// ===== SECTION: CLOUDINARY UPLOAD HELPER =====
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
  pngs: [],
  categories: ["Minecraft", "Gaming", "Arrows", "Effects", "UI & Icons", "Templates"],
  siteConfig: {
    perPage: 12,
    allowUserUploads: true,
    maintenanceMode: false,
    maintenanceMessage: "PNGCrate is currently undergoing scheduled maintenance. Please check back soon.",
    cookieBannerEnabled: true,
    shortcutsEnabled: true,
    announcementEnabled: false,
    announcementText: "",
    copyright: "© 2026 PNGCrate – All Rights Reserved.",
    contactEmail: "info@pngcrate.com",
    socials: { youtube: "", instagram: "", facebook: "", x: "", pinterest: "" }
  },
  activeCategory: "all",
  activeSort: "newest",
  searchQuery: "",
  currentPage: 1,
  activePng: null,
  activeUploader: null,
  uploaderSearchQuery: "",
  savedSearchQuery: "",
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

function showToast(msg, type = "success") {
  const wrap = $("toastContainer");
  const el = document.createElement("div");
  el.className = `toast ${type === "error" ? "error" : ""}`;
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

function customConfirm(title, message, okText = "Confirm") {
  return new Promise((resolve) => {
    $("confirmModalTitle").textContent = title;
    $("confirmModalMessage").textContent = message;
    $("confirmOkBtn").textContent = okText;
    $("confirmModal").classList.remove("hidden");

    const cleanup = (val) => {
      $("confirmModal").classList.add("hidden");
      $("confirmOkBtn").onclick = null;
      $("confirmCancelBtn").onclick = null;
      resolve(val);
    };
    $("confirmOkBtn").onclick = () => cleanup(true);
    $("confirmCancelBtn").onclick = () => cleanup(false);
  });
}

function formatBytes(bytes) {
  if (!bytes) return "0 KB";
  const k = 1024;
  if (bytes < k * k) return `${(bytes / k).toFixed(1)} KB`;
  return `${(bytes / (k * k)).toFixed(2)} MB`;
}

// ===== SECTION: THEME MANAGEMENT (DEFAULT LIGHT, WORKS WITHOUT LOGIN) =====
function applyTheme(choice = "light") {
  let theme = choice;
  if (choice === "system") {
    theme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("pngcrate_theme", choice);

  const icon = $("headerThemeToggle")?.querySelector("i");
  if (icon) {
    icon.className = theme === "dark" ? "fa-regular fa-sun" : "fa-regular fa-moon";
  }

  document.querySelectorAll(".theme-option-card").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.themeChoice === choice);
  });
}

function initTheme() {
  const saved = localStorage.getItem("pngcrate_theme") || "light";
  applyTheme(saved);
}

// ===== SECTION: DYNAMIC SEO & JSON-LD SCHEMA =====
function updateSEO({ title, description, image, url, width, height, author }) {
  $("metaTitle").textContent = title;
  $("metaDesc").setAttribute("content", description);
  $("ogTitle").setAttribute("content", title);
  $("ogDesc").setAttribute("content", description);
  if (image) $("ogImage").setAttribute("content", image);

  const schema = image
    ? {
        "@context": "https://schema.org",
        "@type": "ImageObject",
        name: title,
        description,
        contentUrl: image,
        url: url || window.location.href,
        width: width || undefined,
        height: height || undefined,
        author: { "@type": "Person", name: author || "PNGCrate" },
        license: "https://creativecommons.org/licenses/by/4.0/"
      }
    : {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: "PNGCrate",
        url: window.location.origin + window.location.pathname
      };

  $("jsonLdSchema").textContent = JSON.stringify(schema);
}

// ===== SECTION: ROUTING & VIEWS =====
function showView(viewName, hashOverride) {
  document.querySelectorAll(".page-view").forEach((v) => v.classList.remove("active"));
  const target = $(`view-${viewName}`);
  if (target) target.classList.add("active");

  if (hashOverride) window.history.replaceState(null, "", hashOverride);
  window.scrollTo({ top: 0, behavior: "smooth" });
  $("profileDropdown")?.classList.add("hidden");
}

function handleHashRoute() {
  const hash = (window.location.hash || "#home").replace(/^#/, "");

  if (hash.startsWith("png/")) {
    const idOrSlug = hash.slice(4);
    const found = state.pngs.find((p) => p.id === idOrSlug || p.slug === idOrSlug);
    if (found) return openDetailPage(found);
  }
  if (hash.startsWith("uploader/")) {
    return openUploaderPage(hash.slice(9));
  }
  if (hash === "upload") {
    if (!state.user) {
      showToast("Please sign in to upload PNGs.", "error");
      return showView("auth", "#auth");
    }
    if (!state.siteConfig.allowUserUploads && state.user.email !== ADMIN_EMAIL) {
      showToast("User uploads are temporarily disabled by admin.", "error");
      return showView("home", "#home");
    }
    return showView("upload", "#upload");
  }
  if (hash === "my-profile") {
    if (!state.user) return showView("auth", "#auth");
    renderSavedGrid();
    return showView("my-profile", "#my-profile");
  }
  if (hash === "settings") {
    if (!state.user) return showView("auth", "#auth");
    populateSettings();
    return showView("settings", "#settings");
  }
  if (hash === "auth") return showView("auth", "#auth");

  updateSEO({
    title: "PNGCrate – Free Transparent PNGs for Creators & Gamers",
    description: "Download free high-quality transparent PNG images for Minecraft, gaming thumbnails, and edits."
  });
  showView("home", "#home");
}

// ===== SECTION: LOAD SITE CONFIG & DATA FROM FIRESTORE =====
async function loadSiteConfig() {
  try {
    const snap = await getDoc(doc(db, "settings", "siteConfig"));
    if (snap.exists()) {
      state.siteConfig = { ...state.siteConfig, ...snap.data() };
    }
  } catch (err) {
    console.warn("Site config fallback:", err.message);
  }

  const isAdmin = state.user && state.user.email === ADMIN_EMAIL;
  if (state.siteConfig.maintenanceMode && !isAdmin) {
    $("maintenanceMessage").textContent = state.siteConfig.maintenanceMessage;
    $("maintenanceOverlay").classList.remove("hidden");
  } else {
    $("maintenanceOverlay").classList.add("hidden");
  }

  if (state.siteConfig.announcementEnabled && state.siteConfig.announcementText) {
    $("announcementText").textContent = state.siteConfig.announcementText;
    $("announcementBar").classList.remove("hidden");
  }

  $("footerCopyright").textContent = state.siteConfig.copyright;
  $("footerContactEmail").textContent = state.siteConfig.contactEmail;
  $("footerContactEmail").href = `mailto:${state.siteConfig.contactEmail}`;
  renderFooterSocials();
  initCookieBanner();
}

function renderFooterSocials() {
  const icons = {
    facebook: "fa-brands fa-facebook",
    x: "fa-brands fa-x-twitter",
    pinterest: "fa-brands fa-pinterest",
    instagram: "fa-brands fa-instagram",
    youtube: "fa-brands fa-youtube"
  };
  const socials = state.siteConfig.socials || {};
  $("footerSocialLinks").innerHTML = Object.entries(icons)
    .filter(([key]) => socials[key])
    .map(([key, cls]) => `<a href="${escapeHtml(socials[key])}" target="_blank" rel="noopener noreferrer" aria-label="${key}"><i class="${cls}"></i></a>`)
    .join("");
}

async function loadCategories() {
  try {
    const snap = await getDocs(collection(db, "categories"));
    if (!snap.empty) {
      state.categories = snap.docs.map((d) => d.data().name).filter(Boolean);
    }
  } catch (err) {
    console.warn("Categories fallback:", err.message);
  }

  const bar = $("categoryChips");
  bar.innerHTML =
    `<button type="button" class="cat-chip ${state.activeCategory === "all" ? "active" : ""}" data-category="all">All PNGs</button>` +
    state.categories
      .map((cat) => `<button type="button" class="cat-chip ${state.activeCategory === cat ? "active" : ""}" data-category="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`)
      .join("");

  bar.querySelectorAll(".cat-chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.activeCategory = btn.dataset.category;
      state.currentPage = 1;
      bar.querySelectorAll(".cat-chip").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderHomeGrid();
    });
  });

  $("uCategory").innerHTML = state.categories
    .map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`)
    .join("");
}

async function loadPngs() {
  try {
    const q = query(
      collection(db, "pngs"),
      where("status", "==", "approved"),
      orderBy("createdAt", "desc")
    );
    const snap = await getDocs(q);
    state.pngs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (err) {
    try {
      const snap = await getDocs(collection(db, "pngs"));
      state.pngs = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((p) => p.status !== "pending" && p.status !== "rejected");
    } catch (e) {
      console.error("Failed to load PNGs:", e);
    }
  }
  renderHomeGrid();
  handleHashRoute();
}

// ===== SECTION: PNG CARD RENDERER =====
function createPngCard(png) {
  const savedList = state.userDoc?.saved || [];
  const likedList = state.userDoc?.likes || [];
  const isSaved = savedList.includes(png.id);
  const isLiked = likedList.includes(png.id);

  const card = document.createElement("article");
  card.className = "png-card";
  card.innerHTML = `
    <div class="png-card-stage">
      <img src="${escapeHtml(png.imageUrl)}" alt="${escapeHtml(png.title)} transparent PNG" loading="lazy" />
      <button type="button" class="card-save-btn ${isSaved ? "saved" : ""}" title="${isSaved ? "Saved" : "Save PNG"}">
        <i class="fa-${isSaved ? "solid" : "regular"} fa-bookmark"></i>
      </button>
    </div>
    <div class="png-card-body">
      <h3 class="png-card-title">${escapeHtml(png.title)}</h3>
      <div class="png-card-footer">
        <span class="card-like-count ${isLiked ? "liked" : ""}">
          <i class="fa-${isLiked ? "solid" : "regular"} fa-heart"></i> ${png.likes || 0}
        </span>
        <span class="card-format-badge">PNG</span>
      </div>
    </div>
  `;

  card.querySelector(".card-save-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    toggleSavePng(png.id);
  });

  card.addEventListener("click", () => {
    openDetailPage(png);
  });
  return card;
}

function getFilteredPngs() {
  let list = [...state.pngs];
  if (state.activeCategory !== "all") {
    list = list.filter((p) => (p.category || "").toLowerCase() === state.activeCategory.toLowerCase());
  }
  if (state.searchQuery.trim()) {
    const q = state.searchQuery.trim().toLowerCase();
    list = list.filter((p) =>
      (p.title || "").toLowerCase().includes(q) ||
      (p.description || "").toLowerCase().includes(q) ||
      (p.tags || []).some((t) => t.toLowerCase().includes(q))
    );
  }
  if (state.activeSort === "popular") list.sort((a, b) => (b.downloads || 0) - (a.downloads || 0));
  if (state.activeSort === "liked") list.sort((a, b) => (b.likes || 0) - (a.likes || 0));
  return list;
}

function renderHomeGrid() {
  const list = getFilteredPngs();
  const perPage = Number(state.siteConfig.perPage) || 12;
  const totalPages = Math.max(1, Math.ceil(list.length / perPage));
  if (state.currentPage > totalPages) state.currentPage = totalPages;

  const start = (state.currentPage - 1) * perPage;
  const pageItems = list.slice(start, start + perPage);

  $("gridHeading").textContent = state.searchQuery
    ? `Results for "${state.searchQuery}"`
    : state.activeCategory === "all"
      ? "Latest Transparent PNGs"
      : `${state.activeCategory} PNGs`;
  $("gridCountText").textContent = `${list.length} PNGs`;

  const grid = $("pngGrid");
  grid.innerHTML = "";
  if (!pageItems.length) {
    $("homeEmptyState").classList.remove("hidden");
  } else {
    $("homeEmptyState").classList.add("hidden");
    pageItems.forEach((p) => grid.appendChild(createPngCard(p)));
  }

  renderPagination(totalPages);
}

function renderPagination(totalPages) {
  const bar = $("paginationBar");
  if (totalPages <= 1) {
    bar.innerHTML = "";
    return;
  }
  let html = "";
  for (let i = 1; i <= totalPages; i++) {
    html += `<button type="button" class="page-btn ${i === state.currentPage ? "active" : ""}" data-page="${i}">${i}</button>`;
  }
  if (state.currentPage < totalPages) {
    html += `<button type="button" class="page-btn page-next-btn" data-page="${state.currentPage + 1}" aria-label="Next page"><i class="fa-solid fa-arrow-right"></i></button>`;
  }
  bar.innerHTML = html;
  bar.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.currentPage = Number(btn.dataset.page);
      renderHomeGrid();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });
}

// ===== SECTION: DEDICATED PNG DETAIL PAGE =====
function openDetailPage(png) {
  state.activePng = png;
  $("detailImage").src = png.imageUrl;
  $("detailImage").alt = `${png.title} transparent PNG`;
  $("detailTitle").textContent = png.title;
  $("detailDescription").textContent = png.description || `Download ${png.title} with a transparent background for Minecraft thumbnails, edits, and design projects.`;

  $("detailTags").innerHTML = (png.tags || [])
    .map((t) => `<button type="button" class="tag-pill" data-tag="${escapeHtml(t)}">#${escapeHtml(t)}</button>`)
    .join("");
  $("detailTags").querySelectorAll(".tag-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.searchQuery = btn.dataset.tag;
      $("globalSearchInput").value = btn.dataset.tag;
      $("globalSearchClear").classList.remove("hidden");
      state.currentPage = 1;
      renderHomeGrid();
      showView("home", "#home");
    });
  });

  $("detailResolution").textContent = png.resolution || `${png.width || 0} × ${png.height || 0} px`;
  $("detailSize").textContent = png.sizeText || formatBytes(png.fileSize || 0);
  $("detailFormat").textContent = png.format || "PNG";
  $("detailCategory").textContent = png.category || "General";
  $("detailDownloads").textContent = png.downloads || 0;
  $("detailLicense").textContent = png.license || "Free for Creators";

  updateDetailButtons();

  const isVerified = png.uploaderVerified || png.uploaderEmail === ADMIN_EMAIL;
  $("detailUploaderAvatar").src = png.uploaderAvatar || `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(png.uploaderName || "A")}`;
  $("detailUploaderName").textContent = png.uploaderName || "PNGCrate Official";
  $("detailUploaderHandle").textContent = `@${png.uploaderUsername || "admin"}`;
  $("detailUploaderBadge").classList.toggle("hidden", !isVerified);

  $("detailUploaderCard").onclick = () => {
    openUploaderPage(png.uploaderId || "admin", png);
  };

  const rel = state.pngs
    .filter((p) => p.id !== png.id && p.category === png.category)
    .slice(0, 4);
  const relGrid = $("relatedPngGrid");
  relGrid.innerHTML = "";
  rel.forEach((p) => relGrid.appendChild(createPngCard(p)));

  updateSEO({
    title: `${png.title} (Transparent Background) – Free Download | PNGCrate`,
    description: $("detailDescription").textContent,
    image: png.imageUrl,
    url: `${window.location.origin}${window.location.pathname}#png/${png.slug || png.id}`,
    width: png.width,
    height: png.height,
    author: png.uploaderName
  });

  showView("detail", `#png/${png.slug || png.id}`);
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

async function toggleSavePng(pngId) {
  if (!state.user) {
    showToast("Sign in to save PNGs!", "error");
    return showView("auth", "#auth");
  }
  const refDoc = doc(db, "users", state.user.uid);
  const saved = state.userDoc?.saved || [];
  const exists = saved.includes(pngId);
  try {
    await updateDoc(refDoc, {
      saved: exists ? arrayRemove(pngId) : arrayUnion(pngId)
    });
    state.userDoc.saved = exists ? saved.filter((id) => id !== pngId) : [...saved, pngId];
    showToast(exists ? "Removed from saved." : "Saved to your profile!");
    renderHomeGrid();
    updateDetailButtons();
  } catch (err) {
    showToast("Could not update saved list.", "error");
  }
}

async function toggleLikePng() {
  if (!state.user) {
    showToast("Sign in to like PNGs!", "error");
    return showView("auth", "#auth");
  }
  const png = state.activePng;
  if (!png) return;
  const likes = state.userDoc?.likes || [];
  const exists = likes.includes(png.id);
  try {
    await updateDoc(doc(db, "users", state.user.uid), {
      likes: exists ? arrayRemove(png.id) : arrayUnion(png.id)
    });
    await updateDoc(doc(db, "pngs", png.id), {
      likes: increment(exists ? -1 : 1)
    });
    state.userDoc.likes = exists ? likes.filter((id) => id !== png.id) : [...likes, png.id];
    png.likes = Math.max(0, (png.likes || 0) + (exists ? -1 : 1));
    updateDetailButtons();
    renderHomeGrid();
  } catch (err) {
    showToast("Could not update like.", "error");
  }
}

async function downloadCurrentPng() {
  const png = state.activePng;
  if (!png) return;
  try {
    const res = await fetch(png.imageUrl);
    const blob = await res.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${png.slug || png.title.toLowerCase().replace(/\s+/g, "-")}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(a.href);

    await updateDoc(doc(db, "pngs", png.id), { downloads: increment(1) }).catch(() => {});
    png.downloads = (png.downloads || 0) + 1;
    $("detailDownloads").textContent = png.downloads;
    showToast("Download started!");
  } catch (err) {
    window.open(png.imageUrl, "_blank");
  }
}

// ===== SECTION: PUBLIC UPLOADER PROFILE PAGE =====
async function openUploaderPage(uid, fallbackPng = null) {
  let profile = {
    uid,
    name: fallbackPng?.uploaderName || "Creator",
    username: fallbackPng?.uploaderUsername || "creator",
    avatar: fallbackPng?.uploaderAvatar || `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(uid)}`,
    verified: fallbackPng?.uploaderVerified || fallbackPng?.uploaderEmail === ADMIN_EMAIL,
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
        verified: d.verified || d.email === ADMIN_EMAIL,
        followers: d.followersCount || 0
      };
    }
  } catch (err) {}

  state.activeUploader = profile;
  state.uploaderSearchQuery = "";
  $("uploaderSearchInput").value = "";
  $("uploaderSearchClear").classList.add("hidden");

  $("pubUploaderAvatar").src = profile.avatar;
  $("pubUploaderName").textContent = profile.name;
  $("pubUploaderHandle").textContent = `@${profile.username}`;
  $("pubUploaderBadge").classList.toggle("hidden", !profile.verified);

  const uploads = state.pngs.filter((p) => (p.uploaderId || "admin") === uid);
  const totalDownloads = uploads.reduce((sum, p) => sum + (p.downloads || 0), 0);

  $("pubStatUploads").textContent = uploads.length;
  $("pubStatDownloads").textContent = totalDownloads;
  $("pubStatFollowers").textContent = profile.followers;

  const isFollowing = (state.userDoc?.following || []).includes(uid);
  $("pubFollowBtn").classList.toggle("following", isFollowing);
  $("pubFollowBtn").querySelector("span").textContent = isFollowing ? "Following" : "Follow";

  renderUploaderGrid();
  showView("uploader", `#uploader/${uid}`);
}

function renderUploaderGrid() {
  if (!state.activeUploader) return;
  const uid = state.activeUploader.uid;
  let items = state.pngs.filter((p) => (p.uploaderId || "admin") === uid);
  if (state.uploaderSearchQuery.trim()) {
    const q = state.uploaderSearchQuery.trim().toLowerCase();
    items = items.filter((p) => (p.title || "").toLowerCase().includes(q) || (p.tags || []).some((t) => t.toLowerCase().includes(q)));
  }

  $("pubTabCount").textContent = items.length;
  const grid = $("pubUploaderGrid");
  grid.innerHTML = "";
  if (!items.length) {
    $("pubEmptyState").classList.remove("hidden");
  } else {
    $("pubEmptyState").classList.add("hidden");
    items.forEach((p) => grid.appendChild(createPngCard(p)));
  }
}

// ===== SECTION: SAVED PNGs GRID =====
function renderSavedGrid() {
  const savedIds = state.userDoc?.saved || [];
  let items = state.pngs.filter((p) => savedIds.includes(p.id));
  if (state.savedSearchQuery.trim()) {
    const q = state.savedSearchQuery.trim().toLowerCase();
    items = items.filter((p) => (p.title || "").toLowerCase().includes(q));
  }
  $("savedTabCount").textContent = items.length;
  const grid = $("savedPngGrid");
  grid.innerHTML = "";
  if (!items.length) {
    $("savedEmptyState").classList.remove("hidden");
  } else {
    $("savedEmptyState").classList.add("hidden");
    items.forEach((p) => grid.appendChild(createPngCard(p)));
  }
}

// ===== SECTION: SMART SEARCH BAR SUGGESTIONS =====
function wireSearchBar(inputId, clearId, submitId, suggId, onSearch, getPool) {
  const input = $(inputId);
  const clear = $(clearId);
  const submit = $(submitId);
  const sugg = $(suggId);

  const showSuggestions = () => {
    const q = input.value.trim().toLowerCase();
    if (!q) {
      sugg.classList.add("hidden");
      return;
    }
    const pool = getPool();
    const matches = [];
    const seen = new Set();
    for (const p of pool) {
      if ((p.title || "").toLowerCase().includes(q) && !seen.has(p.title)) {
        seen.add(p.title);
        matches.push(p.title);
      }
      if (matches.length >= 6) break;
    }
    if (!matches.length) {
      sugg.classList.add("hidden");
      return;
    }
    sugg.innerHTML = matches
      .map((m) => `
        <li class="suggestion-item">
          <span class="suggestion-text"><i class="fa-solid fa-magnifying-glass"></i> ${escapeHtml(m)}</span>
          <button type="button" class="suggestion-fill-btn" title="Fill search bar" data-fill="${escapeHtml(m)}">
            <i class="fa-solid fa-arrow-up-left"></i>
          </button>
        </li>
      `).join("");
    sugg.classList.remove("hidden");

    sugg.querySelectorAll(".suggestion-text").forEach((el, idx) => {
      el.addEventListener("click", () => {
        input.value = matches[idx];
        clear.classList.remove("hidden");
        sugg.classList.add("hidden");
        onSearch(matches[idx]);
      });
    });
    sugg.querySelectorAll(".suggestion-fill-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        input.value = btn.dataset.fill;
        clear.classList.remove("hidden");
        input.focus();
        showSuggestions();
      });
    });
  };

  input.addEventListener("input", () => {
    clear.classList.toggle("hidden", !input.value);
    showSuggestions();
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      sugg.classList.add("hidden");
      onSearch(input.value);
    }
  });
  clear.addEventListener("click", () => {
    input.value = "";
    clear.classList.add("hidden");
    sugg.classList.add("hidden");
    onSearch("");
    input.focus();
  });
  submit.addEventListener("click", () => {
    sugg.classList.add("hidden");
    onSearch(input.value);
  });
}

// ===== SECTION: AUTHENTICATION =====
onAuthStateChanged(auth, async (user) => {
  state.user = user;
  if (user) {
    const uRef = doc(db, "users", user.uid);
    const snap = await getDoc(uRef);
    if (snap.exists()) {
      state.userDoc = snap.data();
    } else {
      state.userDoc = {
        uid: user.uid,
        name: user.displayName || "Creator",
        username: (user.email || "user").split("@")[0],
        email: user.email,
        avatar: user.photoURL || `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(user.displayName || "U")}`,
        saved: [],
        likes: [],
        following: [],
        followersCount: 0,
        verified: user.email === ADMIN_EMAIL
      };
      await setDoc(uRef, state.userDoc);
    }

    $("loggedOutActions").classList.add("hidden");
    $("loggedInActions").classList.remove("hidden");
    $("navUserAvatar").src = state.userDoc.avatar;
    $("dropUserName").textContent = state.userDoc.name;
    $("dropUserHandle").textContent = `@${state.userDoc.username}`;
    $("myProfileAvatar").src = state.userDoc.avatar;
    $("myProfileName").textContent = state.userDoc.name;
    $("myProfileHandle").textContent = `@${state.userDoc.username}`;
  } else {
    state.userDoc = null;
    $("loggedOutActions").classList.remove("hidden");
    $("loggedInActions").classList.add("hidden");
  }
  renderHomeGrid();
});

function populateSettings() {
  if (!state.userDoc) return;
  $("settingsCurrentEmail").textContent = state.user.email;
  $("setName").value = state.userDoc.name || "";
  $("setUsername").value = state.userDoc.username || "";
  $("setAvatarUrl").value = state.userDoc.avatar || "";
}

// ===== SECTION: USER UPLOAD STUDIO =====
function handleUploadFileSelect(file) {
  if (!file) return;
  state.uploadFile = file;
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

// ===== SECTION: COOKIE CONSENT TRACKER =====
function initCookieBanner() {
  if (!state.siteConfig.cookieBannerEnabled) return;
  const choice = localStorage.getItem("pngcrate_cookie_consent");
  if (!choice) $("cookieBanner").classList.remove("hidden");
}

async function recordCookieConsent(accepted) {
  localStorage.setItem("pngcrate_cookie_consent", accepted ? "accepted" : "rejected");
  $("cookieBanner").classList.add("hidden");
  try {
    await setDoc(doc(db, "analytics", "cookies"), {
      accepted: increment(accepted ? 1 : 0),
      rejected: increment(accepted ? 0 : 1)
    }, { merge: true });
  } catch (err) {}
}

// ===== SECTION: EVENT LISTENERS & KEYBOARD SHORTCUTS =====
function initEvents() {
  $("brandLogo").addEventListener("click", (e) => {
    e.preventDefault();
    window.location.reload();
  });

  // Always-visible Header Theme Toggle (works without login)
  $("headerThemeToggle").addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
  });

  // Single Sign In button -> opens curved Login / Register view
  $("navSignInBtn").addEventListener("click", () => {
    $("loginForm").classList.remove("hidden");
    $("registerForm").classList.add("hidden");
    $("welcomeToLogin").classList.remove("hidden");
    $("welcomeToRegister").classList.add("hidden");
    showView("auth", "#auth");
  });

  $("navUploadBtn").addEventListener("click", () => showView("upload", "#upload"));

  // Profile Dropdown
  $("profileMenuBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    $("profileDropdown").classList.toggle("hidden");
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".profile-dropdown-wrap")) $("profileDropdown").classList.add("hidden");
    if (!e.target.closest(".search-wrapper")) {
      document.querySelectorAll(".search-suggestions").forEach((el) => el.classList.add("hidden"));
    }
  });
  document.querySelectorAll("[data-nav]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.nav;
      if (target === "my-profile") renderSavedGrid();
      if (target === "settings") populateSettings();
      showView(target, `#${target}`);
    });
  });
  $("dropThemeToggleBtn").addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
  });
  $("dropShortcutsBtn").addEventListener("click", () => {
    $("profileDropdown").classList.add("hidden");
    $("shortcutsModal").classList.remove("hidden");
  });
  $("navLogoutBtn").addEventListener("click", async () => {
    const ok = await customConfirm("Log Out", "Are you sure you want to log out of PNGCrate?", "Log Out");
    if (ok) {
      await signOut(auth);
      showToast("Logged out successfully.");
      showView("home", "#home");
    }
  });

  // Search Bars
  wireSearchBar("globalSearchInput", "globalSearchClear", "globalSearchBtn", "globalSearchSuggestions", (q) => {
    state.searchQuery = q;
    state.currentPage = 1;
    renderHomeGrid();
    showView("home", "#home");
  }, () => state.pngs);

  wireSearchBar("uploaderSearchInput", "uploaderSearchClear", "uploaderSearchBtn", "uploaderSearchSuggestions", (q) => {
    state.uploaderSearchQuery = q;
    renderUploaderGrid();
  }, () => state.pngs.filter((p) => (p.uploaderId || "admin") === state.activeUploader?.uid));

  wireSearchBar("savedSearchInput", "savedSearchClear", "savedSearchBtn", "savedSearchSuggestions", (q) => {
    state.savedSearchQuery = q;
    renderSavedGrid();
  }, () => state.pngs.filter((p) => (state.userDoc?.saved || []).includes(p.id)));

  $("gridSortSelect").addEventListener("change", (e) => {
    state.activeSort = e.target.value;
    renderHomeGrid();
  });
  $("resetFiltersBtn").addEventListener("click", () => {
    state.searchQuery = "";
    state.activeCategory = "all";
    $("globalSearchInput").value = "";
    $("globalSearchClear").classList.add("hidden");
    renderHomeGrid();
  });

  // Detail Page Actions
  $("detailBackBtn").addEventListener("click", () => showView("home", "#home"));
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
    try {
      await navigator.clipboard.writeText(state.activePng.imageUrl);
      showToast("PNG link copied to clipboard!");
    } catch (e) {
      showToast("Failed to copy link.", "error");
    }
  });

  // Uploader Follow & Share
  $("pubFollowBtn").addEventListener("click", async () => {
    if (!state.user) {
      showToast("Sign in to follow creators!", "error");
      return showView("auth", "#auth");
    }
    const uid = state.activeUploader?.uid;
    if (!uid) return;
    const list = state.userDoc?.following || [];
    const exists = list.includes(uid);
    try {
      await updateDoc(doc(db, "users", state.user.uid), {
        following: exists ? arrayRemove(uid) : arrayUnion(uid)
      });
      state.userDoc.following = exists ? list.filter((i) => i !== uid) : [...list, uid];
      state.activeUploader.followers = Math.max(0, (state.activeUploader.followers || 0) + (exists ? -1 : 1));
      $("pubStatFollowers").textContent = state.activeUploader.followers;
      $("pubFollowBtn").classList.toggle("following", !exists);
      $("pubFollowBtn").querySelector("span").textContent = !exists ? "Following" : "Follow";
      await updateDoc(doc(db, "users", uid), { followersCount: increment(exists ? -1 : 1) }).catch(() => {});
    } catch (e) {}
  });
  $("pubShareBtn").addEventListener("click", async () => {
    await navigator.clipboard.writeText(window.location.href).catch(() => {});
    showToast("Profile link copied!");
  });

  // Auth Switch & Submit (Email + Google + Microsoft)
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
      showView("home", "#home");
    } catch (err) {
      showToast(err.message, "error");
    }
  });
  $("registerForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const cred = await createUserWithEmailAndPassword(auth, $("regEmail").value.trim(), $("regPassword").value);
      const name = $("regName").value.trim();
      const username = $("regUsername").value.trim().toLowerCase().replace(/\s+/g, "");
      await updateProfile(cred.user, { displayName: name });
      await setDoc(doc(db, "users", cred.user.uid), {
        uid: cred.user.uid,
        name,
        username,
        email: cred.user.email,
        avatar: `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(name)}`,
        saved: [],
        likes: [],
        following: [],
        followersCount: 0,
        verified: cred.user.email === ADMIN_EMAIL,
        createdAt: serverTimestamp()
      });
      showToast("Account created!");
      showView("home", "#home");
    } catch (err) {
      showToast(err.message, "error");
    }
  });
  $("googleSignInBtn").addEventListener("click", async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast("Signed in with Google!");
      showView("home", "#home");
    } catch (err) {
      showToast(err.message, "error");
    }
  });
  $("microsoftSignInBtn").addEventListener("click", async () => {
    try {
      await signInWithPopup(auth, microsoftProvider);
      showToast("Signed in with Microsoft!");
      showView("home", "#home");
    } catch (err) {
      showToast(err.message, "error");
    }
  });
  $("forgotPasswordBtn").addEventListener("click", async () => {
    const email = $("loginEmail").value.trim();
    if (!email) return showToast("Enter your email first.", "error");
    try {
      await sendPasswordResetEmail(auth, email);
      showToast("Password reset link sent to your email!");
    } catch (err) {
      showToast(err.message, "error");
    }
  });

  // Upload Studio (Cloudinary)
  $("userUploadFile").addEventListener("change", (e) => handleUploadFileSelect(e.target.files[0]));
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
    if (!state.uploadFile) return showToast("Please select a PNG image.", "error");
    const btn = $("uSubmitBtn");
    btn.disabled = true;
    $("uUploadProgressWrap").classList.remove("hidden");

    try {
      const title = $("uTitle").value.trim();
      const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + Date.now().toString().slice(-4);
      const imageUrl = await uploadToCloudinary(state.uploadFile, (pct) => {
        $("uUploadProgressBar").style.width = `${pct}%`;
        $("uUploadProgressText").textContent = `${pct}%`;
      });
      const isAdmin = state.user.email === ADMIN_EMAIL;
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
        fileSize: state.uploadFile.size,
        sizeText: state.uploadSpecs.sizeText,
        format: state.uploadSpecs.format,
        status: isAdmin ? "approved" : "pending",
        downloads: 0,
        likes: 0,
        uploaderId: state.user.uid,
        uploaderName: state.userDoc.name,
        uploaderUsername: state.userDoc.username,
        uploaderEmail: state.user.email,
        uploaderAvatar: state.userDoc.avatar,
        uploaderVerified: isAdmin,
        createdAt: serverTimestamp()
      });
      showToast(isAdmin ? "PNG published live!" : "Submitted for admin approval!");
      $("userUploadForm").reset();
      state.uploadTags = [];
      state.uploadFile = null;
      renderUploadTags();
      $("userUploadPreview").classList.add("hidden");
      $("userDropPlaceholder").classList.remove("hidden");
      $("uUploadProgressWrap").classList.add("hidden");
      await loadPngs();
      showView("home", "#home");
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      btn.disabled = false;
    }
  });

  // Settings Sidebar (PC)
  document.querySelectorAll(".settings-nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".settings-nav-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".settings-panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      $(`settings-${btn.dataset.settingsTab}`).classList.add("active");
    });
  });
  document.querySelectorAll(".theme-option-card").forEach((btn) => {
    btn.addEventListener("click", () => applyTheme(btn.dataset.themeChoice));
  });
  $("settingsAccountForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!state.user) return;
    try {
      const updates = {
        name: $("setName").value.trim(),
        username: $("setUsername").value.trim().toLowerCase().replace(/\s+/g, ""),
        avatar: $("setAvatarUrl").value.trim() || state.userDoc.avatar
      };
      await updateDoc(doc(db, "users", state.user.uid), updates);
      state.userDoc = { ...state.userDoc, ...updates };
      $("navUserAvatar").src = updates.avatar;
      $("dropUserName").textContent = updates.name;
      $("dropUserHandle").textContent = `@${updates.username}`;
      showToast("Profile updated!");
    } catch (err) {
      showToast(err.message, "error");
    }
  });
  $("clearSavedBtn").addEventListener("click", async () => {
    const ok = await customConfirm("Clear Saved PNGs", "Remove all PNGs from your saved list permanently?", "Clear All");
    if (ok && state.user) {
      await updateDoc(doc(db, "users", state.user.uid), { saved: [] });
      state.userDoc.saved = [];
      renderSavedGrid();
      showToast("Saved PNGs cleared.");
    }
  });
  $("deleteAccountBtn").addEventListener("click", async () => {
    const ok = await customConfirm("Delete Account", "This will permanently delete your PNGCrate account. Continue?", "Delete");
    if (ok && state.user) {
      try {
        await deleteDoc(doc(db, "users", state.user.uid));
        await deleteUser(state.user);
        showToast("Account deleted.");
        showView("home", "#home");
      } catch (err) {
        showToast("Please sign in again before deleting your account.", "error");
      }
    }
  });

  // Cookie, Announcement, Scroll-to-Top, Shortcuts
  $("cookieAcceptBtn").addEventListener("click", () => recordCookieConsent(true));
  $("cookieRejectBtn").addEventListener("click", () => recordCookieConsent(false));
  $("closeAnnouncementBtn").addEventListener("click", () => $("announcementBar").classList.add("hidden"));
  $("closeShortcutsBtn").addEventListener("click", () => $("shortcutsModal").classList.add("hidden"));
  $("footerShortcutsLink").addEventListener("click", (e) => {
    e.preventDefault();
    $("shortcutsModal").classList.remove("hidden");
  });

  window.addEventListener("scroll", () => {
    $("scrollTopBtn").classList.toggle("hidden", window.scrollY < 320);
  });
  $("scrollTopBtn").addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  // Keyboard Shortcuts
  document.addEventListener("keydown", (e) => {
    if (!state.siteConfig.shortcutsEnabled) return;
    if (["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) {
      if (e.key === "Escape") {
        e.target.blur();
        document.querySelectorAll(".search-suggestions").forEach((el) => el.classList.add("hidden"));
      }
      return;
    }
    if (e.key === "/") {
      e.preventDefault();
      $("globalSearchInput").focus();
    } else if (e.key === "Escape") {
      $("shortcutsModal").classList.add("hidden");
      $("confirmModal").classList.add("hidden");
      $("profileDropdown").classList.add("hidden");
    } else if (e.key.toLowerCase() === "d") {
      applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
    } else if (e.key.toLowerCase() === "h") {
      showView("home", "#home");
    } else if (e.key.toLowerCase() === "t") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (e.key.toLowerCase() === "u" && state.user) {
      showView("upload", "#upload");
    } else if (e.key === "?") {
      $("shortcutsModal").classList.remove("hidden");
    }
  });
}

// ===== SECTION: APP BOOT =====
initTheme();
initEvents();
loadSiteConfig();
loadCategories();
loadPngs();