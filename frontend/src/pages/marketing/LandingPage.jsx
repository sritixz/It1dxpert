// Public landing page — lives at "/". Logged-out visitors see "Log in" /
// "Create account"; logged-in visitors see a "Go to Dashboard" CTA instead
// (see Navbar below), so there's no forced redirect away from a page
// someone might land on directly (e.g. from a shared link).

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity, ClipboardList, LineChart, Pill, Award, Users,
  ShieldCheck, Building2, ArrowRight, Flame, Menu, X, CheckCircle2,
  Stethoscope, Play, Pause, Mail, Phone, MapPin,
  ChevronLeft, ChevronRight, Sparkles, Star, HeartPulse, Clock,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { HOME_PATH_BY_ROLE } from "../../config/navConfig.js";
import heroSlide1 from "../../assets/hero-slide-1.jpg";
import heroSlide2 from "../../assets/hero-slide-2.jpg";
import heroSlide3 from "../../assets/hero-slide-3.jpg";
import { BackgroundBlobs } from "./BackgroundBlobs.jsx";
import { Reveal } from "../../components/ui/Reveal.jsx";
import { AnimatedStat } from "./AnimatedStat.jsx";

const HERO_SLIDES = [
  {
    id: "cgm-tracking",
    image: heroSlide1,
    badge: "Smart Glucose & CGM",
    title: "Every reading in one steady view",
    description:
      "Log fingerstick or CGM readings in seconds and watch your 70–180 mg/dL time-in-range trends come into focus.",
    highlight: "70–180 mg/dL Target Band",
  },
  {
    id: "connected-care",
    image: heroSlide2,
    badge: "Doctor & Patient Sync",
    title: "Real-time care between clinic visits",
    description:
      "Your endocrinologist sees out-of-range alerts, medication adherence, and 7-day reports before you even walk in.",
    highlight: "24/7 Care Team Visibility",
  },
  {
    id: "balanced-living",
    image: heroSlide3,
    badge: "Nutrition, Insulin & AI",
    title: "Balanced meals, dosing & active days",
    description:
      "Pair meal carbs, insulin doses, and daily movement with CareAI insights built for Type 1 Diabetes.",
    highlight: "AI-Assisted Daily Logging",
  },
];

const HIGHLIGHT_PILLARS = [
  {
    icon: ClipboardList,
    title: "Daily Logging",
    subtitle: "Glucose, insulin, meals & activity logged in seconds.",
    bgClass: "bg-[#D9EFEA]",
    iconBg: "bg-[#006766] text-white",
    borderHover: "hover:border-[#006766]/40",
    link: "/register",
  },
  {
    icon: HeartPulse,
    title: "24/7 Care Sync",
    subtitle: "Real-time doctor alerts & 70–180 mg/dL target monitoring.",
    bgClass: "bg-[#FDF0DB]",
    iconBg: "bg-[#C2831F] text-white",
    borderHover: "hover:border-[#C2831F]/40",
    link: "/login",
  },
  {
    icon: Sparkles,
    title: "CareAI & Streaks",
    subtitle: "AI carb estimation, medication adherence & daily badges.",
    bgClass: "bg-[#E7F5DC]",
    iconBg: "bg-[#2F9E6E] text-white",
    borderHover: "hover:border-[#2F9E6E]/40",
    link: "/register",
  },
];

