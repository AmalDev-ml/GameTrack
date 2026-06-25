// --- APPLICATION STATE ---
const state = {
  user: null,
  wishlist: [],
  searchResults: [],
  searchTimeout: null,
  storesMap: {
    "1": "Steam",
    "2": "GamersGate",
    "3": "GreenManGaming",
    "7": "GOG",
    "11": "Humble Store",
    "25": "Epic Games Store",
    "30": "IndieGala",
    "34": "Itch.io"
  }
};

const pendingActions = new Set();

// --- DOM ELEMENTS ---
const elements = {
  // Navigation / Header
  userProfile: document.getElementById("user-profile"),
  usernameDisplay: document.getElementById("username-display"),
  logoutBtn: document.getElementById("logout-btn"),

  // SPA Views
  authSection: document.getElementById("auth-section"),
  dashboardSection: document.getElementById("dashboard-section"),

  // Auth Tabs
  tabLogin: document.getElementById("tab-login"),
  tabSignup: document.getElementById("tab-signup"),
  loginForm: document.getElementById("login-form"),
  signupForm: document.getElementById("signup-form"),

  // Auth Inputs
  loginEmail: document.getElementById("login-email"),
  loginPass: document.getElementById("login-password"),
  signupUsername: document.getElementById("signup-username"),
  signupEmail: document.getElementById("signup-email"),
  signupPass: document.getElementById("signup-password"),

  // Auth Errors/Success
  loginError: document.getElementById("login-error"),
  signupError: document.getElementById("signup-error"),
  signupSuccess: document.getElementById("signup-success"),

  // Search Panel
  searchInput: document.getElementById("search-input"),
  searchClearBtn: document.getElementById("search-clear-btn"),
  resultsCount: document.getElementById("results-count"),
  searchPlaceholder: document.getElementById("search-placeholder"),
  searchLoading: document.getElementById("search-loading"),
  searchEmptyResults: document.getElementById("search-empty-results"),
  searchResultsGrid: document.getElementById("search-results-grid"),

  // Wishlist Panel
  wishlistCount: document.getElementById("wishlist-count"),
  wishlistPlaceholder: document.getElementById("wishlist-placeholder"),
  wishlistGrid: document.getElementById("wishlist-grid"),

  // Game Detail Modal
  modal: document.getElementById("game-detail-modal"),
  modalOverlay: document.getElementById("modal-overlay"),
  modalCloseBtn: document.getElementById("modal-close-btn"),
  modalBody: document.getElementById("modal-body"),

  // Toast Notification
  toast: document.getElementById("toast"),
  toastMessage: document.getElementById("toast-message"),
  toastIcon: document.getElementById("toast-icon"),
};

// --- HELPER FUNCTIONS ---

// Show toast notifications
function showToast(message, type = "info") {
  elements.toastMessage.textContent = message;
  elements.toast.className = `toast ${type}`;
  elements.toast.classList.remove("hidden");

  // Update Lucide icon inside toast
  const iconName = type === "success" ? "check-circle" : type === "error" ? "alert-triangle" : "info";
  elements.toastIcon.setAttribute("data-lucide", iconName);
  lucide.createIcons({
    attrs: {
      class: 'toast-icon-svg'
    },
    nameAttr: 'data-lucide'
  });

  setTimeout(() => {
    elements.toast.classList.add("hidden");
  }, 4000);
}

// Switch SPA View
function switchView(viewName) {
  if (viewName === "auth") {
    elements.authSection.classList.remove("hidden");
    elements.dashboardSection.classList.add("hidden");
    elements.userProfile.classList.add("hidden");
  } else if (viewName === "dashboard") {
    elements.authSection.classList.add("hidden");
    elements.dashboardSection.classList.remove("hidden");
    elements.userProfile.classList.remove("hidden");
  }
}

// Check logged in user profile on load
async function checkAuth() {
  try {
    const response = await fetch("/auth/me");
    const data = await response.json();

    if (response.ok && data.status === "success") {
      state.user = data.user;
      state.wishlist = data.user.wishlist || [];
      elements.usernameDisplay.textContent = state.user.username;
      switchView("dashboard");
      renderWishlist();
    } else {
      switchView("auth");
    }
  } catch (error) {
    console.error("Auth check failed:", error);
    switchView("auth");
  }
}

