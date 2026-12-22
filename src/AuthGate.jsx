
import { useEffect, useState } from "react";
import { supabase } from "./supabase";

export default function AuthGate({ Dashboard }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [accountLoading, setAccountLoading] = useState(false);

  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [restaurantName, setRestaurantName] = useState("");

  const [restaurant, setRestaurant] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  // Check login status and listen for authentication changes
  useEffect(() => {
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) setError(error.message);
      setSession(data?.session || null);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Find the restaurant belonging to the logged-in owner
  useEffect(() => {
    if (!session) {
      setRestaurant(null);
      return;
    }

    let cancelled = false;

    async function loadRestaurant() {
      setAccountLoading(true);
      setError("");

      const { data: membership, error: membershipError } =
        await supabase
          .from("restaurant_members")
          .select("restaurant_id")
          .eq("user_id", session.user.id)
          .limit(1)
          .maybeSingle();

      if (cancelled) return;

      if (membershipError) {
        setError(membershipError.message);
        setAccountLoading(false);
        return;
      }

      if (!membership) {
        setRestaurant(null);
        setAccountLoading(false);
        return;
      }

      const { data: restaurantData, error: restaurantError } =
        await supabase
          .from("restaurants")
          .select("id, name")
          .eq("id", membership.restaurant_id)
          .maybeSingle();

      if (cancelled) return;

      if (restaurantError) {
        setError(restaurantError.message);
      } else {
        setRestaurant(restaurantData);
      }

      setAccountLoading(false);
    }

    loadRestaurant();

    return () => {
      cancelled = true;
    };
  }, [session, refreshKey]);

  // Login or register an owner account
  async function handleAuthentication(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (mode === "signup") {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      });

      if (error) {
        setError(error.message);
        return;
      }

      if (data.session) {
        setSession(data.session);
        setMessage("Account created successfully.");
      } else {
        setMessage(
          "Registration successful. Please confirm your email, then log in."
        );
        setMode("login");
      }

      return;
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      setError(error.message);
      return;
    }

    setSession(data.session);
  }

  // Create a restaurant for the authenticated owner
  async function handleCreateRestaurant(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    const { data, error } = await supabase.rpc(
      "create_restaurant_for_current_user",
      {
        p_restaurant_name: restaurantName.trim(),
      }
    );

    if (error) {
      setError(error.message);
      return;
    }

    if (data) {
      setMessage("Restaurant created successfully.");
      setRefreshKey((value) => value + 1);
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setSession(null);
    setRestaurant(null);
    setError("");
    setMessage("");
  }

  const pageStyle = {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#f4f6fb",
    padding: "20px",
    fontFamily: "Arial, sans-serif",
  };

  const cardStyle = {
    width: "100%",
    maxWidth: "420px",
    background: "#ffffff",
    padding: "32px",
    borderRadius: "14px",
    boxShadow: "0 8px 30px rgba(0,0,0,0.08)",
  };

  const inputStyle = {
    width: "100%",
    padding: "12px",
    marginTop: "7px",
    marginBottom: "17px",
    border: "1px solid #d5d9e2",
    borderRadius: "7px",
    boxSizing: "border-box",
    fontSize: "15px",
  };

  const buttonStyle = {
    width: "100%",
    padding: "13px",
    background: "#315bea",
    color: "white",
    border: "none",
    borderRadius: "7px",
    fontSize: "15px",
    fontWeight: "bold",
    cursor: "pointer",
  };

  if (loading || accountLoading) {
    return (
      <div style={pageStyle}>
        <h3>Loading your restaurant account...</h3>
      </div>
    );
  }

  // Not logged in: show login or registration
  if (!session) {
    return (
      <div style={pageStyle}>
        <div style={cardStyle}>
          <h2 style={{ marginTop: 0 }}>Restaurant POS</h2>
          <p style={{ color: "#687083" }}>
            {mode === "login"
              ? "Owner Login"
              : "Create Your Owner Account"}
          </p>

          {error && (
            <p style={{ color: "#d32f2f" }}>{error}</p>
          )}

          {message && (
            <p style={{ color: "#16803c" }}>{message}</p>
          )}

          <form onSubmit={handleAuthentication}>
            <label>Email Address</label>
            <input
              style={inputStyle}
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter your email"
              required
            />

            <label>Password</label>
            <input
              style={inputStyle}
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              minLength={6}
              required
            />

            <button style={buttonStyle} type="submit">
              {mode === "login" ? "Login" : "Create Account"}
            </button>
          </form>

          <p style={{ textAlign: "center", marginBottom: 0 }}>
            {mode === "login"
              ? "New restaurant owner? "
              : "Already have an account? "}

            <button
              type="button"
              onClick={() => {
                setMode(mode === "login" ? "signup" : "login");
                setError("");
                setMessage("");
              }}
              style={{
                border: "none",
                background: "none",
                color: "#315bea",
                cursor: "pointer",
                fontWeight: "bold",
              }}
            >
              {mode === "login" ? "Register" : "Login"}
            </button>
          </p>
        </div>
      </div>
    );
  }

  // Logged in but no restaurant has been registered yet
  if (!restaurant) {
    return (
      <div style={pageStyle}>
        <div style={cardStyle}>
          <h2>Register Your Restaurant</h2>
          <p style={{ color: "#687083" }}>
            Enter your restaurant name to set up your management account.
          </p>

          {error && (
            <p style={{ color: "#d32f2f" }}>{error}</p>
          )}

          {message && (
            <p style={{ color: "#16803c" }}>{message}</p>
          )}

          <form onSubmit={handleCreateRestaurant}>
            <label>Restaurant Name</label>
            <input
              style={inputStyle}
              value={restaurantName}
              onChange={(event) =>
                setRestaurantName(event.target.value)
              }
              placeholder="Enter restaurant name"
              minLength={2}
              maxLength={100}
              required
            />

            <button style={buttonStyle} type="submit">
              Register Restaurant
            </button>
          </form>

          <button
            type="button"
            onClick={handleLogout}
            style={{
              width: "100%",
              marginTop: "15px",
              padding: "10px",
              border: "none",
              background: "transparent",
              cursor: "pointer",
            }}
          >
            Logout
          </button>
        </div>
      </div>
    );
  }

  // Authenticated owner with a registered restaurant
 return (
  <Dashboard
    restaurant={restaurant}
    userEmail={session.user.email}
    onLogout={handleLogout}
  />
);
}