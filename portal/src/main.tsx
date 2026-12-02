import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import App from "./App";
import { StoreProvider } from "./store";
import { AuthProvider } from "./auth";
import About from "./pages/About";
import SignUp from "./pages/SignUp";
import "./styles.css";
import "./public.css";

// Restart the sign-up flow whenever its link changes (e.g. ?as=family → ?as=amatya).
function SignUpRoute() {
  const { search } = useLocation();
  return <SignUp key={search} />;
}

// The folder the portal lives in ("" at a domain root, "/amatya" in a sub-folder), from <base href>.
const basename = new URL(document.baseURI).pathname.replace(/\/+$/, "");
// Old links such as /amatya/#/about → /amatya/about
if (location.hash.startsWith("#/")) history.replaceState(null, "", basename + location.hash.slice(1));

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter basename={basename}>
      <Routes>
        {/* Public pages: no sign-in needed */}
        <Route path="/about" element={<About />} />
        <Route path="/signup" element={<SignUpRoute />} />
        {/* Everything else is the signed-in portal */}
        <Route
          path="/*"
          element={
            <AuthProvider>
              <StoreProvider>
                <App />
              </StoreProvider>
            </AuthProvider>
          }
        />
      </Routes>
    </BrowserRouter>
  </StrictMode>
);
