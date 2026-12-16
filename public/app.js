import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./config.js";

const YEARS = ["First Year", "Second Year", "Third Year", "Fourth Year"];
const MAX_FILE_SIZE = 15 * 1024 * 1024;
const MAX_FILES = 20;
const BUCKET = "college-photos";
const MIME_EXTENSIONS = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
  "image/webp": "webp",
};

const accountToggle = document.querySelector("#account-toggle");
const accountPanel = document.querySelector("#account-panel");
const loginForm = document.querySelector("#login-form");
const signoutButton = document.querySelector("#signout-button");
const accountStatus = document.querySelector("#account-status");
const accountHeading = document.querySelector("#account-heading");
const gallerySection = document.querySelector("#gallery-section");
const uploadPanel = document.querySelector("#upload-panel");
const uploadForm = document.querySelector("#upload-form");
const uploadStatus = document.querySelector("#upload-status");
const galleryStatus = document.querySelector("#gallery-status");
const gallery = document.querySelector("#gallery");
const yearTabs = document.querySelector("#year-tabs");
const photoCount = document.querySelector("#photo-count");

let supabase;
let currentUser = null;
let isAdmin = false;
let selectedYear = YEARS[0];

function setStatus(element, message, isError = false) {
  element.textContent = message;
  element.classList.toggle("is-error", isError);
}

function renderYearTabs() {
  yearTabs.replaceChildren();

  for (const year of YEARS) {
    const button = document.createElement("button");
    button.className = "year-tab";
    button.type = "button";
    button.textContent = year;
    button.setAttribute("aria-pressed", String(year === selectedYear));
    button.addEventListener("click", () => {
      selectedYear = year;
      renderYearTabs();
      if (supabase) {
        refreshGallery();
      }
    });
    yearTabs.append(button);
  }
}

function renderAccount() {
  const signedIn = currentUser !== null;
  accountPanel.hidden = signedIn;
  gallerySection.hidden = !signedIn;
  uploadPanel.hidden = !signedIn;
  loginForm.hidden = signedIn;
  signoutButton.hidden = !signedIn;
  accountToggle.textContent = signedIn ? (isAdmin ? "Admin account" : "Account") : "Sign in";
  accountHeading.textContent = signedIn
    ? (isAdmin ? "Admin account" : "You're signed in")
    : "Sign in to our albums";
}

async function checkAdminStatus() {
  if (!currentUser) {
    isAdmin = false;
    return true;
  }

  const { data, error } = await supabase
    .from("photo_admins")
    .select("user_id")
    .eq("user_id", currentUser.id)
    .maybeSingle();

  if (error) {
    isAdmin = false;
    setStatus(accountStatus, `Couldn't check admin permissions: ${error.message}`, true);
    return false;
  }

  isAdmin = Boolean(data);
  return true;
}

function renderEmptyState() {
  const empty = document.createElement("div");
  empty.className = "empty-state";

  const title = document.createElement("strong");
  title.textContent = "This album is waiting for its first memory.";
  const detail = document.createElement("span");
  detail.textContent = "When you add photos, they’ll show up here for everyone.";
  empty.append(title, detail);
  gallery.replaceChildren(empty);
}

async function renderPhoto(photo) {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(photo.storage_path, 60 * 60);
  if (error) {
    throw error;
  }

  const card = document.createElement("article");
  card.className = "photo-card";

  const image = document.createElement("img");
  image.src = data.signedUrl;
  image.alt = photo.caption || `${photo.year} college memory`;
  image.loading = "lazy";
  image.decoding = "async";
  card.append(image);

  if (photo.caption) {
    const caption = document.createElement("p");
    caption.className = "photo-caption";
    caption.textContent = photo.caption;
    card.append(caption);
  }

  if (isAdmin) {
    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-photo";
    deleteButton.type = "button";
    deleteButton.textContent = "Remove";
    deleteButton.setAttribute("aria-label", "Remove this photo");
    deleteButton.addEventListener("click", () => deletePhoto(photo, deleteButton));
    card.append(deleteButton);
  }

  return card;
}

async function refreshGallery() {
  gallery.replaceChildren();
  photoCount.textContent = "";
  setStatus(galleryStatus, "");

  const { data, error } = await supabase
    .from("photos")
    .select("id, year, storage_path, caption")
    .eq("year", selectedYear)
    .order("created_at", { ascending: false });

  if (error) {
    setStatus(galleryStatus, `Couldn't load this album: ${error.message}`, true);
    return;
  }

  const photos = data || [];
  photoCount.textContent = `${photos.length} ${photos.length === 1 ? "photo" : "photos"}`;
  if (photos.length === 0) {
    renderEmptyState();
    return;
  }

  try {
    gallery.append(...(await Promise.all(photos.map(renderPhoto))));
  } catch (error) {
    gallery.replaceChildren();
    setStatus(galleryStatus, `Couldn't display this album: ${error.message}`, true);
  }
}

