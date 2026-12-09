import { useEffect } from "react";
import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import Admin from "./pages/Admin.jsx";
import Capital from "./pages/Capital.jsx";
import Countries from "./pages/Countries.jsx";
import Country from "./pages/Country.jsx";
import Home from "./pages/Home.jsx";
import Manage from "./pages/Manage.jsx";
import PasswordRecovery from "./pages/PasswordRecovery.jsx";
import PartyManage from "./pages/PartyManage.jsx";
import PartyReview from "./pages/PartyReview.jsx";
import Tonight from "./pages/Tonight.jsx";
import PartyBrowse from "./pages/PartyBrowse.jsx";
import PartyDetail from "./pages/PartyDetail.jsx";
import PartyOrganizer from "./pages/PartyOrganizer.jsx";
import PartyTip from "./pages/PartyTip.jsx";
import { countryDocument } from "./lib/countries.js";
import { headAction, SITE_ORIGIN } from "./lib/routeHead.js";
import { tonightPathForRoute } from "./lib/barAnchor.js";
import { releaseFeatureEnabled } from "./lib/releaseFeatures.js";

const PAGE_META = {
  "/": {
    title: "Find Your Next Latin Party | GO LATIN",
    description: "Find Latin parties and socials by city and local date.",
    canonical: `${SITE_ORIGIN}/`,
  },
  "/tonight": {
    title: "Latin parties today | GO LATIN",
    description: "Find Latin parties and socials happening today in your city.",
    canonical: `${SITE_ORIGIN}/tonight`,
  },
};

function RouteHead() {
  const { pathname } = useLocation();

  useEffect(() => {
    const canonical = document.querySelector('link[rel="canonical"]')?.href ?? "";
    if (headAction(pathname, canonical) === "keep") return;
    document.querySelector('meta[name="description"]')?.remove();
    document.querySelectorAll('link[rel="canonical"]').forEach((node) => node.remove());
    document.querySelectorAll('meta[property^="og:"]').forEach((node) => node.remove());
    document.querySelectorAll('meta[name^="twitter:"]').forEach((node) => node.remove());
    document.querySelectorAll('script[type="application/ld+json"]').forEach((node) => node.remove());
    const country = countryDocument(pathname);
    if (country) {
      if (country.title) document.title = country.title;
      setRobots(country.robots);
      return;
    }
    document.title = "Go Latin";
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

function setRobots(content) {
  document.querySelector('meta[name="robots"]')?.remove();
  if (!content) return;
  const robots = document.createElement("meta");
  robots.setAttribute("name", "robots");
  robots.setAttribute("content", content);
  document.head.appendChild(robots);
}

function NotFound() {
  return (
    <main className="wrap detail">
      <h1>Not found</h1>
      <p className="lede">This page is not listed.</p>
    </main>
  );
}

function ComingSoon() {
  return (
    <main className="wrap detail">
      <h1>Coming soon</h1>
      <p className="lede">This feature is not available during the BAR MVP.</p>
      <Link to="/">Explore bars</Link>
    </main>
  );
}

function PublicSkin() {
  const { pathname, search } = useLocation();
  const agenda = pathname === "/" || /^\/parties(?:\/|$)/.test(pathname)
    || (pathname === "/tonight" && new URLSearchParams(search).get("view") !== "bars");
  useEffect(() => {
    document.body.classList.toggle("agenda-skin", agenda);
    return () => document.body.classList.remove("agenda-skin");
  }, [agenda]);
  useEffect(() => {
    document.body.classList.toggle("latin-public-page", pathname === "/" || pathname === "/parties" || /^\/parties\/[0-9a-f-]{36}$/.test(pathname) || (pathname === "/tonight" && new URLSearchParams(search).get("view") !== "bars"));
    return () => document.body.classList.remove("latin-public-page");
  }, [pathname, search]);
  return null;
}

export default function App() {
  const { pathname, search } = useLocation();
  return (
    <>
      <RouteHead />
      <PublicSkin />
      {(pathname === "/" || pathname === "/parties" || /^\/parties\/[0-9a-f-]{36}$/.test(pathname) || (pathname === "/tonight" && new URLSearchParams(search).get("view") !== "bars")) ? <header translate="no" className="top latin-home-header"><div className="wrap">
        <Link className="brand" to="/" aria-label="GO LATIN home"><span className="beat" aria-hidden="true"><i /><i /><i /><i /></span>GO LATIN</Link>
        <nav aria-label="Main"><Link to="/parties">Explore</Link><Link to="/parties/tip">Send a tip</Link><Link className="tip" to="/parties/add">Add a Party</Link></nav>
      </div></header> : <header className="top">
        <Link to="/" className="brand-link">
          <span className="agenda-beat" aria-hidden="true"><i /><i /><i /><i /></span><span className="brand-name">GO LATIN</span>
          <span className="brand-tag">Global Latin Dance Night</span>
        </Link>
        <span className="agenda-navigation">
          <Link className="top-note" to="/tonight?view=bars">BAR directory</Link>
          <Link className="top-tonight" to={tonightPathForRoute(pathname, search)}>Tonight</Link>
          <Link className="agenda-tip" to="/parties/tip">Send a tip</Link>
          <Link className="agenda-add" to="/parties/add">Add a Party</Link>
        </span>
      </header>}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/tonight" element={new URLSearchParams(search).get("view") === "bars" ? <Tonight /> : <PartyBrowse today />} />
        <Route path="/country" element={<Countries />} />
        <Route path="/country/:slug" element={<Country />} />
        <Route path="/c//party" element={<ComingSoon />} />
        <Route path="/c/:id/party" element={releaseFeatureEnabled("quickParties")
          ? <Navigate to="/admin/party" replace /> : <ComingSoon />} />
        <Route path="/c/:id" element={<Capital />} />
        <Route path="/parties" element={<PartyBrowse />} />
        <Route path="/parties/add" element={<PartyOrganizer />} />
        <Route path="/parties/tip" element={<PartyTip key={search} />} />
        <Route path="/parties/:id" element={<PartyDetail />} />
        <Route path="/p/:id" element={<NotFound />} />
        <Route path="/admin" element={<Manage />} />
        <Route path="/admin/reset-password" element={releaseFeatureEnabled("passwordRecovery")
          ? <PasswordRecovery /> : <ComingSoon />} />
        <Route path="/admin/party" element={<PartyManage />} />
        <Route path="/admin/party/review" element={<PartyReview />} />
        <Route path="/admin/ads" element={<NotFound />} />
        <Route path="/admin/:id" element={<Admin />} />
      </Routes>
    </>
  );
}