// --- AUTHENTICATION FLOWS ---

// Toggle login/signup tabs
elements.tabLogin.addEventListener("click", () => {
  elements.tabLogin.classList.add("active");
  elements.tabSignup.classList.remove("active");
  elements.loginForm.classList.add("active");
  elements.signupForm.classList.remove("active");
  clearAuthErrors();
});

elements.tabSignup.addEventListener("click", () => {
  elements.tabSignup.classList.add("active");
  elements.tabLogin.classList.remove("active");
  elements.signupForm.classList.add("active");
  elements.loginForm.classList.remove("active");
  clearAuthErrors();
});

function clearAuthErrors() {
  elements.loginError.classList.add("hidden");
  elements.signupError.classList.add("hidden");
  elements.signupSuccess.classList.add("hidden");
}

// Handle login submit
elements.loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearAuthErrors();

  const email = elements.loginEmail.value.trim();
  const password = elements.loginPass.value;

  try {
    const response = await fetch("/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();

    if (response.ok && data.jwt_token) {
      showToast("Logged in successfully!", "success");
      // Fetch fresh details with wishlist
      await checkAuth();
      elements.loginForm.reset();
    } else {
      elements.loginError.textContent = data.msg || "Invalid credentials";
      elements.loginError.classList.remove("hidden");
      showToast(data.msg || "Login failed", "error");
    }
  } catch (error) {
    console.error("Login error:", error);
    elements.loginError.textContent = "Server connection lost. Try again later.";
    elements.loginError.classList.remove("hidden");
  }
});

// Handle signup submit
elements.signupForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearAuthErrors();

  const name = elements.signupUsername.value.trim();
  const email = elements.signupEmail.value.trim();
  const password = elements.signupPass.value;

  try {
    const response = await fetch("/auth/signin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });

    const data = await response.json();

    if (response.ok) {
      elements.signupSuccess.textContent = "Account created! You can now log in.";
      elements.signupSuccess.classList.remove("hidden");
      showToast("Registration successful!", "success");
      elements.signupForm.reset();
      
      // Auto-switch back to Login tab after a small delay
      setTimeout(() => {
        elements.tabLogin.click();
      }, 1500);
    } else {
      elements.signupError.textContent = data.msg || "Registration failed";
      elements.signupError.classList.remove("hidden");
      showToast(data.msg || "Signup failed", "error");
    }
  } catch (error) {
    console.error("Signup error:", error);
    elements.signupError.textContent = "Server connection lost. Try again later.";
    elements.signupError.classList.remove("hidden");
  }
});

// Handle logout click
elements.logoutBtn.addEventListener("click", async () => {
  try {
    const response = await fetch("/auth/logout", { method: "POST" });
    if (response.ok) {
      state.user = null;
      state.wishlist = [];
      state.searchResults = [];
      elements.searchInput.value = "";
      elements.searchClearBtn.classList.add("hidden");
      
      showToast("Logged out successfully", "success");
      switchView("auth");
      clearDashboardResults();
    }
  } catch (error) {
    console.error("Logout error:", error);
    showToast("Logout failed. Try again.", "error");
  }
});

// --- GAMES & WISHLIST HANDLING ---

function clearDashboardResults() {
  elements.searchResultsGrid.innerHTML = "";
  elements.resultsCount.classList.add("hidden");
  elements.searchPlaceholder.classList.remove("hidden");
  elements.searchEmptyResults.classList.add("hidden");
}

// Debounced game search on input
elements.searchInput.addEventListener("input", (e) => {
  const query = e.target.value.trim();

  if (query.length > 0) {
    elements.searchClearBtn.classList.remove("hidden");
  } else {
    elements.searchClearBtn.classList.add("hidden");
  }

  // Clear existing timer
  clearTimeout(state.searchTimeout);

  if (query.length < 2) {
    clearDashboardResults();
    return;
  }

  // Set debounce timer of 400ms to save API limits
  state.searchTimeout = setTimeout(() => {
    performSearch(query);
  }, 400);
});

