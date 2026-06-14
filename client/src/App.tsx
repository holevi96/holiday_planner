import { useState } from "react";
import { getToken, setToken } from "./lib/api";
import Login from "./pages/Login";
import Planner from "./pages/Planner";

export default function App() {
  const [authed, setAuthed] = useState(!!getToken());

  function onLogin(token: string) {
    setToken(token);
    setAuthed(true);
  }
  function onLogout() {
    setToken(null);
    setAuthed(false);
  }

  return authed ? <Planner onLogout={onLogout} /> : <Login onLogin={onLogin} />;
}
