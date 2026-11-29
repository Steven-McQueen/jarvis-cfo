import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { JARVIS_LOCAL_MODE } from "./config/localMode";

// Inside AlphaStream Intelligence the finance app shares the window with the
// app's own sidebar, so it uses the compact density from index.css.
if (JARVIS_LOCAL_MODE) document.documentElement.classList.add("density-compact");

createRoot(document.getElementById("root")!).render(<App />);