// Clear search input
elements.searchClearBtn.addEventListener("click", () => {
  elements.searchInput.value = "";
  elements.searchClearBtn.classList.add("hidden");
  clearDashboardResults();
  elements.searchInput.focus();
});

// Perform Search Request
async function performSearch(query) {
  elements.searchPlaceholder.classList.add("hidden");
  elements.searchEmptyResults.classList.add("hidden");
  elements.searchLoading.classList.remove("hidden");
  elements.searchResultsGrid.innerHTML = "";

  try {
    const response = await fetch(`/games/search?title=${encodeURIComponent(query)}`);
    const data = await response.json();

    elements.searchLoading.classList.add("hidden");

    if (response.ok && data.status === "success") {
      state.searchResults = data.results;
      
      if (state.searchResults.length === 0) {
        elements.searchEmptyResults.classList.remove("hidden");
        elements.resultsCount.classList.add("hidden");
      } else {
        elements.resultsCount.textContent = `${state.searchResults.length} games found`;
        elements.resultsCount.classList.remove("hidden");
        renderSearchResults();
      }
    } else {
      showToast(data.msg || "Failed to search games", "error");
      elements.searchPlaceholder.classList.remove("hidden");
    }
  } catch (error) {
    console.error("Search failed:", error);
    elements.searchLoading.classList.add("hidden");
    showToast("Error connecting to search service", "error");
    elements.searchPlaceholder.classList.remove("hidden");
  }
}

// Check if a game is in user wishlist
function isWishlisted(gameId) {
  return state.wishlist.some(game => String(game.id) === String(gameId));
}

// Render Search Results in Grid
function renderSearchResults() {
  elements.searchResultsGrid.innerHTML = "";

  state.searchResults.forEach((game) => {
    const isWish = isWishlisted(game.id);
    const card = document.createElement("div");
    card.className = "game-card";

    // Setup cover image or fallback
    let coverHtml = "";
    if (game.coverUrl && game.coverUrl.trim() !== "") {
      coverHtml = `<img src="${game.coverUrl}" alt="${game.title}" class="game-cover" onerror="this.src=''; this.className='hidden'; this.nextElementSibling.classList.remove('hidden')">`;
    }
    
    // Fallback UI if coverUrl image fails to load
    const fallbackHtml = `
      <div class="game-cover-fallback ${game.coverUrl ? 'hidden' : ''}">
        <i data-lucide="image-off"></i>
        <span>No Cover</span>
      </div>
    `;

    // Price tag
    const priceText = game.cheapestPrice && parseFloat(game.cheapestPrice) === 0 ? "Free" : `$${game.cheapestPrice}`;
    const priceClass = parseFloat(game.cheapestPrice) === 0 ? "game-price game-price-free" : "game-price";

    card.innerHTML = `
      <div class="game-cover-wrapper">
        ${coverHtml}
        ${fallbackHtml}
      </div>
      <div class="game-info">
        <h3 class="game-title" title="${game.title}">${game.title}</h3>
        <div class="game-meta">
          <span class="${priceClass}">${priceText}</span>
          <button class="game-wishlist-btn ${isWish ? 'active' : ''}" data-game-id="${game.id}" title="${isWish ? 'Remove from wishlist' : 'Add to wishlist'}">
            <i data-lucide="heart"></i>
          </button>
        </div>
      </div>
    `;

    // Open details on card click
    card.addEventListener("click", () => openGameDetails(game.id));

    // Hook wishlist button event
    const wishlistBtn = card.querySelector(".game-wishlist-btn");
    wishlistBtn.addEventListener("click", (e) => {
      e.stopPropagation(); // Prevent card click / modal opening
      toggleWishlist(game, wishlistBtn);
    });

    elements.searchResultsGrid.appendChild(card);
  });

  // Re-generate Lucide Icons in search results
  lucide.createIcons();
}

