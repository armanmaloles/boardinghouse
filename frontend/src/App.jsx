import React, { useEffect, useState } from "react";
import { Route, Routes } from "react-router";
import Login from "./pages/login";
import Dashboard from "./pages/dashboard";
import ThemeContext from "./theme";
import "./index.css";

const App = () => {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("theme") || "light";
    } catch (error) {
      console.log(error)
      return "light";
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") root.classList.add("theme-dark");
    else root.classList.remove("theme-dark");
    try {
      localStorage.setItem("theme", theme);
    } catch (e) {
      console.log(e)
    }
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === "dark" ? "light" : "dark"));

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      <div>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/dashboard" element={<Dashboard />} />
        </Routes>
      </div>
    </ThemeContext.Provider>
  );
};

export default App;