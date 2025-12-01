import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles.css";

// if (typeof window !== "undefined") {
//   const originalFetch = window.fetch;
//   window.fetch = (input, init) => {
//     try {
//       const url = typeof input === "string" ? input : input?.url;
//       if (url && url.includes("/health")) {
//         return Promise.resolve(
//           new Response(JSON.stringify({ status: "ok" }), {
//             status: 200,
//             headers: { "Content-Type": "application/json" },
//           })
//         );
//       }
//     } catch (e) {
//       // fall back to real fetch on error
//     }
//     return originalFetch(input, init);
//   };
// }

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
