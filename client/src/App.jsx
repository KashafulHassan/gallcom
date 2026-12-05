import { useEffect, useState } from "react";
import { api } from "./api/client.js";
import Auth from "./pages/Auth.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import "./theme.css";

export default function App() {
  const [user, setUser] = useState(undefined); // undefined = checking, null = logged out

  useEffect(() => {
    api.me().then((d) => setUser(d.user)).catch(() => setUser(null));
  }, []);

  async function logout() {
    await api.logout().catch(() => {});
    setUser(null);
  }

  if (user === undefined) return <div className="app-shell muted">Loading...</div>;
  if (user === null) return <Auth onAuthed={setUser} />;
  return <Dashboard user={user} onLogout={logout} />;
}