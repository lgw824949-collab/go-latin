import { useEffect } from "react";
import { Link, Route, Routes, useLocation } from "react-router-dom";
import Admin from "./pages/Admin.jsx";
import Capital from "./pages/Capital.jsx";
import Home from "./pages/Home.jsx";
import Manage from "./pages/Manage.jsx";
import Tonight from "./pages/Tonight.jsx";
import { headAction } from "./lib/routeHead.js";

const SITE_ORIGIN = "https://go-latin.vercel.app";
const PAGE_META = {
  "/": {
    title: "Latin bars in capital cities | Go Latin",
    description: "Bachata, Kizomba, and Salsa bars in capital cities.",
    canonical: `${SITE_ORIGIN}/`,
  },
  "/tonight": {
    title: "Explore Latin Bars | GO LATIN",
    description: "Explore Latin bars by city. Official website and Instagram links are included when they are stored.",
    canonical: `${SITE_ORIGIN}/tonight`,
  },
};

function RouteHead() {
  const { pathname } = useLocation();

  useEffect(() => {
    const canonical = document.querySelector('link[rel="canonical"]')?.href ?? "";
    if (headAction(pathname, canonical) === "keep") return;
    document.title = "Go Latin";
    document.querySelector('meta[name="description"]')?.remove();
    document.querySelectorAll('link[rel="canonical"]').forEach((node) => node.remove());
    document.querySelectorAll('meta[property^="og:"]').forEach((node) => node.remove());
    document.querySelectorAll('meta[name^="twitter:"]').forEach((node) => node.remove());
    document.querySelectorAll('script[type="application/ld+json"]').forEach((node) => node.remove());
    const page = PAGE_META[pathname];
    if (!page) return;
    document.querySelector('meta[name="robots"]')?.remove();
    document.title = page.title;
    const description = document.createElement("meta");
    description.setAttribute("name", "description");
    description.setAttribute("content", page.description);
    document.head.appendChild(description);
    const link = document.createElement("link");
    link.setAttribute("rel", "canonical");
    link.setAttribute("href", page.canonical);
    document.head.appendChild(link);
  }, [pathname]);

  return null;
}

function NotFound() {
  return (
    <main className="wrap detail">
      <h1>Not found</h1>
      <p className="lede">This page is not listed.</p>
    </main>
  );
}

export default function App() {
  return (
    <>
      <RouteHead />
      <header className="top">
        <Link to="/">Go Latin</Link>
        <span>
          <span className="top-note">Capital bars</span>
          <Link className="top-tonight" to="/tonight">Tonight</Link>
        </span>
      </header>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/tonight" element={<Tonight />} />
        <Route path="/c/:id" element={<Capital />} />
        <Route path="/parties" element={<NotFound />} />
        <Route path="/parties/:id" element={<NotFound />} />
        <Route path="/p/:id" element={<NotFound />} />
        <Route path="/admin" element={<Manage />} />
        <Route path="/admin/party" element={<NotFound />} />
        <Route path="/admin/ads" element={<NotFound />} />
        <Route path="/admin/:id" element={<Admin />} />
      </Routes>
    </>
  );
}