// Render Wishlist in Grid
function renderWishlist() {
  elements.wishlistGrid.innerHTML = "";
  elements.wishlistCount.textContent = state.wishlist.length;

  if (state.wishlist.length === 0) {
    elements.wishlistPlaceholder.classList.remove("hidden");
    return;
  }

  elements.wishlistPlaceholder.classList.add("hidden");

  state.wishlist.forEach((game) => {
    const card = document.createElement("div");
    card.className = "game-card";
    card.id = `wish-card-${game.id}`;

    // Setup cover image or fallback
    let coverHtml = "";
    if (game.coverUrl && game.coverUrl.trim() !== "") {
      coverHtml = `<img src="${game.coverUrl}" alt="${game.title}" class="game-cover" onerror="this.src=''; this.className='hidden'; this.nextElementSibling.classList.remove('hidden')">`;
    }
    
    // Fallback UI
    const fallbackHtml = `
      <div class="game-cover-fallback ${game.coverUrl ? 'hidden' : ''}">
        <i data-lucide="image-off"></i>
        <span>No Cover</span>
      </div>
    `;

    card.innerHTML = `
      <button class="game-remove-btn" title="Remove from wishlist">
        <i data-lucide="trash-2"></i>
      </button>
      <div class="game-cover-wrapper">
        ${coverHtml}
        ${fallbackHtml}
      </div>
      <div class="game-info">
        <h3 class="game-title" title="${game.title}">${game.title}</h3>
      </div>
    `;

    // Open details on card click
    card.addEventListener("click", () => openGameDetails(game.id));

    // Hook remove click event with duplicate prevention
    const removeBtn = card.querySelector(".game-remove-btn");
    removeBtn.addEventListener("click", (e) => {
      e.stopPropagation(); // Prevent card click / modal opening
      if (pendingActions.has(game.id)) return;
      pendingActions.add(game.id);
      
      removeBtn.style.opacity = "0.5";
      removeBtn.style.pointerEvents = "none";
      
      removeFromWishlist(game.id).finally(() => {
        pendingActions.delete(game.id);
        if (removeBtn) {
          removeBtn.style.opacity = "";
          removeBtn.style.pointerEvents = "";
        }
      });
    });

    elements.wishlistGrid.appendChild(card);
  });

  // Re-generate Lucide Icons
  lucide.createIcons();
}

// Toggle wishlist item (Add or Remove) with double-click protection
async function toggleWishlist(game, buttonElement) {
  if (pendingActions.has(game.id)) return;
  pendingActions.add(game.id);

  const isWish = buttonElement.classList.contains("active");
  buttonElement.style.opacity = "0.5";
  buttonElement.style.pointerEvents = "none";

  try {
    if (isWish) {
      await removeFromWishlist(game.id);
    } else {
      await addToWishlist(game);
    }
  } finally {
    pendingActions.delete(game.id);
    if (buttonElement) {
      buttonElement.style.opacity = "";
      buttonElement.style.pointerEvents = "";
    }
  }
}

// Add item to wishlist via API
async function addToWishlist(game) {
  // Prevent duplicate client-side requests/state pushes
  if (isWishlisted(game.id)) return;

  try {
    const response = await fetch("/games/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: game.id,
        title: game.title,
        coverUrl: game.coverUrl,
      }),
    });

    const data = await response.json();

    if (response.ok && data.status === "success") {
      // Final guard check before push
      if (!isWishlisted(data.game.id)) {
        state.wishlist.push(data.game);
      }
      
      // Update state in search results view if matching card is active
      const searchBtn = elements.searchResultsGrid.querySelector(`[data-game-id="${game.id}"]`);
      if (searchBtn) {
        searchBtn.classList.add("active");
        searchBtn.title = "Remove from wishlist";
      }

      renderWishlist();
      showToast(`"${game.title}" added to wishlist!`, "success");
    } else {
      showToast(data.msg || "Failed to add game to wishlist", "error");
    }
  } catch (error) {
    console.error("Add wishlist error:", error);
    showToast("Connection error adding game to wishlist", "error");
  }
}

