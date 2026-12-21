
import { useEffect, useMemo, useState } from "react";
import {
  Recycle, Search, Menu, Plus, Heart, BookOpen, Laptop, Armchair,
  Shirt, Wrench, ArrowRight, Users, Leaf, HandHeart, MapPin, Sparkles,
  User, LogOut, LayoutDashboard, Package, Clock, CheckCircle, Mail,
  Lock, ArrowLeft, History, Trash2
} from "lucide-react";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const apiRequest = async (path, options = {}) => {
  const token = localStorage.getItem("reusehub_token");
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "The request could not be completed.");
  return data;
};
const normalizeItem = item => ({
  ...item,
  id: item.id || item._id,
  name: item.name || item.title,
  ownerId: item.ownerId || item.owner?._id,
  owner: typeof item.owner === "object" ? item.owner.name : item.owner,
  image: item.image || "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800"
});

const categories = [
  { name: "Books", icon: BookOpen },
  { name: "Electronics", icon: Laptop },
  { name: "Furniture", icon: Armchair },
  { name: "Clothing", icon: Shirt },
  { name: "Tools", icon: Wrench },
  { name: "Others", icon: Sparkles }
];

const readStore = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};

function App() {
  const [items, setItems] = useState([]);
  const [itemsLoading, setItemsLoading] = useState(true);
  const [itemsError, setItemsError] = useState("");

  const [user, setUser] = useState(() =>
    readStore("reusehub_user", null)
  );

  const [requests, setRequests] = useState(() =>
    readStore("reusehub_requests", [])
  );

  const [activity, setActivity] = useState(() =>
    readStore("reusehub_activity", [])
  );

  const [favorites, setFavorites] = useState(() =>
    readStore("reusehub_favorites", [])
  );

  const [page, setPage] = useState("home");
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [selectedItem, setSelectedItem] = useState(null);
  const [authMode, setAuthMode] = useState("login");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    let active = true;
    apiRequest("/items")
      .then(data => { if (active) setItems(data.map(normalizeItem)); })
      .catch(error => { if (active) setItemsError(error.message); })
      .finally(() => { if (active) setItemsLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (user) {
      localStorage.setItem("reusehub_user", JSON.stringify(user));
    } else {
      localStorage.removeItem("reusehub_user");
    }
  }, [user]);

  useEffect(() => {
    localStorage.setItem("reusehub_requests", JSON.stringify(requests));
  }, [requests]);

  useEffect(() => {
    localStorage.setItem("reusehub_activity", JSON.stringify(activity));
  }, [activity]);

  useEffect(() => {
    localStorage.setItem("reusehub_favorites", JSON.stringify(favorites));
  }, [favorites]);

  // Search and category filtering.
  const filteredItems = useMemo(() => {
    return items.filter(item => {
      const q = search.trim().toLowerCase();

      return (
        (!q ||
          `${item.name} ${item.category} ${item.location}`
            .toLowerCase()
            .includes(q)) &&
        (activeCategory === "All" ||
          item.category === activeCategory) &&
        item.status !== "Removed"
      );
    });
  }, [items, search, activeCategory]);

  // Record user activity.
  const recordActivity = (message, itemName = "") => {
    setActivity(prev => [
      {
        id: Date.now(),
        message,
        itemName,
        date: new Date().toLocaleString()
      },
      ...prev
    ]);
  };

  // Page navigation.
  const go = nextPage => {
    setPage(nextPage);
    setSelectedItem(null);
    setMobileOpen(false);

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  };

  // Check login before opening protected pages.
  const requireLogin = nextPage => {
    if (!user) {
      setAuthMode("login");
      setAuthError("Please log in to continue.");
      go("auth");
      return;
    }

    go(nextPage);
  };

  // Login and registration using Express backend.
  const handleAuth = async event => {
    event.preventDefault();

    setAuthError("");
    setAuthLoading(true);

    const form = new FormData(event.currentTarget);

    const name = String(form.get("name") || "").trim();
    const email = String(form.get("email") || "")
      .trim()
      .toLowerCase();
    const password = String(form.get("password") || "");

    if (!email || !password || (authMode === "register" && !name)) {
      setAuthError("Please complete all required fields.");
      setAuthLoading(false);
      return;
    }

    try {
      const endpoint =
        authMode === "register" ? "register" : "login";

      const response = await fetch(
        `${API_URL}/auth/${endpoint}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            name,
            email,
            password
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Authentication failed."
        );
      }

      if (!data.token || !data.user) {
        throw new Error("Invalid response received from server.");
      }

      // Store authentication token.
      localStorage.setItem("reusehub_token", data.token);

      // Store logged-in user.
      setUser(data.user);

      recordActivity(
        authMode === "register"
          ? "Your ReUseHub account was created"
          : "You logged in to ReUseHub"
      );

      go("account");

    } catch (error) {
      console.error("Authentication error:", error);

      setAuthError(
        error.message ||
        "Unable to connect to server. Please try again."
      );
    } finally {
      setAuthLoading(false);
    }
  };

  // Logout.
  const logout = () => {
    localStorage.removeItem("reusehub_token");
    localStorage.removeItem("reusehub_user");

    setUser(null);
    setAuthError("");
    setAuthMode("login");

    go("home");

    alert("Logged out successfully!");
  };

  // Add or remove favourites.
  const toggleFavorite = id => {
    if (!user) {
      requireLogin("favorites");
      return;
    }

    setFavorites(prev =>
      prev.includes(id)
        ? prev.filter(x => x !== id)
        : [...prev, id]
    );
  };

  // Share a new item.
  const handleShare = async (event, uploadedImage) => {
    event.preventDefault();

    if (!user) {
      requireLogin("share");
      return;
    }

    const form = new FormData(event.currentTarget);

    try {
      const data = await apiRequest("/items", { method: "POST", body: JSON.stringify({
        title: String(form.get("name")).trim(),
        category: String(form.get("category")),
        location: String(form.get("location")).trim(),
        condition: String(form.get("condition")),
        type: String(form.get("type")),
        image: uploadedImage || String(form.get("image")).trim(),
        description: String(form.get("description")).trim()
      }) });
      const newItem = normalizeItem(data.item);
      setItems(prev => [newItem, ...prev]);
      recordActivity("You shared an item", newItem.name);
      go("account");
    } catch (error) {
      setItemsError(error.message);
      window.alert(error.message);
    }
  };

  // Send a request for an item.
  const sendRequest = item => {
    if (!user) {
      requireLogin("auth");
      return;
    }

    if (
      item.ownerId === user.id ||
      item.owner === user.name
    ) {
      alert("You cannot request your own item.");
      return;
    }

    const alreadyRequested = requests.some(
      r =>
        r.itemId === item.id &&
        r.requesterId === user.id
    );

    if (alreadyRequested) {
      alert("You have already requested this item.");
      return;
    }

    const request = {
      id: Date.now(),
      itemId: item.id,
      itemName: item.name,
      requesterId: user.id,
      requester: user.name,
      owner: item.owner,
      status: "Pending",
      date: new Date().toLocaleDateString()
    };

    setRequests(prev => [request, ...prev]);

    recordActivity("You requested an item", item.name);

    alert(
      "Your request has been saved. The owner can review it from their account."
    );
  };

  // Accept or decline a request.
  const updateRequest = (id, status) => {
    const req = requests.find(r => r.id === id);

    setRequests(prev =>
      prev.map(r =>
        r.id === id
          ? { ...r, status }
          : r
      )
    );

    if (req) {
      recordActivity(
        `You ${status.toLowerCase()} a request`,
        req.itemName
      );
    }
  };

  // Remove an item.
  const removeItem = async id => {
    const item = items.find(x => x.id === id);

    if (!window.confirm("Remove this item from your listings?")) {
      return;
    }

    try {
      await apiRequest(`/items/${id}`, { method: "DELETE" });
      setItems(prev => prev.filter(x => x.id !== id));
    } catch (error) {
      window.alert(error.message);
      return;
    }

    if (item) {
      recordActivity("You removed an item", item.name);
    }
  };

  // Open item details.
  const openDetails = item => {
    setSelectedItem(item);
    setPage("details");

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  };

  // Account-related data.
  const myItems = user
    ? items.filter(
        item =>
          (item.ownerId === user.id ||
            item.owner === user.name) &&
          item.status !== "Removed"
      )
    : [];

  const incomingRequests = user
    ? requests.filter(r => {
        const item = items.find(i => i.id === r.itemId);

        return (
          item &&
          (item.ownerId === user.id ||
            item.owner === user.name)
        );
      })
    : [];

  const myRequests = user
    ? requests.filter(r => r.requesterId === user.id)
    : [];

  return (
    <div className="app">

      {/* NAVIGATION */}
      <nav className="navbar">

        <button
          className="logo logo-button"
          onClick={() => go("home")}
        >
          <span className="logo-icon">
            <Recycle />
          </span>
          ReUse<span>Hub</span>
        </button>

        <div className={`nav-links ${mobileOpen ? "nav-open" : ""}`}>
          <button onClick={() => go("home")}>Home</button>
          <button onClick={() => go("explore")}>Explore</button>
          <button onClick={() => go("how")}>How it works</button>

          {user && (
            <button onClick={() => go("account")}>
              My account
            </button>
          )}
        </div>

        <div className="nav-actions">

          {user ? (
            <>
              <button
                className="account-nav"
                onClick={() => go("account")}
              >
                <User size={17} />
                {user.name.split(" ")[0]}
              </button>

              <button
                className="primary-btn"
                onClick={() => requireLogin("share")}
              >
                <Plus size={17} />
                Share an item
              </button>

              <button
                className="logout-nav"
                onClick={logout}
                title="Log out"
              >
                <LogOut size={18} />
              </button>
            </>
          ) : (
            <>
              <button
                className="login-btn"
                onClick={() => {
                  setAuthMode("login");
                  setAuthError("");
                  go("auth");
                }}
              >
                Login
              </button>

              <button
                className="primary-btn"
                onClick={() => requireLogin("share")}
              >
                <Plus size={17} />
                Share an item
              </button>
            </>
          )}

          <button
            className="mobile-menu"
            onClick={() => setMobileOpen(v => !v)}
          >
            <Menu />
          </button>

        </div>
      </nav>

      {/* MAIN CONTENT */}
      <main>

        {page === "home" && (
          <HomePage
            onExplore={() => go("explore")}
            onShare={() => requireLogin("share")}
          />
        )}

        {page === "explore" && (
          <ExplorePage
            items={filteredItems}
            loading={itemsLoading}
            error={itemsError}
            onRetry={() => {
              setItemsLoading(true);
              setItemsError("");
              apiRequest("/items").then(data => setItems(data.map(normalizeItem)))
                .catch(error => setItemsError(error.message))
                .finally(() => setItemsLoading(false));
            }}
            search={search}
            setSearch={setSearch}
            activeCategory={activeCategory}
            setActiveCategory={setActiveCategory}
            favorites={favorites}
            onFavorite={toggleFavorite}
            onDetails={openDetails}
          />
        )}

        {page === "auth" && (
          <AuthPage
            mode={authMode}
            setMode={m => {
              setAuthMode(m);
              setAuthError("");
            }}
            onSubmit={handleAuth}
            error={authError}
            loading={authLoading}
          />
        )}

        {page === "share" && user && (
          <SharePage onSubmit={handleShare} />
        )}

        {page === "details" && selectedItem && (
          <DetailsPage
            item={selectedItem}
            onBack={() => go("explore")}
            onRequest={() => sendRequest(selectedItem)}
            isOwner={
              !!user &&
              (
                selectedItem.ownerId === user.id ||
                selectedItem.owner === user.name
              )
            }
          />
        )}

        {page === "favorites" && user && (
          <ExplorePage
            title="Your favourites"
            subtitle="Items you have saved for later."
            items={items.filter(
              i =>
                favorites.includes(i.id) &&
                i.status !== "Removed"
            )}
            search={search}
            setSearch={setSearch}
            activeCategory="All"
            setActiveCategory={setActiveCategory}
            favorites={favorites}
            onFavorite={toggleFavorite}
            onDetails={openDetails}
          />
        )}

        {page === "account" && user && (
          <AccountPage
            user={user}
            myItems={myItems}
            incomingRequests={incomingRequests}
            myRequests={myRequests}
            activity={activity}
            onShare={() => go("share")}
            onDetails={openDetails}
            onUpdateRequest={updateRequest}
            onRemove={removeItem}
            onFavorites={() => go("favorites")}
            onLogout={logout}
          />
        )}

        {page === "how" && (
          <HowPage
            onShare={() => requireLogin("share")}
          />
        )}

      </main>

      {/* FOOTER */}
      <footer>
        <button
          className="logo logo-button"
          onClick={() => go("home")}
        >
          <Recycle /> ReUse<span>Hub</span>
        </button>

        <p>
          Share more. Waste less. Build a better community.
        </p>

        <span>
          © 2026 ReUseHub. Built for a sustainable tomorrow.
        </span>
      </footer>

    </div>
  );
}

// HOME PAGE
function HomePage({ onExplore, onShare }) {
  return (
    <>
      <section className="hero" id="home">

        <div className="hero-content">
          <span className="eyebrow">
            <Leaf size={15} /> A community that shares
          </span>

          <h1>
            One person's unused.
            <br />
            Another person's <span>treasure.</span>
          </h1>

          <p>
            Give your unused items a new purpose. Borrow, lend,
            exchange or donate resources within your community.
            Together, let's make a difference.
          </p>

          <div className="hero-actions">
            <button
              className="primary-btn hero-btn"
              onClick={onExplore}
            >
              Explore resources <ArrowRight size={18} />
            </button>

            <button
              className="secondary-btn"
              onClick={onShare}
            >
              <Plus size={18} /> Share something
            </button>
          </div>

          <div className="hero-note">
            <Users size={18} />
            <span>Built on trust. Powered by community.</span>
          </div>
        </div>

        <div className="hero-visual">
          <img
            src="https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=1000"
            alt="Green sustainable community"
          />

          <div className="floating-card">
            <div className="floating-icon">
              <HandHeart />
            </div>

            <div>
              <strong>Share. Reuse. Repeat.</strong>
              <p>Small actions, big impact.</p>
            </div>
          </div>
        </div>

      </section>

      <section className="stats">
        <div><strong>500+</strong><span>Items shared</span></div>
        <div><strong>250+</strong><span>Community members</span></div>
        <div><strong>150+</strong><span>Items reused</span></div>
        <div><strong>100%</strong><span>Community driven</span></div>
      </section>

      <section className="home-preview">

        <div>
          <span className="eyebrow">DISCOVER AND SHARE</span>
          <h2>Good things deserve a second life.</h2>
          <p>
            Find useful resources or share something you no longer need.
          </p>

          <button className="primary-btn" onClick={onExplore}>
            Explore items <ArrowRight size={17} />
          </button>
        </div>

        <div className="preview-images">
          <img
            src="https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=500"
            alt="Books"
          />
          <img
            src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500"
            alt="Headphones"
          />
          <img
            src="https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500"
            alt="Backpack"
          />
        </div>

      </section>

      <HowPage onShare={onShare} />
    </>
  );
}

// EXPLORE PAGE
function ExplorePage({
  items,
  loading = false,
  error = "",
  onRetry,
  search,
  setSearch,
  activeCategory,
  setActiveCategory,
  favorites,
  onFavorite,
  onDetails,
  title = "Find what you need.",
  subtitle = "Explore useful things shared by people around you."
}) {
  return (
    <section className="explore-section page-section" id="explore">

      <div className="section-heading">
        <div>
          <span className="eyebrow">DISCOVER AND SHARE</span>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
      </div>

      <div className="search-box">
        <Search size={21} />

        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search books, electronics, furniture..."
        />

        <button onClick={() => setSearch(search.trim())}>
          Search
        </button>
      </div>

      <div className="categories">

        <button
          className={
            activeCategory === "All"
              ? "category active"
              : "category"
          }
          onClick={() => setActiveCategory("All")}
        >
          All items
        </button>

        {categories.map(c => {
          const Icon = c.icon;

          return (
            <button
              key={c.name}
              className={
                activeCategory === c.name
                  ? "category active"
                  : "category"
              }
              onClick={() => setActiveCategory(c.name)}
            >
              <Icon size={17} />
              {c.name}
            </button>
          );
        })}

      </div>

      <div className="item-grid">

        {loading && <p role="status" className="muted-empty">Loading community listings…</p>}
        {error && <div role="alert" className="load-error"><p>{error}</p><button onClick={onRetry}>Try again</button></div>}

        {!loading && !error && items.map(item => (
          <article className="item-card" key={item.id}>

            <div className="item-image">
              <img src={item.image} alt={item.name} />

              <span className={`item-type ${item.type.toLowerCase()}`}>
                {item.type}
              </span>

              <button
                className="favorite-btn"
                onClick={() => onFavorite(item.id)}
                aria-label="Toggle favourite"
              >
                <Heart
                  size={19}
                  fill={
                    favorites.includes(item.id)
                      ? "#e45b5b"
                      : "none"
                  }
                  color={
                    favorites.includes(item.id)
                      ? "#e45b5b"
                      : "#444"
                  }
                />
              </button>
            </div>

            <div className="item-info">
              <span className="item-category">
                {item.category}
              </span>

              <h3>{item.name}</h3>

              <p className="owner">
                Shared by {item.owner}
              </p>

              <div className="item-bottom">
                <span>
                  <MapPin size={14} /> {item.location}
                </span>

                <span>{item.condition}</span>
              </div>

              <button
                className="request-btn"
                onClick={() => onDetails(item)}
              >
                View details <ArrowRight size={16} />
              </button>
            </div>

          </article>
        ))}

        {!loading && !error && items.length === 0 && <p className="muted-empty">No items match your search yet. Try another category or check back soon.</p>}

      </div>

      {items.length === 0 && (
        <p className="empty-state">
          No items found. Try another search or category.
        </p>
      )}

    </section>
  );
}

// LOGIN AND REGISTER PAGE
function AuthPage({ mode, setMode, onSubmit, error, loading }) {
  const isRegister = mode === "register";

  return (
    <section className="auth-page">

      <div className="auth-art">
        <div className="auth-art-content">

          <div className="auth-mark">
            <Recycle size={34} />
          </div>

          <span className="eyebrow">
            WELCOME TO REUSEHUB
          </span>

          <h2>
            Sharing makes
            <br />
            our community
            <br />
            <em>stronger.</em>
          </h2>

          <p>
            Give useful things another chance. Find what you need,
            connect with your community, and make reuse a habit.
          </p>

          <div className="auth-points">
            <span><CheckCircle size={17} /> Reduce waste</span>
            <span><CheckCircle size={17} /> Share resources</span>
            <span><CheckCircle size={17} /> Build connections</span>
          </div>

        </div>
      </div>

      <div className="auth-form-wrap">

        <form className="auth-form" onSubmit={onSubmit}>

          <button
            type="button"
            className="back-link"
            onClick={() => window.location.reload()}
          >
            <ArrowLeft size={16} /> ReUseHub
          </button>

          <span className="eyebrow">
            {isRegister
              ? "JOIN THE COMMUNITY"
              : "GOOD TO SEE YOU AGAIN"}
          </span>

          <h1>
            {isRegister
              ? "Create your account"
              : "Welcome back"}
          </h1>

          <p className="form-subtitle">
            {isRegister
              ? "Create an account to start sharing and reusing."
              : "Log in to continue to your ReUseHub account."}
          </p>

          {isRegister && (
            <label>
              Full name
              <input
                name="name"
                type="text"
                placeholder="Enter your full name"
                required
                autoComplete="name"
              />
            </label>
          )}

          <label>
            Email address

            <div className="input-with-icon">
              <Mail size={18} />

              <input
                name="email"
                type="email"
                placeholder="you@example.com"
                required
                autoComplete="email"
              />
            </div>
          </label>

          <label>
            Password

            <div className="input-with-icon">
              <Lock size={18} />

              <input
                name="password"
                type="password"
                placeholder="Enter your password"
                required
                minLength="6"
                autoComplete={
                  isRegister
                    ? "new-password"
                    : "current-password"
                }
              />
            </div>
          </label>

          {error && (
            <p className="auth-error">{error}</p>
          )}

          <button
            className="primary-btn auth-submit"
            type="submit"
            disabled={loading}
          >
            {loading
              ? "Please wait..."
              : isRegister
                ? "Create account"
                : "Login"}

            {!loading && <ArrowRight size={17} />}
          </button>

          <p className="auth-switch">
            {isRegister
              ? "Already have an account?"
              : "New to ReUseHub?"}

            <button
              type="button"
              onClick={() =>
                setMode(isRegister ? "login" : "register")
              }
            >
              {isRegister
                ? "Log in"
                : "Create an account"}
            </button>
          </p>

          <p className="demo-note">
            Your account is authenticated through the ReUseHub server.
          </p>

        </form>
      </div>

    </section>
  );
}

// SHARE ITEM PAGE
function SharePage({ onSubmit }) {
  const [imagePreview, setImagePreview] = useState("");
  const [imageError, setImageError] = useState("");

  const handleImageChange = event => {
    const file = event.target.files?.[0];

    setImageError("");

    if (!file) {
      setImagePreview("");
      return;
    }

    if (!file.type.startsWith("image/")) {
      setImageError("Please choose an image file.");
      event.target.value = "";
      return;
    }

    if (file.size > 3 * 1024 * 1024) {
      setImageError("Image must be smaller than 3 MB.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setImagePreview(String(reader.result));
    };

    reader.onerror = () => {
      setImageError(
        "Unable to read this image. Please try another file."
      );
    };

    reader.readAsDataURL(file);
  };

  const submitWithImage = event => {
    event.preventDefault();
    onSubmit(event, imagePreview);
  };

  return (
    <section className="page-section form-page">

      <button
        className="back-link"
        type="button"
        onClick={() => window.history.length > 1
          ? window.history.back()
          : window.scrollTo(0, 0)}
      >
        <ArrowLeft size={16} /> Back
      </button>

      <span className="eyebrow">
        GIVE AN ITEM A NEW LIFE
      </span>

      <h1>Share something useful</h1>

      <p className="form-subtitle">
        Add a few details so your community knows what you are offering.
      </p>

      <form className="share-form" onSubmit={submitWithImage}>

        <label>
          Item name
          <input
            name="name"
            placeholder="e.g. Scientific calculator"
            required
            maxLength="70"
          />
        </label>

        <div className="form-row">

          <label>
            Category
            <select name="category" required>
              {categories.map(c => (
                <option key={c.name}>{c.name}</option>
              ))}
            </select>
          </label>

          <label>
            What would you like to do?
            <select name="type">
              <option>Donate</option>
              <option>Borrow</option>
              <option>Lend</option>
              <option>Exchange</option>
            </select>
          </label>

        </div>

        <div className="form-row">

          <label>
            Condition
            <select name="condition">
              <option>Like New</option>
              <option>Excellent</option>
              <option>Good</option>
              <option>Fair</option>
            </select>
          </label>

          <label>
            Location
            <input
              name="location"
              placeholder="e.g. Hyderabad"
              required
            />
          </label>

        </div>

        <label className="upload-label" htmlFor="item-image-upload">
          Item image <span className="optional">(optional)</span>
        </label>

        <div className={`image-upload-box ${imagePreview ? "has-image" : ""}`}>

          <div className="upload-picker">

            <span className="upload-icon">
              <Plus size={25} />
            </span>

            <div className="upload-picker-text">
              <strong>
                {imagePreview
                  ? "Change your item image"
                  : "Choose an image of your item"}
              </strong>

              <span>
                PNG, JPG, JPEG, WEBP or GIF · Maximum 3 MB
              </span>
            </div>

            <input
              id="item-image-upload"
              className="image-file-input"
              type="file"
              accept="image/*"
              onChange={handleImageChange}
            />

          </div>

          {imagePreview && (
            <div className="upload-preview">

              <img
                src={imagePreview}
                alt="Selected item preview"
              />

              <div className="upload-preview-actions">

                <span>
                  <CheckCircle size={15} /> Image selected
                </span>

                <button
                  type="button"
                  onClick={() => {
                    setImagePreview("");

                    const input =
                      document.getElementById("item-image-upload");

                    if (input) input.value = "";
                  }}
                >
                  Remove image
                </button>

              </div>
            </div>
          )}

        </div>

        {imageError && (
          <p className="upload-error">{imageError}</p>
        )}

        <label>
          Or add an image URL
          <span className="optional">(optional)</span>

          <input
            name="image"
            type="url"
            placeholder="https://example.com/item-photo.jpg"
          />
        </label>

        <label>
          Description

          <textarea
            name="description"
            rows="4"
            placeholder="Describe the item, its condition, and any details people should know."
            required
            maxLength="500"
          />
        </label>

        <div className="form-actions">
          <button className="primary-btn" type="submit">
            <Plus size={17} /> Publish item
          </button>
        </div>

      </form>
    </section>
  );
}

// ITEM DETAILS PAGE
function DetailsPage({ item, onBack, onRequest, isOwner }) {
  return (
    <section className="page-section details-page">

      <button className="back-link" onClick={onBack}>
        <ArrowLeft size={16} /> Back to explore
      </button>

      <div className="details-layout">

        <div className="details-image">
          <img src={item.image} alt={item.name} />
        </div>

        <div className="details-content">

          <span className="eyebrow">
            {item.category} · {item.type}
          </span>

          <h1>{item.name}</h1>

          <p className="details-owner">
            Shared by <strong>{item.owner}</strong>
          </p>

          <div className="detail-chips">
            <span>{item.condition}</span>
            <span><MapPin size={14} /> {item.location}</span>
            <span>{item.status}</span>
          </div>

          <h3>About this item</h3>

          <p>
            {item.description ||
              "The owner has not added a description."}
          </p>

          <div className="details-actions">

            {isOwner ? (
              <span className="owner-note">
                This is your listing.
              </span>
            ) : (
              <button className="primary-btn" onClick={onRequest}>
                Request this item <ArrowRight size={17} />
              </button>
            )}

          </div>

          <p className="safety-note">
            Please connect respectfully and agree on a safe public handover location.
          </p>

        </div>
      </div>

    </section>
  );
}

// ACCOUNT PAGE
function AccountPage({
  user,
  myItems,
  incomingRequests,
  myRequests,
  activity,
  onShare,
  onDetails,
  onUpdateRequest,
  onRemove,
  onFavorites,
  onLogout
}) {
  const [tab, setTab] = useState("overview");

  return (
    <section className="page-section account-page">

      <div className="account-heading">

        <div>
          <span className="eyebrow">YOUR REUSEHUB SPACE</span>
          <h1>My account</h1>
          <p>Manage your profile, listings, requests and activity.</p>
        </div>

        <button className="secondary-btn" onClick={onLogout}>
          <LogOut size={16} /> Log out
        </button>

      </div>

      <div className="profile-banner">

        <div className="avatar">
          {user.name.charAt(0).toUpperCase()}
        </div>

        <div>
          <h2>{user.name}</h2>
          <p>{user.email}</p>

          <span className="member-tag">
            <CheckCircle size={13} /> Community member
          </span>
        </div>

      </div>

      <div className="account-stats">

        <div>
          <Package />
          <strong>{myItems.length}</strong>
          <span>My listings</span>
        </div>

        <div>
          <Clock />
          <strong>{myRequests.length}</strong>
          <span>Requests sent</span>
        </div>

        <div>
          <Users />
          <strong>{incomingRequests.length}</strong>
          <span>Requests received</span>
        </div>

      </div>

      <div className="account-tabs">

        <button
          className={tab === "overview" ? "selected" : ""}
          onClick={() => setTab("overview")}
        >
          <LayoutDashboard size={16} /> Overview
        </button>

        <button
          className={tab === "listings" ? "selected" : ""}
          onClick={() => setTab("listings")}
        >
          <Package size={16} /> My listings
        </button>

        <button
          className={tab === "requests" ? "selected" : ""}
          onClick={() => setTab("requests")}
        >
          <Users size={16} /> Requests
        </button>

        <button
          className={tab === "history" ? "selected" : ""}
          onClick={() => setTab("history")}
        >
          <History size={16} /> History
        </button>

      </div>

      {/* OVERVIEW */}
      {tab === "overview" && (

        <div className="account-grid">

          <div className="account-panel">

            <div className="panel-heading">
              <h3>My recent listings</h3>

              <button onClick={() => setTab("listings")}>
                View all
              </button>
            </div>

            {myItems.length ? (
              myItems.slice(0, 3).map(item => (
                <div className="mini-item" key={item.id}>

                  <img src={item.image} alt="" />

                  <div>
                    <strong>{item.name}</strong>
                    <span>{item.type} · {item.status}</span>
                  </div>

                  <button onClick={() => onDetails(item)}>
                    View
                  </button>

                </div>
              ))
            ) : (
              <EmptyState
                text="You haven't shared any items yet."
                action="Share your first item"
                onClick={onShare}
              />
            )}

          </div>

          <div className="account-panel">

            <div className="panel-heading">
              <h3>Quick actions</h3>
            </div>

            <button className="quick-action" onClick={onShare}>
              <Plus /> Share a new item <ArrowRight />
            </button>

            <button className="quick-action" onClick={onFavorites}>
              <Heart /> View favourites <ArrowRight />
            </button>

            <button
              className="quick-action"
              onClick={() => setTab("requests")}
            >
              <Users /> Manage requests <ArrowRight />
            </button>

          </div>

        </div>
      )}

      {/* LISTINGS */}
      {tab === "listings" && (

        <div className="account-panel">

          <div className="panel-heading">

            <h3>Items shared by you</h3>

            <button className="small-primary" onClick={onShare}>
              <Plus size={15} /> Add item
            </button>

          </div>

          {myItems.length ? (
            myItems.map(item => (
              <div className="listing-row" key={item.id}>

                <img src={item.image} alt="" />

                <div className="listing-main">
                  <strong>{item.name}</strong>

                  <span>
                    {item.category} · {item.type} · {item.condition}
                  </span>
                </div>

                <span className="status-pill">
                  {item.status}
                </span>

                <button
                  className="icon-action"
                  onClick={() => onRemove(item.id)}
                  title="Remove listing"
                >
                  <Trash2 size={17} />
                </button>

              </div>
            ))
          ) : (
            <EmptyState
              text="Your listings will appear here."
              action="Share an item"
              onClick={onShare}
            />
          )}

        </div>
      )}

      {/* REQUESTS */}
      {tab === "requests" && (

        <div className="requests-grid">

          <div className="account-panel">

            <h3>Requests received</h3>

            {incomingRequests.length ? (
              incomingRequests.map(r => (
                <div className="request-row" key={r.id}>

                  <div>
                    <strong>{r.itemName}</strong>

                    <span>
                      Requested by {r.requester} · {r.date}
                    </span>

                    <span className={`request-status ${r.status.toLowerCase()}`}>
                      {r.status}
                    </span>
                  </div>

                  {r.status === "Pending" && (
                    <div className="request-buttons">

                      <button
                        onClick={() =>
                          onUpdateRequest(r.id, "Accepted")
                        }
                      >
                        Accept
                      </button>

                      <button
                        onClick={() =>
                          onUpdateRequest(r.id, "Declined")
                        }
                      >
                        Decline
                      </button>

                    </div>
                  )}

                </div>
              ))
            ) : (
              <p className="muted-empty">
                No requests received yet.
              </p>
            )}

          </div>

          <div className="account-panel">

            <h3>Requests you sent</h3>

            {myRequests.length ? (
              myRequests.map(r => (
                <div className="request-row" key={r.id}>

                  <div>
                    <strong>{r.itemName}</strong>

                    <span>
                      Owner: {r.owner} · {r.date}
                    </span>

                    <span className={`request-status ${r.status.toLowerCase()}`}>
                      {r.status}
                    </span>
                  </div>

                </div>
              ))
            ) : (
              <p className="muted-empty">
                You haven't requested any items.
              </p>
            )}

          </div>

        </div>
      )}

      {/* HISTORY */}
      {tab === "history" && (

        <div className="account-panel">

          <h3>Recent activity</h3>

          {activity.length ? (
            activity.map(a => (
              <div className="history-row" key={a.id}>

                <span className="history-icon">
                  <History size={17} />
                </span>

                <div>
                  <strong>
                    {a.message}
                    {a.itemName ? `: ${a.itemName}` : ""}
                  </strong>

                  <span>{a.date}</span>
                </div>

              </div>
            ))
          ) : (
            <p className="muted-empty">
              Your account activity will appear here.
            </p>
          )}

        </div>
      )}

    </section>
  );
}

// EMPTY STATE
function EmptyState({ text, action, onClick }) {
  return (
    <div className="empty-account">

      <Package size={28} />

      <p>{text}</p>

      <button onClick={onClick}>
        {action}
      </button>

    </div>
  );
}

// HOW IT WORKS PAGE
function HowPage({ onShare }) {
  return (
    <section className="how-section" id="how-it-works">

      <div className="section-heading centered">

        <span className="eyebrow">
          SIMPLE AND MEANINGFUL
        </span>

        <h2>How ReUseHub works</h2>

        <p>
          Three simple steps to make sharing a habit.
        </p>

      </div>

      <div className="steps-grid">

        <div className="step-card">
          <div className="step-icon"><Plus /></div>
          <span>01</span>
          <h3>Share an item</h3>
          <p>
            List things you no longer need and give them another life.
          </p>
        </div>

        <div className="step-card">
          <div className="step-icon"><Search /></div>
          <span>02</span>
          <h3>Discover resources</h3>
          <p>
            Find useful resources shared by people in your community.
          </p>
        </div>

        <div className="step-card">
          <div className="step-icon"><HandHeart /></div>
          <span>03</span>
          <h3>Connect and reuse</h3>
          <p>
            Request, borrow, exchange or donate and build trust.
          </p>
        </div>

      </div>

      <div className="cta-section">

        <div>
          <span className="eyebrow">
            BE PART OF THE CHANGE
          </span>

          <h2>Have something to share?</h2>

          <p>
            Your unused items could make someone's day.
          </p>
        </div>

        <button className="cta-btn" onClick={onShare}>
          Start sharing <ArrowRight size={18} />
        </button>

      </div>

    </section>
  );
}

export default App;