async function deletePhoto(photo, button) {
  if (!isAdmin || !window.confirm("Remove this photo from the album?")) {
    return;
  }

  button.disabled = true;
  setStatus(galleryStatus, "Removing photo…");
  const { error: storageError } = await supabase.storage
    .from(BUCKET)
    .remove([photo.storage_path]);

  if (storageError) {
    button.disabled = false;
    setStatus(galleryStatus, `Couldn't remove the photo file: ${storageError.message}`, true);
    return;
  }

  const { error: recordError } = await supabase.from("photos").delete().eq("id", photo.id);
  if (recordError) {
    button.disabled = false;
    setStatus(
      galleryStatus,
      `The image file was removed, but its album record couldn't be deleted: ${recordError.message}`,
      true,
    );
    return;
  }

  await refreshGallery();
}

accountToggle.addEventListener("click", () => {
  accountPanel.hidden = !accountPanel.hidden;
  if (!accountPanel.hidden) {
    (currentUser ? signoutButton : document.querySelector("#email")).focus();
  }
});

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(loginForm);
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  const submitButton = loginForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  setStatus(accountStatus, "Signing in…");

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    setStatus(accountStatus, `Couldn't sign in: ${error.message}`, true);
    submitButton.disabled = false;
    return;
  }

  currentUser = data.user;
  const adminStatusChecked = await checkAdminStatus();
  renderAccount();
  loginForm.reset();
  if (adminStatusChecked) {
    setStatus(
      accountStatus,
      isAdmin
        ? "Signed in as admin. You can view, add, and remove photos."
        : "Signed in. You can view and add photos.",
    );
  }
  submitButton.disabled = false;
  await refreshGallery();
  if (!adminStatusChecked) {
    setStatus(galleryStatus, "Admin permissions couldn't be checked; photo removal is disabled.", true);
  }
});

signoutButton.addEventListener("click", async () => {
  signoutButton.disabled = true;
  const { error } = await supabase.auth.signOut();
  signoutButton.disabled = false;
  if (error) {
    setStatus(accountStatus, `Couldn't sign out: ${error.message}`, true);
    return;
  }

  currentUser = null;
  isAdmin = false;
  gallery.replaceChildren();
  photoCount.textContent = "";
  renderAccount();
  setStatus(accountStatus, "Signed out.");
});

uploadForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const fileInput = document.querySelector("#photo-files");
  const captionInput = document.querySelector("#caption");
  const files = Array.from(fileInput.files || []);

  if (files.length === 0) {
    setStatus(uploadStatus, "Choose at least one picture to upload.", true);
    return;
  }
  if (files.length > MAX_FILES) {
    setStatus(uploadStatus, `Choose no more than ${MAX_FILES} pictures at a time.`, true);
    return;
  }

  const unsupported = files.find(
    (file) => !MIME_EXTENSIONS[file.type] || file.size > MAX_FILE_SIZE,
  );
  if (unsupported) {
    setStatus(
      uploadStatus,
      `${unsupported.name} is not supported or is larger than 15 MB. Choose JPG, PNG, GIF, or WebP files.`,
      true,
    );
    return;
  }

  const submitButton = uploadForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  let uploaded = 0;

  for (const file of files) {
    setStatus(uploadStatus, `Uploading ${uploaded + 1} of ${files.length}: ${file.name}`);
    const storagePath = `${currentUser.id}/${crypto.randomUUID()}.${MIME_EXTENSIONS[file.type]}`;
    const { error: uploadError } = await supabase.storage.from(BUCKET).upload(storagePath, file, {
      cacheControl: "3600",
      contentType: file.type,
      upsert: false,
    });

    if (uploadError) {
      setStatus(uploadStatus, `Couldn't upload ${file.name}: ${uploadError.message}`, true);
      submitButton.disabled = false;
      return;
    }

    const { error: recordError } = await supabase.from("photos").insert({
      year: selectedYear,
      storage_path: storagePath,
      caption: captionInput.value.trim(),
      user_id: currentUser.id,
    });

    if (recordError) {
      setStatus(
        uploadStatus,
        `Couldn't save ${file.name} to the album: ${recordError.message}. Its uploaded file remains in storage; ask the project owner to remove it if needed.`,
        true,
      );
      submitButton.disabled = false;
      return;
    }
    uploaded += 1;
  }

  uploadForm.reset();
  submitButton.disabled = false;
  setStatus(uploadStatus, `${uploaded} ${uploaded === 1 ? "photo" : "photos"} added to ${selectedYear}.`);
  await refreshGallery();
});

async function start() {
  renderYearTabs();
  renderAccount();

  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    setStatus(
      accountStatus,
      "Add your Supabase project URL and anon key in public/config.js to connect the gallery.",
      true,
    );
    accountToggle.disabled = true;
    loginForm.querySelector('button[type="submit"]').disabled = true;
    return;
  }

  supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    setStatus(accountStatus, `Couldn't check uploader sign-in: ${error.message}`, true);
  }
  currentUser = data.session?.user || null;
  const adminStatusChecked = await checkAdminStatus();
  renderAccount();
  if (currentUser) {
    await refreshGallery();
  }
  if (currentUser && !adminStatusChecked) {
    setStatus(galleryStatus, "Admin permissions couldn't be checked; photo removal is disabled.", true);
  }
}

start();