// Remove item from wishlist via API
async function removeFromWishlist(gameId) {
  try {
    const response = await fetch(`/games/wishlist/${gameId}`, {
      method: "DELETE",
    });

    const data = await response.json();

    if (response.ok && data.status === "success") {
      // Find game to show name in toast
      const removedGame = state.wishlist.find(g => String(g.id) === String(gameId));
      const gameTitle = removedGame ? removedGame.title : "Game";

      state.wishlist = state.wishlist.filter((g) => String(g.id) !== String(gameId));

      // Update state in search results view if matching card is active
      const searchBtn = elements.searchResultsGrid.querySelector(`[data-game-id="${gameId}"]`);
      if (searchBtn) {
        searchBtn.classList.remove("active");
        searchBtn.title = "Add to wishlist";
      }

      // Smooth removal animation from Wishlist DOM
      const wishCard = document.getElementById(`wish-card-${gameId}`);
      if (wishCard) {
        wishCard.classList.add("fade-out");
        // Wait for animation to finish
        setTimeout(() => {
          renderWishlist();
        }, 300);
      } else {
        renderWishlist();
      }

      showToast(`"${gameTitle}" removed from wishlist`, "info");
    } else {
      showToast(data.msg || "Failed to remove game", "error");
    }
  } catch (error) {
    console.error("Remove wishlist error:", error);
    showToast("Connection error removing game", "error");
  }
}

// --- GAME DETAILS MODAL LOGIC ---

// Fetch and open game details modal
async function openGameDetails(gameId) {
  // Show modal and render loader
  elements.modal.classList.remove("hidden");
  document.body.style.overflow = "hidden"; // Prevent background scroll

  elements.modalBody.innerHTML = `
    <div class="modal-loading">
      <div class="spinner"></div>
      <span>Fetching detailed deals...</span>
    </div>
  `;

  try {
    const response = await fetch(`/games/details/${gameId}`);
    const resData = await response.json();

    if (response.ok && resData.status === "success") {
      renderGameDetails(gameId, resData.data);
    } else {
      elements.modalBody.innerHTML = `
        <div class="modal-loading">
          <i data-lucide="frown" style="width: 48px; height: 48px; color: var(--error);"></i>
          <h3>Failed to Load Details</h3>
          <p>${resData.msg || "Could not retrieve detailed pricing information."}</p>
        </div>
      `;
      lucide.createIcons();
    }
  } catch (error) {
    console.error("Fetch details failed:", error);
    elements.modalBody.innerHTML = `
      <div class="modal-loading">
        <i data-lucide="alert-triangle" style="width: 48px; height: 48px; color: var(--error);"></i>
        <h3>Connection Error</h3>
        <p>Please check your internet connection and try again.</p>
      </div>
    `;
    lucide.createIcons();
  }
}