const FEATURES = [
  {
    icon: ClipboardList,
    category: "Patients",
    title: "Daily logging, made simple",
    body: "Glucose, insulin, meals, and activity — logged in seconds, organized into one daily view.",
    tone: "bg-[#E4F2F0] text-[#006766]",
  },
  {
    icon: LineChart,
    category: "Patients",
    title: "Glucose trends & insights",
    body: "Time-in-range, averages, and standard clinical metrics like GMI, tracked over 7, 14, 30, or 90 days.",
    tone: "bg-[#FDF0DB] text-[#C2831F]",
  },
  {
    icon: Pill,
    category: "Patients",
    title: "Medications & adherence",
    body: "Schedules, reminders, and an adherence score that shows exactly how consistent the week has been.",
    tone: "bg-[#E7F6EF] text-[#2F9E6E]",
  },
  {
    icon: ShieldCheck,
    category: "Safety & AI",
    title: "Rule-based alerts",
    body: "Out-of-range readings are flagged immediately using fixed clinical thresholds — a monitoring tool, not a diagnosis.",
    tone: "bg-[#FBEEE9] text-[#E07A5F]",
  },
  {
    icon: Award,
    category: "Safety & AI",
    title: "Streaks & badges",
    body: "Daily logging is rewarded for consistency and completeness, not volume — built to support real adherence.",
    tone: "bg-[#FDF0DB] text-[#C2831F]",
  },
  {
    icon: Users,
    category: "Care Teams",
    title: "Built for care teams",
    body: "Doctors see their assigned patients' trends and alerts in one dashboard, scoped to their own hospital.",
    tone: "bg-[#E4F2F0] text-[#006766]",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Log",
    body: "Record glucose, insulin, meals, and activity throughout the day.",
    icon: ClipboardList,
    previewTitle: "Fast Daily Capture",
    previewText: "Log blood glucose, meal carbs, insulin doses, and exercise in under 15 seconds — or scan lab sheets with CareAI.",
    bullets: ["Pre & post-meal glucose context", "Rapid & basal insulin tracking", "AI-assisted meal carb lookup"],
  },
  {
    step: "02",
    title: "Track",
    body: "See trends, streaks, and adherence build up automatically over time.",
    icon: LineChart,
    previewTitle: "Clinical-Grade Trends",
    previewText: "Automatic 70–180 mg/dL time-in-range calculation, GMI estimates, and consistency streaks that keep you motivated.",
    bullets: ["7 / 14 / 30 / 90-day trend views", "70–180 mg/dL target band", "7-day PDF clinical reports"],
  },
  {
    step: "03",
    title: "Share",
    body: "Your care team sees the same data, in real time, between visits.",
    icon: Users,
    previewTitle: "Endocrinology Care Team",
    previewText: "Developed with clinical guidance from PGI Chandigarh endocrinologists to optimize glucose time-in-range and adherence.",
    bullets: ["24/7 Out-of-range Threshold Alerts", "70–180 mg/dL Target Monitoring", "Multi-Tenant Hospital Data Scoping"],
  },
];

const STATS = [
  { target: 4, label: "Core logging categories", suffix: "" },
  { value: "70–180", label: "mg/dL target range tracked" },
  { target: 4, label: "Role-based access levels" },
  { value: "24/7", label: "Care team visibility" },
];

export function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-bg">
      <TopUtilityBar />
      <Navbar />
      <Hero />
      <TrustBar />
      <ThreePillarsSection />
      <ServicesSection />
      <StatsSection />
      <WhyChooseUsSection />
      <ForHospitals />
      <Footer />
    </div>
  );
}

function TopUtilityBar() {
  return (
    <div className="hidden border-b border-border bg-[#F4F7F6] text-muted sm:block">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-2 font-body text-xs">
        <div className="flex items-center gap-5">
          <span className="inline-flex items-center gap-1.5">
            <Clock size={12} className="text-primary" />
            24/7 Glycemic Monitoring &amp; Alerts
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin size={12} className="text-primary" />
            PGI Chandigarh Collaboration
          </span>
        </div>
        <div className="flex items-center gap-4">
          <a href="mailto:support@t1dcare.org" className="inline-flex items-center gap-1.5 hover:text-primary transition-colors">
            <Mail size={12} className="text-primary" />
            support@t1dcare.org
          </a>
          <span className="inline-flex items-center gap-1.5">
            <Phone size={12} className="text-primary" />
            +91 (172) 275-6000
          </span>
        </div>
      </div>
    </div>
  );
}

