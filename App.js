import React, { useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { get, ref, set } from "firebase/database";
import AddResource from "./components/AddResource";
import Chat from "./components/Chat";
import ResourceList from "./components/ResourceList";
import SplashScreen from "./components/SplashScreen";
import { auth, db } from "./firebase";
import "./App.css";

function App() {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [username, setUsername] = useState("");
  const [role, setRole] = useState("");
  const [tempName, setTempName] = useState("");
  const [tempPhotoData, setTempPhotoData] = useState("");
  const [profilePic, setProfilePic] = useState("");
  const [darkMode, setDarkMode] = useState(false);

  const [authMode, setAuthMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authMessage, setAuthMessage] = useState("");

  useEffect(() => {
    const savedTheme = localStorage.getItem("darkMode");
    if (savedTheme === "true") {
      setDarkMode(true);
      document.body.classList.add("dark");
    }

    const timer = setTimeout(() => {
      setLoading(false);
    }, 2000);

    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser || null);
      setAuthError("");
      setAuthMessage("");

      if (!currentUser) {
        setUsername("");
        setRole("");
        setProfilePic("");
        setTempName("");
        setTempPhotoData("");
        return;
      }

      const snap = await get(ref(db, `users/${currentUser.uid}`));
      if (snap.exists()) {
        const data = snap.val() || {};
        setUsername(data.username || "");
        setRole(data.role || "");
        setProfilePic(data.profilePic || "");
        setTempName(data.username || "");
        setTempPhotoData(data.profilePic || "");
      } else {
        setUsername("");
        setRole("");
        setProfilePic("");
        setTempName("");
        setTempPhotoData("");
      }
    });

    return () => {
      unsub();
      clearTimeout(timer);
    };
  }, []);

  const toggleDarkMode = () => {
    document.body.classList.toggle("dark");
    const next = !darkMode;
    setDarkMode(next);
    localStorage.setItem("darkMode", String(next));
  };

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setAuthError("Please enter email and password.");
      setAuthMessage("");
      return;
    }

    try {
      setAuthLoading(true);
      setAuthError("");
      setAuthMessage("");
      await signInWithEmailAndPassword(auth, email.trim(), password);
      setPassword("");
    } catch (error) {
      setAuthError(error.message || "Unable to sign in.");
      setAuthMessage("");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignup = async () => {
    if (!email.trim() || !password || !confirmPassword) {
      setAuthError("Please complete all signup fields.");
      setAuthMessage("");
      return;
    }

    if (password.length < 6) {
      setAuthError("Password must be at least 6 characters.");
      setAuthMessage("");
      return;
    }

    if (password !== confirmPassword) {
      setAuthError("Passwords do not match.");
      setAuthMessage("");
      return;
    }

    try {
      setAuthLoading(true);
      setAuthError("");
      setAuthMessage("");
      await createUserWithEmailAndPassword(auth, email.trim(), password);
      setPassword("");
      setConfirmPassword("");
    } catch (error) {
      setAuthError(error.message || "Unable to create account.");
      setAuthMessage("");
    } finally {
      setAuthLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!email.trim()) {
      setAuthError("Enter your email first to reset password.");
      setAuthMessage("");
      return;
    }

    try {
      setAuthLoading(true);
      setAuthError("");
      await sendPasswordResetEmail(auth, email.trim());
      setAuthMessage("Password reset email sent. Check your inbox.");
    } catch (error) {
      setAuthError(error.message || "Unable to send reset email.");
      setAuthMessage("");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  const handleProfileImagePick = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select an image file.");
      return;
    }

    if (file.size > 1024 * 1024) {
      alert("Please select an image smaller than 1 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setTempPhotoData(typeof reader.result === "string" ? reader.result : "");
    };
    reader.readAsDataURL(file);
  };

  const saveProfile = async () => {
    if (!tempName.trim() || !role) {
      alert("Please enter username and select role");
      return;
    }

    await set(ref(db, `users/${user.uid}`), {
      username: tempName.trim(),
      role,
      email: user.email || "",
      profilePic: tempPhotoData || "",
    });

    setUsername(tempName.trim());
    setProfilePic(tempPhotoData || "");
  };

  if (loading) {
    return <SplashScreen />;
  }

  if (!user) {
    return (
      <div className="container">
        <div className="card auth-card">
          <h1>Welcome to UNI-SHARE</h1>
          <p className="muted">Sign in with your email to access the campus network.</p>

          <div className="auth-switch">
            <button
              type="button"
              className={`option ${authMode === "login" ? "active" : ""}`}
              onClick={() => {
                setAuthMode("login");
                setAuthError("");
                setAuthMessage("");
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`option ${authMode === "signup" ? "active" : ""}`}
              onClick={() => {
                setAuthMode("signup");
                setAuthError("");
                setAuthMessage("");
              }}
            >
              Create Account
            </button>
          </div>

          <input
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {authMode === "signup" && (
            <input
              type="password"
              placeholder="Confirm password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          )}

          {authMode === "login" && (
            <button
              type="button"
              className="text-btn"
              onClick={handlePasswordReset}
              disabled={authLoading}
            >
              Forgot password?
            </button>
          )}

          {authMessage && <p className="success-text">{authMessage}</p>}
          {authError && <p className="error-text">{authError}</p>}

          <button
            onClick={authMode === "login" ? handleLogin : handleSignup}
            disabled={authLoading}
          >
            {authLoading ? "Please wait..." : authMode === "login" ? "Sign In" : "Create Account"}
          </button>
        </div>
      </div>
    );
  }

  if (!username || !role) {
    return (
      <div className="container">
        <div className="card profile-card">
          <h1>Setup Profile</h1>
          <p className="muted">Choose your display name and role to continue.</p>

          <input
            placeholder="Enter username"
            value={tempName}
            onChange={(e) => setTempName(e.target.value)}
          />
          <input
            type="file"
            accept="image/*"
            onChange={handleProfileImagePick}
          />
          <p className="muted small">Optional: choose an image from your gallery (max 1 MB).</p>

          {tempPhotoData && (
            <div className="profile-preview-wrap">
              <img src={tempPhotoData} alt="Profile preview" className="profile-avatar" />
            </div>
          )}

          <div className="role-grid">
            <button
              type="button"
              className={`role-tile ${role === "student" ? "active" : ""}`}
              onClick={() => setRole("student")}
            >
              <span className="role-text">Student</span>
            </button>

            <button
              type="button"
              className={`role-tile ${role === "faculty" ? "active" : ""}`}
              onClick={() => setRole("faculty")}
            >
              <span className="role-text">Faculty</span>
            </button>
          </div>

          <button onClick={saveProfile}>Save Profile</button>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="app-header">
        <h1 className="app-title">UNI-SHARE</h1>
        <p className="app-subtitle">Borrow. Share. Connect.</p>
      </div>

      <div className="card status-card">
        <div className="status-user">
          {profilePic ? (
            <img
              src={profilePic}
              alt={`${username} profile`}
              className="profile-avatar"
              onError={() => setProfilePic("")}
            />
          ) : (
            <div className="profile-avatar profile-avatar-fallback">
              {(username?.trim()?.[0] || "U").toUpperCase()}
            </div>
          )}
          <p>
            Logged in as <b>{username}</b> ({role}) - {user.email}
          </p>
        </div>
        <div className="status-actions">
          <button className="btn-secondary" onClick={toggleDarkMode}>
            {darkMode ? "Light Mode" : "Dark Mode"}
          </button>
          <button className="btn-secondary" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>

      <div className="app-layout">
        <div className="main-column">
          <AddResource user={user.uid} username={username} role={role} />
          <ResourceList user={user.uid} username={username} role={role} />
        </div>
        <aside className="chat-column">
          <div className="card chat-panel">
            <h2>Campus Chat</h2>
            <p className="muted">Live discussion with everyone in the platform.</p>
            <Chat username={username} />
          </div>
        </aside>
      </div>
    </div>
  );
}

export default App;