// Render details data inside the modal
function renderGameDetails(gameId, data) {
  const info = data.info || {};
  const cheapestEver = data.cheapestPriceEver || {};
  const deals = data.deals || [];
  const isWish = isWishlisted(gameId);

  // Setup cover image or fallback
  let coverHtml = "";
  if (info.thumb && info.thumb.trim() !== "") {
    coverHtml = `<img src="${info.thumb}" alt="${info.title}" onerror="this.src=''; this.className='hidden'; this.nextElementSibling.classList.remove('hidden')">`;
  }
  const fallbackHtml = `
    <div class="modal-cover-fallback ${info.thumb ? 'hidden' : ''}">
      <i data-lucide="image-off"></i>
      <span>No Image</span>
    </div>
  `;

  // Format cheapest ever date
  let cheapestDateText = "";
  if (cheapestEver.date) {
    const date = new Date(cheapestEver.date * 1000);
    cheapestDateText = `on ${date.toLocaleDateString(undefined, { dateStyle: "long" })}`;
  }

  // Generate Deals HTML
  let dealsHtml = "";
  if (deals.length === 0) {
    dealsHtml = `<div class="empty-state"><p>No active deals found for this game.</p></div>`;
  } else {
    deals.forEach((deal) => {
      const storeName = state.storesMap[deal.storeID] || `Store #${deal.storeID}`;
      const hasSavings = parseFloat(deal.savings) > 0;
      
      const priceText = parseFloat(deal.price) === 0 ? "Free" : `$${deal.price}`;
      const retailText = `$${deal.retailPrice}`;
      const savingsBadge = hasSavings ? `<span class="deal-savings">${Math.round(parseFloat(deal.savings))}% OFF</span>` : "";
      
      dealsHtml += `
        <div class="deal-row">
          <span class="deal-store">${storeName}</span>
          <div class="deal-pricing">
            ${hasSavings ? `<span class="retail-price">${retailText}</span>` : ""}
            <span class="sale-price">${priceText}</span>
            ${savingsBadge}
            <a href="https://www.cheapshark.com/redirect?dealID=${deal.dealID}" target="_blank" rel="noopener noreferrer" class="deal-btn" title="Go to Store Deal">
              <i data-lucide="external-link"></i>
            </a>
          </div>
        </div>
      `;
    });
  }

  // Create temporary game object for modal wishlist actions
  const game = {
    id: gameId,
    title: info.title,
    coverUrl: info.thumb
  };

  elements.modalBody.innerHTML = `
    <div class="modal-grid">
      <div class="modal-left">
        <div class="modal-cover-wrapper">
          ${coverHtml}
          ${fallbackHtml}
        </div>
        <button id="modal-wishlist-toggle" class="modal-wishlist-btn-full ${isWish ? 'remove' : 'add'}">
          <i data-lucide="${isWish ? 'heart-off' : 'heart'}"></i>
          <span>${isWish ? 'Remove from Wishlist' : 'Add to Wishlist'}</span>
        </button>
      </div>
      <div class="modal-right">
        <div>
          <h2 class="modal-game-title">${info.title}</h2>
          ${info.steamAppID ? `<span class="badge">Steam ID: ${info.steamAppID}</span>` : ""}
        </div>
        
        <div class="detail-block">
          <div class="detail-title">Historical Lowest Price</div>
          <div class="price-ever-value">
            $${cheapestEver.price || "N/A"}
            <span class="price-ever-date">${cheapestDateText}</span>
          </div>
        </div>

        <div>
          <div class="detail-title">Active Deals Across Stores</div>
          <div class="deals-list">
            ${dealsHtml}
          </div>
        </div>
      </div>
    </div>
  `;

  // Bind toggle action
  const modalWishToggle = document.getElementById("modal-wishlist-toggle");
  modalWishToggle.addEventListener("click", () => toggleWishlistInModal(game, modalWishToggle));

  // Initialize Lucide Icons
  lucide.createIcons();
}

// Toggle wishlist state from within details modal
async function toggleWishlistInModal(game, buttonElement) {
  if (pendingActions.has(game.id)) return;
  pendingActions.add(game.id);

  const isWish = isWishlisted(game.id);
  buttonElement.style.opacity = "0.5";
  buttonElement.style.pointerEvents = "none";

  try {
    if (isWish) {
      await removeFromWishlist(game.id);
      buttonElement.className = "modal-wishlist-btn-full add";
      buttonElement.innerHTML = `<i data-lucide="heart"></i><span>Add to Wishlist</span>`;
    } else {
      await addToWishlist(game);
      buttonElement.className = "modal-wishlist-btn-full remove";
      buttonElement.innerHTML = `<i data-lucide="heart-off"></i><span>Remove from Wishlist</span>`;
    }
    lucide.createIcons();
  } finally {
    pendingActions.delete(game.id);
    if (buttonElement) {
      buttonElement.style.opacity = "";
      buttonElement.style.pointerEvents = "";
    }
  }
}

// Close game details modal
function closeModal() {
  elements.modal.classList.add("hidden");
  document.body.style.overflow = ""; // Re-enable background scroll
  elements.modalBody.innerHTML = "";
}

// Fetch and update storefront mappings from CheapShark
async function fetchStores() {
  try {
    const response = await fetch("https://www.cheapshark.com/api/1.0/stores");
    if (response.ok) {
      const stores = await response.json();
      stores.forEach(store => {
        state.storesMap[store.storeID] = store.storeName;
      });
    }
  } catch (error) {
    console.error("Failed to fetch stores mapping, using fallback:", error);
  }
}

// --- INIT ---
document.addEventListener("DOMContentLoaded", () => {
  // Setup default Lucide icons
  lucide.createIcons();

  // Load stores list
  fetchStores();

  // Bind close modal events
  elements.modalOverlay.addEventListener("click", closeModal);
  elements.modalCloseBtn.addEventListener("click", closeModal);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !elements.modal.classList.contains("hidden")) {
      closeModal();
    }
  });

  // Verify if session exists
  checkAuth();
});