function Navbar() {
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links = [
    { href: "#features", label: "Services" },
    { href: "#how-it-works", label: "Why Choose Us" },
    { href: "#hospitals", label: "For Hospitals" },
  ];

  return (
    <header
      className={`sticky top-0 z-30 transition-all duration-300 border-b border-border ${
        scrolled
          ? "bg-white/95 text-ink shadow-sm backdrop-blur-md"
          : "bg-white text-ink"
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white shadow-xs">
            <Activity size={18} />
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-ink">DiabetesCare</span>
        </div>

        <nav className="hidden items-center gap-8 font-body text-sm font-medium text-muted md:flex">
          <a href="#" className="py-1 text-ink hover:text-primary font-semibold transition-colors">Home</a>
          {links.map((link) => (
            <a key={link.href} href={link.href} className="py-1 hover:text-primary transition-colors">
              {link.label}
            </a>
          ))}
        </nav>

        {user ? (
          <Link
            to={HOME_PATH_BY_ROLE[user.role] || "/login"}
            className="hidden items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 font-display text-sm font-semibold text-white transition-all hover:bg-primary-dark shadow-xs hover:shadow md:inline-flex"
          >
            Go to Dashboard <ArrowRight size={14} />
          </Link>
        ) : (
          <div className="hidden items-center gap-3 md:flex">
            <Link to="/login" className="font-body text-sm font-medium text-muted hover:text-ink transition-colors px-2 py-1">
              Log in
            </Link>
            <Link
              to="/register"
              className="rounded-xl bg-primary px-4 py-2.5 font-display text-sm font-semibold text-white transition-all hover:bg-primary-dark shadow-xs hover:shadow"
            >
              Create account
            </Link>
          </div>
        )}

        <button className="md:hidden text-ink" onClick={() => setMobileOpen((v) => !v)} aria-label="Toggle menu">
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {mobileOpen && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="border-t border-border bg-white px-6 py-4 md:hidden"
        >
          <div className="flex flex-col gap-3 font-body text-sm">
            <a href="#" onClick={() => setMobileOpen(false)} className="text-ink font-semibold">Home</a>
            {links.map((link) => (
              <a key={link.href} href={link.href} onClick={() => setMobileOpen(false)} className="text-muted hover:text-primary">
                {link.label}
              </a>
            ))}
            <div className="mt-2 flex gap-3">
              <Link to="/login" className="flex-1 rounded-lg border border-border py-2 text-center font-medium text-ink hover:bg-bg">
                Log in
              </Link>
              <Link to="/register" className="flex-1 rounded-lg bg-primary py-2 text-center font-semibold text-white hover:bg-primary-dark">
                Create account
              </Link>
            </div>
          </div>
        </motion.div>
      )}
    </header>
  );
}

function Hero() {
  const [selectedRole, setSelectedRole] = useState("Patient");
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Auto-advance every 2.8 seconds in a continuous cyclic loop
  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 2800);
    return () => clearInterval(timer);
  }, [isPaused]);

  const activeSlide = HERO_SLIDES[activeIndex];
  const goPrev = () => setActiveIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);

  return (
    <section className="relative bg-gradient-to-br from-[#FBFDFC] via-[#F4F7F6] to-[#E4F2F0] text-ink pt-10 pb-16 lg:pt-14 lg:pb-20 overflow-hidden">
      <BackgroundBlobs />

      {/* Subtle Careold-inspired decorative circle accents */}
      <div className="pointer-events-none absolute -right-24 top-12 h-72 w-72 rounded-full bg-[#FDF0DB]/70 blur-2xl" />
      <div className="pointer-events-none absolute left-1/3 bottom-0 h-56 w-56 rounded-full bg-[#D9EFEA]/70 blur-2xl" />

      <div className="relative mx-auto max-w-6xl px-6">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          {/* Left Hero Column */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6"
          >
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.5 }}
              className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#E4F2F0] px-3.5 py-1 font-body text-xs font-bold text-primary border border-primary/15"
            >
              <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
              Type 1 Diabetes Management
            </motion.p>

            <h1 className="font-display text-4xl font-extrabold leading-[1.12] text-[#00383C] lg:text-5xl tracking-tight">
              Creating Confidence
              <br />
              In{" "}
              <span className="relative inline-block text-primary">
                Daily T1D Care
                <svg
                  className="absolute -bottom-1 left-0 w-full"
                  viewBox="0 0 200 12"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <motion.path
                    d="M2 8 C 50 2, 150 2, 198 8"
                    stroke="#E07A5F"
                    strokeWidth="4"
                    strokeLinecap="round"
                    fill="none"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ delay: 0.8, duration: 0.8, ease: "easeInOut" }}
                  />
                </svg>
              </span>
            </h1>

            <p className="mt-5 max-w-lg font-body text-base font-medium leading-relaxed text-muted">
              DiabetesCare helps Type 1 patients log glucose, insulin, meals, and activity daily —
              and gives care teams the full picture between visits, not just at appointments.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <Link
                to="/register"
                className="group inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3.5 font-display text-sm font-bold text-white transition-all hover:bg-primary-dark hover:shadow-lg shadow-md"
              >
                Get Started
                <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
              </Link>
              <a
                href="#hospitals"
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-white px-6 py-3.5 font-display text-sm font-bold text-ink transition-all hover:border-primary hover:text-primary shadow-xs"
              >
                For hospitals &amp; clinics
              </a>
            </div>

            {/* Careold-style Rating + Interactive Portal Switcher Strip */}
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between max-w-lg rounded-2xl border border-border bg-white/90 p-3.5 shadow-xs backdrop-blur-xs">
              <div className="flex items-center gap-2.5">
                <div className="flex -space-x-2">
                  {["A", "R", "S"].map((initial, idx) => (
                    <span
                      key={initial}
                      className={`flex h-7 w-7 items-center justify-center rounded-full border-2 border-white font-display text-[10px] font-bold text-white ${
                        idx === 0 ? "bg-[#006766]" : idx === 1 ? "bg-[#E07A5F]" : "bg-[#2F9E6E]"
                      }`}
                    >
                      {initial}
                    </span>
                  ))}
                </div>
                <div>
                  <div className="flex items-center gap-1 text-[#C2831F]">
                    <Star size={12} className="fill-[#C2831F]" />
                    <span className="font-display text-xs font-extrabold text-ink">4.9/5</span>
                  </div>
                  <p className="font-body text-[10px] text-muted">PGI Endocrinology Co-Design</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 rounded-xl bg-surfaceInset p-1 border border-border">
                  {["Patient", "Doctor", "Admin"].map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => setSelectedRole(role)}
                      className={`rounded-lg px-2.5 py-1 font-body text-[11px] font-semibold transition-all ${
                        selectedRole === role
                          ? "bg-[#00383C] text-white shadow-xs"
                          : "text-muted hover:text-ink"
                      }`}
                    >
                      {role}
                    </button>
                  ))}
                </div>

                <Link
                  to={selectedRole === "Patient" ? "/register" : "/login"}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-white hover:bg-primary-dark transition-colors"
                  title={`Open ${selectedRole} Portal`}
                  aria-label={`Open ${selectedRole} Portal`}
                >
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          </motion.div>

          {/* Right Hero Column: Interactive Cyclic Healthcare Illustration Carousel */}
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 relative z-20"
          >
            {/* Floating circular editorial stamp (Careold motif) */}
            <div className="pointer-events-none absolute -left-5 -top-5 z-30 hidden sm:flex h-20 w-20 flex-col items-center justify-center rounded-full border-4 border-white bg-[#D9EFEA] text-center shadow-md">
              <span className="font-display text-sm font-black text-[#00383C] leading-none">24/7</span>
              <span className="font-body text-[9px] font-bold uppercase tracking-wider text-primary mt-0.5">
                T1D Care
              </span>
            </div>

            <div
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
              className="overflow-hidden rounded-3xl border border-border bg-white shadow-float text-ink"
            >
              {/* Illustration Stage */}
              <div className="relative h-64 sm:h-80 bg-[#EEF4F2] overflow-hidden">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={activeSlide.id}
                    src={activeSlide.image}
                    alt={activeSlide.title}
                    initial={{ opacity: 0, x: 44, scale: 0.98 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: -44, scale: 0.98 }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full w-full object-cover"
                  />
                </AnimatePresence>

                {/* Top Badge & Controls */}
                <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-end sm:justify-between">
                  <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#00383C]/85 px-3 py-1 font-body text-[11px] font-semibold text-white backdrop-blur-xs ml-14">
                    <Sparkles size={12} className="text-[#E07A5F]" />
                    {activeSlide.highlight}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsPaused((p) => !p)}
                      aria-label={isPaused ? "Play slideshow" : "Pause slideshow"}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#00383C] shadow-sm transition-colors hover:bg-white"
                    >
                      {isPaused ? <Play size={13} /> : <Pause size={13} />}
                    </button>
                    <button
                      type="button"
                      onClick={goPrev}
                      aria-label="Previous slide"
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#00383C] shadow-sm transition-colors hover:bg-white"
                    >
                      <ChevronLeft size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={goNext}
                      aria-label="Next slide"
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#00383C] shadow-sm transition-colors hover:bg-white"
                    >
                      <ChevronRight size={15} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Caption + Interactive Slide Selector Pills */}
              <div className="p-5 sm:p-6">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeSlide.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.28 }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-primary-light px-2.5 py-0.5 font-body text-[11px] font-bold text-primary">
                        {activeSlide.badge}
                      </span>
                      <span className="font-mono text-[11px] text-muted">
                        0{activeIndex + 1} / 0{HERO_SLIDES.length}
                      </span>
                    </div>
                    <h2 className="mt-2 font-display text-lg font-extrabold text-ink">
                      {activeSlide.title}
                    </h2>
                    <p className="mt-1 font-body text-xs leading-relaxed text-muted">
                      {activeSlide.description}
                    </p>
                  </motion.div>
                </AnimatePresence>

                {/* Cyclic Progress Selectors */}
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {HERO_SLIDES.map((slide, idx) => {
                    const isActive = idx === activeIndex;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        onClick={() => setActiveIndex(idx)}
                        className={`rounded-xl border px-2.5 py-2 text-left transition-all ${
                          isActive
                            ? "border-primary bg-primary-light/60"
                            : "border-border bg-bg/60 hover:bg-bg"
                        }`}
                      >
                        <p className={`truncate font-display text-[11px] font-bold ${isActive ? "text-primary" : "text-muted"}`}>
                          {slide.badge}
                        </p>
                        <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-primary/15">
                          {isActive && (
                            <motion.div
                              key={`${slide.id}-${isPaused}`}
                              initial={{ width: "0%" }}
                              animate={{ width: isPaused ? "35%" : "100%" }}
                              transition={{ duration: isPaused ? 0.2 : 2.8, ease: "linear" }}
                              className="h-full rounded-full bg-primary"
                            />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function TrustBar() {
  return (
    <section className="border-y border-border bg-white py-6">
      <Reveal>
        <div className="mx-auto max-w-6xl px-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="font-body text-xs text-muted text-center md:text-left">
            Clinical co-design &amp; ecosystem compatibility:
          </p>
          <div className="flex flex-wrap items-center justify-center gap-8 sm:gap-12 opacity-75">
            <span className="font-display text-sm font-extrabold tracking-wider text-ink/80">PGI CHANDIGARH</span>
            <span className="font-display text-sm font-bold tracking-wider text-ink/70">DEXCOM</span>
            <span className="font-display text-sm font-bold tracking-wider text-ink/70">ABBOTT</span>
            <span className="font-display text-sm font-bold tracking-wider text-ink/70">ROCHE</span>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

function ThreePillarsSection() {
  return (
    <section className="mx-auto max-w-6xl px-6 pt-14 pb-6">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {HIGHLIGHT_PILLARS.map(({ icon: Icon, title, subtitle, bgClass, iconBg, borderHover, link }, i) => (
          <Reveal key={title} delay={i * 0.08}>
            <Link
              to={link}
              className={`group flex h-full flex-col items-center rounded-2xl border border-transparent p-8 text-center transition-all duration-300 hover:-translate-y-1 hover:shadow-md ${bgClass} ${borderHover}`}
            >
              <div className={`mb-4 flex h-14 w-14 items-center justify-center rounded-2xl shadow-sm transition-transform group-hover:scale-105 ${iconBg}`}>
                <Icon size={24} />
              </div>
              <h3 className="font-display text-lg font-extrabold text-[#00383C]">{title}</h3>
              <p className="mt-2 font-body text-xs leading-relaxed text-[#00383C]/80 max-w-xs">
                {subtitle}
              </p>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function ServicesSection() {
  const [activeCategory, setActiveCategory] = useState("All");
  const categories = ["All", "Patients", "Care Teams", "Safety & AI"];

  const filtered = activeCategory === "All"
    ? FEATURES
    : FEATURES.filter((f) => f.category === activeCategory);

  return (
    <section id="features" className="mx-auto max-w-6xl px-6 py-16">
      {/* Centered Careold-style Header + Interactive Category Tabs */}
      <Reveal className="mx-auto max-w-2xl text-center mb-10">
        <span className="inline-block rounded-full bg-primary-light px-3.5 py-1 font-body text-xs font-bold uppercase tracking-wide text-primary">
          Our Services
        </span>
        <h2 className="mt-3 font-display text-3xl font-extrabold text-ink sm:text-4xl">
          The Services We Offer To Our Patients
        </h2>
        <p className="mt-2.5 font-body text-sm text-muted">
          Everything logged, nothing guessed — built for daily patient comfort and clinical clarity.
        </p>

        <div className="mt-6 inline-flex flex-wrap justify-center gap-1.5 rounded-xl border border-border bg-white p-1.5 shadow-xs">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`rounded-lg px-3.5 py-1.5 font-body text-xs font-semibold transition-all ${
                activeCategory === cat
                  ? "bg-[#00383C] text-white shadow-xs"
                  : "text-muted hover:text-ink"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </Reveal>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map(({ icon: Icon, title, body, tone, category }, i) => (
          <Reveal key={title} delay={i * 0.05}>
            <div className="group flex h-full flex-col justify-between rounded-2xl border border-border bg-surface p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary hover:shadow-md">
              <div>
                <div className="flex items-center justify-between mb-5">
                  <div className={`flex h-12 w-12 items-center justify-center rounded-2xl transition-transform group-hover:scale-105 ${tone}`}>
                    <Icon size={22} />
                  </div>
                  <span className="rounded-full bg-bg px-2.5 py-0.5 font-body text-[10px] font-semibold text-muted border border-border">
                    {category}
                  </span>
                </div>
                <h3 className="mb-2 font-display text-base font-bold text-ink group-hover:text-primary transition-colors">{title}</h3>
                <p className="font-body text-sm leading-relaxed text-muted">{body}</p>
              </div>

              <div className="mt-6 pt-4 border-t border-border/50">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1 font-display text-xs font-bold text-primary group-hover:translate-x-1 transition-transform"
                >
                  Learn More <ChevronRight size={14} />
                </Link>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function StatsSection() {
  return (
    <section className="mx-auto max-w-6xl px-6 pb-14">
      <div className="grid grid-cols-2 gap-8 rounded-2xl border border-border bg-white p-8 shadow-card sm:grid-cols-4">
        {STATS.map((stat) => (
          <AnimatedStat key={stat.label} {...stat} />
        ))}
      </div>
    </section>
  );
}

function WhyChooseUsSection() {
  const [activeStep, setActiveStep] = useState(0);
  const current = STEPS[activeStep];
  const PreviewIcon = current.icon;

  return (
    <section id="how-it-works" className="bg-white py-20 border-y border-border">
      <div className="mx-auto max-w-6xl px-6">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          {/* Left Interactive Preview Card */}
          <div className="lg:col-span-5">
            <AnimatePresence mode="wait">
              <motion.div
                key={current.step}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
                className="relative rounded-3xl border border-border bg-[#F4F7F6] p-7 shadow-md overflow-hidden"
              >
                <div className="flex items-center justify-between mb-5">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#00383C] text-white shadow-sm">
                    <PreviewIcon size={26} />
                  </div>
                  <span className="rounded-full bg-[#D9EFEA] px-3 py-1 font-display text-xs font-bold text-[#00383C]">
                    STEP {current.step}
                  </span>
                </div>
                <h3 className="font-display text-xl font-extrabold text-ink mb-2">{current.previewTitle}</h3>
                <p className="font-body text-xs leading-relaxed text-muted mb-5">
                  {current.previewText}
                </p>
                <div className="space-y-2.5 border-t border-border pt-4">
                  {current.bullets.map((bullet) => (
                    <div key={bullet} className="flex items-center gap-2 font-body text-xs text-ink font-medium">
                      <CheckCircle2 size={16} className="text-success shrink-0" />
                      <span>{bullet}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right Section: Interactive 3-Step Selector */}
          <div className="lg:col-span-7">
            <Reveal className="mb-8">
              <p className="mb-2 font-body text-xs font-semibold uppercase tracking-wide text-primary">Why Choose Us</p>
              <h2 className="font-display text-3xl font-extrabold text-ink mb-3">Three steps, every day</h2>
              <p className="font-body text-sm text-muted">
                Click any step below to see how DiabetesCare streamlines daily logging and gives endocrinologists real-time insights.
              </p>
            </Reveal>

            <div className="space-y-4">
              {STEPS.map(({ step, title, body, icon: StepIcon }, i) => {
                const isActive = i === activeStep;
                return (
                  <button
                    key={step}
                    type="button"
                    onClick={() => setActiveStep(i)}
                    className={`w-full text-left flex items-start gap-4 rounded-2xl border p-4.5 transition-all ${
                      isActive
                        ? "border-primary bg-[#E4F2F0]/60 shadow-sm"
                        : "border-border bg-surface hover:border-primary/40"
                    }`}
                  >
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-display font-bold transition-colors ${
                        isActive ? "bg-primary text-white" : "bg-primary-light text-primary"
                      }`}
                    >
                      <StepIcon size={20} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display text-xs font-extrabold text-primary">STEP {step}</span>
                        <h3 className="font-display text-base font-bold text-ink">{title}</h3>
                      </div>
                      <p className="mt-1 font-body text-xs leading-relaxed text-muted">{body}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ForHospitals() {
  return (
    <section id="hospitals" className="mx-auto max-w-6xl px-6 py-20">
      <Reveal>
        <div className="relative overflow-hidden rounded-3xl bg-[#00383C] border border-white/10 px-8 py-12 text-white lg:px-14 shadow-xl">
          <div className="relative grid items-center gap-10 lg:grid-cols-[1fr_auto]">
            <div>
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white border border-white/15">
                <Building2 size={20} />
              </div>
              <h2 className="mb-3 max-w-md font-display text-2xl font-bold leading-tight lg:text-3xl">
                One platform, scoped to your hospital
              </h2>
              <p className="max-w-md font-body text-sm leading-relaxed text-[#A2C0C2]">
                Every patient, doctor, and log entry is isolated to your hospital's own data —
                role-based access for doctors and administrators, built to onboard more than one
                care team without re-architecting anything.
              </p>
            </div>
            <a
              href="mailto:partnerships@diabetescare.example"
              className="group inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-white px-6 py-3.5 font-display text-sm font-bold text-[#00383C] transition-all hover:bg-white/90 hover:shadow-lg"
            >
              Talk to us
              <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </a>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

function Footer() {
  return (
    <footer className="bg-[#002B2E] text-white border-t border-white/10 pt-14 pb-8">
      <div className="mx-auto max-w-6xl px-6">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12 mb-12">
          {/* Column 1: Brand & Contact Info */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#006766] text-white">
                <Activity size={16} />
              </div>
              <span className="font-display text-base font-bold text-white">DiabetesCare</span>
            </div>
            <p className="font-body text-xs leading-relaxed text-[#A2C0C2]">
              Built in collaboration with PGI Chandigarh endocrinology team for Type 1 Diabetes monitoring and adherence.
            </p>
            <div className="space-y-2 pt-2 text-xs text-[#A2C0C2]">
              <div className="flex items-center gap-2">
                <MapPin size={14} className="text-[#00A896]" />
                <span>Sector 12, Chandigarh, 160012, India</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone size={14} className="text-[#00A896]" />
                <span>+91 (172) 275-6000</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail size={14} className="text-[#00A896]" />
                <span>support@t1dcare.org</span>
              </div>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="font-display text-sm font-bold text-white">About Us</h4>
            <ul className="space-y-2 font-body text-xs text-[#A2C0C2]">
              <li><a href="#features" className="hover:text-white transition-colors">Our Mission &amp; Values</a></li>
              <li><a href="#how-it-works" className="hover:text-white transition-colors">PGI Collaboration</a></li>
              <li><a href="#hospitals" className="hover:text-white transition-colors">Hospital Scoping</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Clinical Reports</a></li>
            </ul>
          </div>

          {/* Column 3: Services */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="font-display text-sm font-bold text-white">Our Services</h4>
            <ul className="space-y-2 font-body text-xs text-[#A2C0C2]">
              <li><Link to="/register" className="hover:text-white transition-colors">Daily Glucose Logging</Link></li>
              <li><Link to="/login" className="hover:text-white transition-colors">Doctor Glucose Monitor</Link></li>
              <li><Link to="/login" className="hover:text-white transition-colors">Real-time Clinical Alerts</Link></li>
              <li><Link to="/login" className="hover:text-white transition-colors">Appointment Scheduling</Link></li>
            </ul>
          </div>

          {/* Column 4: Stay Connected */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="font-display text-sm font-bold text-white">Care Portals</h4>
            <p className="font-body text-xs leading-relaxed text-[#A2C0C2]">
              Access your patient logbook, doctor monitoring dashboard, or hospital admin console.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Link to="/login" className="rounded-lg bg-[#006766] px-3.5 py-2 font-display text-xs font-semibold text-white hover:bg-[#005252] transition-colors">
                Log in
              </Link>
              <Link to="/register" className="rounded-lg border border-white/20 px-3.5 py-2 font-display text-xs font-semibold text-white hover:bg-white/10 transition-colors">
                Register
              </Link>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 font-body text-[11px] text-[#A2C0C2]/80">
          <p>&copy; {new Date().getFullYear()} DiabetesCare. Built for Type 1 Diabetes management.</p>
          <p className="inline-flex items-center gap-1">
            <Flame size={12} className="text-[#E07A5F]" /> Monitoring tool — not a substitute for emergency medical care.
          </p>
        </div>
      </div>
    </footer>
  );
}
