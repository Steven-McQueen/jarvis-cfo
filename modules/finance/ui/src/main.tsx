import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "@fontsource-variable/geologica/shrp.css";
import "@fontsource/atkinson-hyperlegible-mono/400.css";
import "./index.css";


createRoot(document.getElementById("root")!).render(<App />);
