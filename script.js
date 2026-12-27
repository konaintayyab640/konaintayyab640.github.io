(function () {
  "use strict";
  const FORMSPREE_ENDPOINT = "https://formspree.io/f/YOUR_FORM_ID";
  const EMAIL = "konain.tayyab640@gmail.com";

  function init() {
    const root = document.documentElement;
    const themeToggle = document.getElementById("themeToggle");
    const toastEl = document.getElementById("toast");
    let toastTimer = null;

    function showToast(msg) {
      if (!toastEl) return;
      toastEl.textContent = msg;
      toastEl.classList.add("show");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2400);
    }

    function applyTheme(theme, announce) {
      const next = theme === "light" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      themeToggle?.setAttribute("aria-label", next === "dark" ? "Switch to light mode" : "Switch to dark mode");
      try { localStorage.setItem("mkt-theme", next); } catch (_) {}
      if (announce) showToast(next === "light" ? "Light mode enabled" : "Dark mode enabled");
    }
    function toggleTheme() { applyTheme((root.getAttribute("data-theme") || "dark") === "dark" ? "light" : "dark", true); }
    try { const s = localStorage.getItem("mkt-theme"); if (s === "light" || s === "dark") applyTheme(s, false); } catch (_) {}
    themeToggle?.addEventListener("click", toggleTheme);

    /* 3-Layer Starfield Canvas */
    const starCanvas = document.getElementById("starfieldCanvas");
    const sctx = starCanvas?.getContext("2d");
    let sw = 0, sh = 0, stars = [], shooter = null, lastShot = 0;

    function resizeStars() {
      if (!starCanvas || !sctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      sw = window.innerWidth;
      sh = window.innerHeight;
      starCanvas.width = Math.floor(sw * dpr);
      starCanvas.height = Math.floor(sh * dpr);
      sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(200, Math.max(85, Math.floor((sw * sh) / 7500)));
      stars = Array.from({ length: count }, (_, i) => {
        const layer = i % 3;
        return {
          x: Math.random() * sw,
          y: Math.random() * sh,
          r: layer === 0 ? 0.75 + Math.random() * 0.65 : layer === 1 ? 1.2 + Math.random() * 0.9 : 1.85 + Math.random() * 1.1,
          vy: (layer + 1) * 0.06 + Math.random() * 0.06,
          vx: (Math.random() - 0.5) * 0.05,
          phase: Math.random() * Math.PI * 2,
          tw: 0.015 + Math.random() * 0.02
        };
      });
    }

    function drawStars(now) {
      if (!sctx) return;
      const isLight = root.getAttribute("data-theme") === "light";
      sctx.clearRect(0, 0, sw, sh);
      for (const s of stars) {
        s.y += s.vy; s.x += s.vx;
        if (s.y > sh + 6) { s.y = -6; s.x = Math.random() * sw; }
        if (s.x > sw + 6) s.x = -6; if (s.x < -6) s.x = sw + 6;
        s.phase += s.tw;
        const a = (0.3 + 0.6 * (0.5 + 0.5 * Math.sin(s.phase))) * (isLight ? 0.32 : 0.85);
        sctx.beginPath();
        sctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        sctx.fillStyle = isLight ? "rgba(17,18,24," + a.toFixed(3) + ")" : "rgba(255,255,255," + a.toFixed(3) + ")";
        sctx.fill();
      }
      if (!shooter && now - lastShot > 4600) {
        lastShot = now;
        shooter = { x: Math.random() * sw * 0.65, y: Math.random() * sh * 0.3, vx: 6.2, vy: 2.4, life: 1 };
      }
      if (shooter) {
        const g = sctx.createLinearGradient(shooter.x, shooter.y, shooter.x - shooter.vx * 14, shooter.y - shooter.vy * 14);
        g.addColorStop(0, "rgba(255,92,57," + shooter.life.toFixed(2) + ")");
        g.addColorStop(1, "rgba(255,92,57,0)");
        sctx.strokeStyle = g; sctx.lineWidth = 1.6;
        sctx.beginPath(); sctx.moveTo(shooter.x, shooter.y); sctx.lineTo(shooter.x - shooter.vx * 14, shooter.y - shooter.vy * 14); sctx.stroke();
        shooter.x += shooter.vx; shooter.y += shooter.vy; shooter.life -= 0.024;
        if (shooter.life <= 0) shooter = null;
      }
      requestAnimationFrame(drawStars);
    }
    resizeStars();
    requestAnimationFrame(drawStars);

    function fallbackCopy(text, label) {
      const ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); showToast(label || "Copied to clipboard"); }
      catch (_) { showToast(EMAIL); }
      document.body.removeChild(ta);
    }
    function copyText(text, label) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => showToast(label || "Copied to clipboard"), () => fallbackCopy(text, label));
      } else fallbackCopy(text, label);
    }
    document.getElementById("copyEmailBtn")?.addEventListener("click", () => copyText(EMAIL, "Email copied"));

    /* Single-Page PDF 1.4 Resume */
    function generateResumePDF() {
      try {
        const esc = (s) => String(s).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
        const tx = (x, y, text, font, size, rgb) => (rgb || "0.08 0.09 0.12") + " rg BT " + font + " " + size + " Tf " + x + " " + y + " Td (" + esc(text) + ") Tj ET\n";
        const rect = (x, y, w, h, rgb) => rgb + " rg " + x + " " + y + " " + w + " " + h + " re f\n";
        const strokeRect = (x, y, w, h, rgb, lw) => (rgb || "0.82 0.84 0.88") + " RG " + (lw || 0.6) + " w " + x + " " + y + " " + w + " " + h + " re S\n";
        const line = (x1, y1, x2, y2, rgb, lw) => (rgb || "0.78 0.80 0.85") + " RG " + (lw || 0.75) + " w " + x1 + " " + y1 + " m " + x2 + " " + y2 + " l S\n";
        const hdr = (x, y, w, title) => rect(x, y - 2, 3, 11, "0.88 0.26 0.13") + tx(x + 9, y, title, "/F2", 9.5, "0.07 0.08 0.11") + line(x + 9, y - 5, x + w, y - 5, "0.82 0.84 0.88", 0.55);

        let p = "";
        p += rect(0, 692, 612, 100, "0.05 0.06 0.09") + rect(0, 688, 612, 4, "0.88 0.26 0.13");
        p += tx(38, 756, "MUHAMMAD KONAIN TAYYAB", "/F2", 18.5, "0.96 0.96 0.98");
        p += tx(38, 736, "Aspiring Full-Stack Developer  |  BSCS (UMT, Batch 2024, 5th Sem)  |  Founder of RoboLumo", "/F1", 9.2, "0.78 0.81 0.88");
        p += tx(38, 713, "Email: konain.tayyab640@gmail.com   |   Web Systems, C++ OOP & SQL Databases", "/F1", 8.6, "0.98 0.69 0.62");
        p += line(224, 58, 224, 672, "0.84 0.86 0.90", 0.6);

        p += hdr(38, 660, 176, "SUMMARY");
        p += tx(47, 642, "BSCS student building clean web", "/F1", 8.5, "0.22 0.24 0.29");
        p += tx(47, 629, "workflows, OOP systems, and SQL", "/F1", 8.5, "0.22 0.24 0.29");
        p += tx(47, 616, "schemas; leading RoboLumo STEM.", "/F1", 8.5, "0.22 0.24 0.29");

        p += hdr(38, 584, 176, "EDUCATION");
        p += tx(47, 566, "BS Computer Science", "/F2", 9.1, "0.08 0.09 0.12");
        p += tx(47, 553, "UMT (Batch 2024, 5th Sem)", "/F1", 8.4, "0.32 0.35 0.42");
        p += tx(47, 538, "ML, Algorithms, OS, InfoSec,", "/F1", 8.1, "0.24 0.26 0.32");
        p += tx(47, 526, "Web Tech, Entrepreneurship", "/F1", 8.1, "0.24 0.26 0.32");

        p += hdr(38, 492, 176, "TECHNICAL SKILLS");
        p += tx(47, 474, "Web: HTML5, CSS3, JS (ES6+)", "/F1", 8.3, "0.20 0.22 0.27");
        p += tx(47, 460, "Core: C++ OOP, Python (Basic)", "/F1", 8.3, "0.20 0.22 0.27");
        p += tx(47, 446, "Data: SQL, 3NF, 3-Tier Design", "/F1", 8.3, "0.20 0.22 0.27");
        p += tx(47, 432, "Tools: Git, GitHub, VS Code", "/F1", 8.3, "0.20 0.22 0.27");

        p += hdr(38, 370, 176, "STRENGTHS");
        p += tx(47, 352, "- Structured problem solving", "/F1", 8.3, "0.22 0.24 0.29");
        p += tx(47, 338, "- Clear technical documentation", "/F1", 8.3, "0.22 0.24 0.29");

        p += hdr(38, 290, 176, "LANGUAGES");
        p += tx(47, 272, "English (Academic & Technical)", "/F1", 8.4, "0.22 0.24 0.29");
        p += tx(47, 258, "Urdu (Native)", "/F1", 8.4, "0.22 0.24 0.29");

        p += hdr(234, 660, 340, "FEATURED PROJECTS & VENTURE");
        const cards = [
          { y: 566, h: 78, title: "RoboLumo  (Founder · Active STEM & Robotics Venture)", sub: "STEM · Robotics · EdTech", b1: "Modular robotics kits, guided engineering modules, and school-ready lab workflows.", b2: "Connects hands-on hardware assembly with structured student learning." },
          { y: 476, h: 78, title: "Gym Management System  (Web & Systems)", sub: "HTML · CSS · JS · SQL", b1: "Member profiles, trainers, membership plans, payments, and equipment tracking.", b2: "Designed around clean 3-tier boundaries and summary analytics." },
          { y: 386, h: 78, title: "Restaurant Web Ordering System  (Web & Systems)", sub: "HTML · CSS · JS · Cart State", b1: "Categorized menu browsing, live cart state updates, and order confirmation.", b2: "Built for responsive mobile and desktop ordering clarity." },
          { y: 296, h: 78, title: "Car Rental System  (C++ OOP)", sub: "C++ · OOP · Billing Logic", b1: "Vehicle and customer records, booking guards, returns, and cost calculation.", b2: "Encapsulates availability rules and rental durations inside classes." },
          { y: 206, h: 78, title: "E-Commerce Database System  (SQL)", sub: "SQL · 3NF · JOIN Queries", b1: "Relational schema for customers, products, orders, and payments with keys.", b2: "Captures unit-price snapshots in line items and reporting queries." }
        ];
        cards.forEach((c) => {
          p += rect(234, c.y, 340, c.h, "0.96 0.97 0.99") + strokeRect(234, c.y, 340, c.h, "0.85 0.87 0.91", 0.55);
          p += tx(244, c.y + c.h - 17, c.title, "/F2", 9.6, "0.08 0.09 0.12");
          p += tx(244, c.y + c.h - 33, c.b1, "/F1", 8.5, "0.24 0.26 0.32");
          p += tx(244, c.y + c.h - 47, c.b2, "/F1", 8.5, "0.24 0.26 0.32");
          p += tx(244, c.y + 10, c.sub, "/F2", 7.8, "0.88 0.26 0.13");
        });
        p += hdr(234, 174, 340, "CONTACT") + tx(244, 155, "Muhammad Konain Tayyab  |  konain.tayyab640@gmail.com", "/F1", 9.0, "0.18 0.20 0.25");
        p += line(38, 46, 574, 46, "0.82 0.84 0.88", 0.6) + tx(38, 31, "Muhammad Konain Tayyab  —  Career Portfolio Resume", "/F1", 8.2, "0.48 0.51 0.58") + tx(534, 31, "Page 1 of 1", "/F1", 8.2, "0.48 0.51 0.58");

        const objs = [
          "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
          "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
          "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>\nendobj\n",
          "4 0 obj\n<< /Length " + p.length + " >>\nstream\n" + p + "endstream\nendobj\n",
          "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
          "6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n"
        ];
        const header = "%PDF-1.4\n", offsets = [0];
        let cursor = header.length, body = "";
        for (let i = 0; i < objs.length; i++) { offsets.push(cursor); body += objs[i]; cursor += objs[i].length; }
        let xref = "xref\n0 " + (objs.length + 1) + "\n0000000000 65535 f \n";
        for (let i = 1; i <= objs.length; i++) xref += String(offsets[i]).padStart(10, "0") + " 00000 n \n";
        const pdf = header + body + xref + "trailer\n<< /Size " + (objs.length + 1) + " /Root 1 0 R >>\nstartxref\n" + cursor + "\n%%EOF\n";
        const blob = new Blob([pdf], { type: "application/pdf" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a"); a.href = url; a.download = "Muhammad_Konain_Tayyab_Resume.pdf";
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        showToast("Downloading PDF Resume");
      } catch (_) { showToast("PDF download unavailable — try Save PDF"); }
    }
    document.querySelectorAll("[data-download-resume]").forEach((b) => b.addEventListener("click", generateResumePDF));

    /* Resume Modal */
    const resumeModal = document.getElementById("resumeModal");
    const openResumeModal = () => { resumeModal.classList.add("is-open"); resumeModal.setAttribute("aria-hidden", "false"); };
    const closeResumeModal = () => { resumeModal.classList.remove("is-open"); resumeModal.setAttribute("aria-hidden", "true"); };
    document.getElementById("openResumeSheetBtn")?.addEventListener("click", openResumeModal);
    document.getElementById("resumeModalClose")?.addEventListener("click", closeResumeModal);
    document.getElementById("printResumeBtn")?.addEventListener("click", () => { closeResumeModal(); setTimeout(() => window.print(), 120); });
    resumeModal?.addEventListener("click", (e) => { if (e.target === resumeModal) closeResumeModal(); });

    /* Role Morph */
    try {
      const roles = ["Aspiring Full-Stack Developer", "BSCS Student", "Founder of RoboLumo", "Systems & Web Builder"];
      const roleEl = document.getElementById("roleText"), barEl = document.getElementById("roleProgress");
      const DUR = 2700; let rIdx = 0;
      function runBar() {
        if (!barEl) return;
        barEl.style.transition = "none"; barEl.style.width = "0%"; void barEl.offsetWidth;
        barEl.style.transition = "width " + DUR + "ms linear"; barEl.style.width = "100%";
      }
      if (roleEl) {
        runBar();
        setInterval(() => {
          roleEl.classList.add("is-out");
          setTimeout(() => {
            rIdx = (rIdx + 1) % roles.length; roleEl.textContent = roles[rIdx];
            roleEl.classList.remove("is-out"); roleEl.classList.add("is-in"); void roleEl.offsetWidth;
            roleEl.classList.remove("is-in"); runBar();
          }, 380);
        }, DUR);
      }
    } catch (_) {}

    /* Horizontal Carousel Arrow Controls */
    document.querySelectorAll("[data-scroll-target]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const track = document.getElementById(btn.dataset.scrollTarget);
        const dir = Number(btn.dataset.dir || 1);
        if (track) track.scrollBy({ left: dir * Math.max(320, track.clientWidth * 0.65), behavior: "smooth" });
      });
    });

    /* Gliding Pills & Scroll Spy */
    function movePill(pill, target, offset) {
      if (!pill || !target || !target.offsetWidth) return;
      pill.style.width = target.offsetWidth + "px";
      pill.style.transform = "translate3d(" + (target.offsetLeft - offset) + "px, 0, 0)";
    }
    const navLinksWrap = document.getElementById("navLinks"), navPill = document.getElementById("navPill");
    const navLinks = Array.from(document.querySelectorAll(".nav-link")), mobileLinks = Array.from(document.querySelectorAll(".mobile-link"));
    const menuToggle = document.getElementById("menuToggle"), mobileDrawer = document.getElementById("mobileDrawer");
    const backToTop = document.getElementById("backToTop"), ambientField = document.getElementById("ambientField");

    const syncNavPill = () => movePill(navPill, navLinksWrap?.querySelector(".nav-link.active") || navLinks[0], 0);
    const closeMobile = () => { if (mobileDrawer) mobileDrawer.hidden = true; menuToggle?.setAttribute("aria-expanded", "false"); };
    menuToggle?.addEventListener("click", () => { const open = !mobileDrawer.hidden; mobileDrawer.hidden = open; menuToggle.setAttribute("aria-expanded", String(!open)); });
    mobileLinks.forEach((l) => l.addEventListener("click", closeMobile));

    const sections = navLinks.map((l) => document.getElementById(l.dataset.section)).filter(Boolean);
    function onScroll() {
      const y = window.scrollY, max = document.documentElement.scrollHeight - window.innerHeight;
      const bar = document.getElementById("scrollProgress");
      if (bar && max > 0) bar.style.width = Math.min(100, (y / max) * 100) + "%";
      backToTop?.classList.toggle("show", y > 360);
      if (ambientField && window.innerWidth > 768) {
        ambientField.style.setProperty("--py", Math.min(90, Math.max(-90, (y - 300) * -0.08)).toFixed(1) + "px");
      }
      let cur = sections[0]?.id || "home";
      sections.forEach((s) => { if (y >= s.offsetTop - 200) cur = s.id; });
      navLinks.forEach((l) => l.classList.toggle("active", l.dataset.section === cur));
      mobileLinks.forEach((l) => l.classList.toggle("active", l.dataset.section === cur));
      syncNavPill();
    }
    backToTop?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
    window.addEventListener("scroll", onScroll, { passive: true });

    /* Desktop Sheen */
    const cursorGlow = document.getElementById("cursorGlow");
    window.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse" || !cursorGlow) return;
      cursorGlow.style.opacity = "1"; cursorGlow.style.left = e.clientX + "px"; cursorGlow.style.top = e.clientY + "px";
    }, { passive: true });
    document.querySelectorAll(".glass-card").forEach((c) => {
      c.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse") return;
        const r = c.getBoundingClientRect();
        c.style.setProperty("--mx", e.clientX - r.left + "px"); c.style.setProperty("--my", e.clientY - r.top + "px");
      }, { passive: true });
    });

    /* Filters */
    const courseFilter = document.getElementById("courseFilter"), courseSegPill = document.getElementById("courseSegPill");
    const courseChips = Array.from(document.querySelectorAll(".course-chip"));
    const syncCoursePill = () => movePill(courseSegPill, courseFilter?.querySelector(".seg-btn.active"), 3);
    courseFilter?.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        courseFilter.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active"); syncCoursePill();
        const mode = btn.dataset.courseFilter;
        courseChips.forEach((c) => c.classList.toggle("is-hidden", mode === "current" && c.dataset.status !== "current"));
      });
    });

    const projectFilter = document.getElementById("projectFilter"), projectSegPill = document.getElementById("projectSegPill");
    const projectItems = Array.from(document.querySelectorAll("#projectsGrid > *"));
    const projectSearch = document.getElementById("projectSearch"), emptyState = document.getElementById("emptyState");
    let activeCat = "all";
    const syncProjectPill = () => movePill(projectSegPill, projectFilter?.querySelector(".seg-btn.active"), 3);
    function filterProjects() {
      const q = (projectSearch?.value || "").trim().toLowerCase();
      let count = 0;
      projectItems.forEach((item) => {
        const show = (activeCat === "all" || item.dataset.category === activeCat) && (!q || ((item.dataset.search || "") + " " + item.textContent.toLowerCase()).includes(q));
        item.classList.toggle("is-hidden", !show); if (show) count++;
      });
      if (emptyState) emptyState.hidden = count > 0;
    }
    projectFilter?.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        projectFilter.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active"); activeCat = btn.dataset.filter; syncProjectPill(); filterProjects();
      });
    });
    projectSearch?.addEventListener("input", filterProjects);
    document.getElementById("resetProjectFilters")?.addEventListener("click", () => {
      activeCat = "all"; if (projectSearch) projectSearch.value = "";
      projectFilter?.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.filter === "all"));
      syncProjectPill(); filterProjects();
    });

    const growthFilter = document.getElementById("growthFilter"), growthSegPill = document.getElementById("growthSegPill");
    const growthCards = Array.from(document.querySelectorAll("#growthTrack > *"));
    const syncGrowthPill = () => movePill(growthSegPill, growthFilter?.querySelector(".seg-btn.active"), 3);
    growthFilter?.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        growthFilter.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active"); syncGrowthPill();
        const f = btn.dataset.growthFilter;
        growthCards.forEach((c) => c.classList.toggle("is-hidden", f !== "all" && c.dataset.growthType !== f));
      });
    });
    document.querySelectorAll("[data-journal-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const note = btn.nextElementSibling;
        const open = note.hidden;
        note.hidden = !open;
        btn.textContent = open ? "Hide snippet −" : "View snippet +";
      });
    });

    window.addEventListener("resize", () => { resizeStars(); syncNavPill(); syncCoursePill(); syncProjectPill(); syncGrowthPill(); if (window.innerWidth > 920) closeMobile(); });
    setTimeout(() => { syncNavPill(); syncCoursePill(); syncProjectPill(); syncGrowthPill(); }, 120);

    /* 13-Point Case Study Drawer */
    const PROJECTS = {
      robolumo: { category: "Startup · Active Venture", title: "RoboLumo", nodes: ["Learners", "Robotics Kits", "STEM Modules", "Lab Flow"], cs: {
        overview: "Founder-led STEM education and robotics startup focused on hands-on kits, guided modules, and school-ready lab workflows.",
        problem: "Rote textbook learning limits practical engineering intuition for school students.",
        users: "School students, STEM teachers, and academic coordinators.",
        scope: "Starter kits, progressive modules, and supervised lab workflows.",
        tools: "STEM Curriculum Design, Hardware Prototyping Concepts, Web Planning.",
        approach: "Three core pillars: Hands-On Robotics Kits, Guided STEM Modules, and School-Ready Workflows.",
        features: "Modular tracks, assembly steps, and educator session guides.",
        evidence: "Static architecture flow diagram above.",
        challenges: "Balancing affordability, durability, and beginner clarity.",
        testing: "Iterative module walkthroughs and onboarding reviews.",
        results: "Active early-stage student venture (pre-commercial scale).",
        lessons: "Educator feedback guides kit design; next step is launching the web curriculum portal.",
        artifacts: "Venture outlines and curriculum notes."
      }},
      gym: { category: "Web & Systems · Completed", title: "Gym Management System", nodes: ["Member UI", "Plan Rules", "Billing Log", "SQL Schema"], cs: {
        overview: "Management workflow system for member profiles, trainers, plans, payments, equipment, and analytics.",
        problem: "Manual registers cause duplicate entries, missed renewals, and slow lookups.",
        users: "Front-desk staff, trainers, and gym managers.",
        scope: "Member records, plan tracking, payment logs, equipment list, and summary metrics.",
        tools: "HTML5, CSS3, Vanilla JavaScript, SQL Schema Design.",
        approach: "Separated UI controls, validation rules, and relational data boundaries.",
        features: "Member directory, status badges, payment tracking, and analytics.",
        evidence: "Static 4-stage workflow diagram above.",
        challenges: "Keeping filtered lists and summary totals synchronized.",
        testing: "Verified CRUD flows, status transitions, and responsive layouts.",
        results: "Clean frontend and schema workflow; no live hosted backend yet.",
        lessons: "Clear boundaries simplify API migration; next step is PostgreSQL + Express.",
        artifacts: "Source files and schema notes."
      }},
      restaurant: { category: "Web & Systems · Completed", title: "Restaurant Web Ordering System", nodes: ["Menu Grid", "Cart State", "Subtotal", "Order Receipt"], cs: {
        overview: "Web ordering platform for categorized menu browsing, live cart state, and order confirmation.",
        problem: "Ad-hoc ordering slows service and introduces calculation errors.",
        users: "Customers ordering on mobile/desktop and staff reviewing summaries.",
        scope: "Categories, quantity controls, live subtotal, and confirmation view.",
        tools: "HTML5, CSS3, Vanilla JavaScript.",
        approach: "Split layout linking menu actions to a single cart state object.",
        features: "Category filters, quantity guards, empty-cart checks, and confirmation.",
        evidence: "Static checkout pipeline diagram above.",
        challenges: "Preventing stale totals when items are decremented to zero.",
        testing: "Tested multi-item carts and 360px/768px/1280px viewports.",
        results: "Client-side ordering UX; no payment gateway (outside scope).",
        lessons: "Centralized state simplifies REST integration.",
        artifacts: "HTML/CSS/JS project files."
      }},
      carrental: { category: "C++ OOP · Coursework", title: "Car Rental System", nodes: ["Vehicle Class", "Booking Guard", "Cost Engine", "Return Log"], cs: {
        overview: "Object-oriented C++ application managing vehicle and customer records, bookings, returns, and cost calculation.",
        problem: "Manual fleet tracking risks double-bookings and billing mistakes.",
        users: "Rental operators and academic evaluators.",
        scope: "Fleet records, customer profiles, booking validation, returns, and billing.",
        tools: "C++, OOP Encapsulation, VS Code.",
        approach: "Encapsulated availability flags and pricing rules inside classes.",
        features: "Conflict checks, return updates, and automated cost totals.",
        evidence: "Static OOP flow diagram above.",
        challenges: "Preventing invalid durations and stale availability flags.",
        testing: "Tested conflicts, rent/return cycles, and multi-day calculations.",
        results: "Reliable console OOP system; CLI persistence only.",
        lessons: "Invariants inside methods prevent billing drift.",
        artifacts: "C++ source code for viva review."
      }},
      ecommerce: { category: "SQL & Schema · Coursework", title: "E-Commerce Database System", nodes: ["Customers", "Products", "OrderItems", "Payments"], cs: {
        overview: "Relational SQL schema for customers, products, orders, and payments with reporting queries.",
        problem: "Flat tables duplicate customer data and corrupt historical pricing.",
        users: "Backend developers and database evaluators.",
        scope: "3NF tables, foreign keys, junction line items, and JOIN reports.",
        tools: "SQL (DDL/DML), Relational Normalization, JOIN Queries.",
        approach: "Captured unit_price snapshots inside OrderItems with foreign-key integrity.",
        features: "Referential constraints, multi-item orders, and revenue queries.",
        evidence: "Static schema flow diagram above.",
        challenges: "Preserving checkout prices after catalog updates.",
        testing: "Validated multi-item inserts, checks, and aggregation queries.",
        results: "Normalized SQL blueprint; no live storefront checkout.",
        lessons: "Junction snapshots keep financial history accurate.",
        artifacts: "SQL scripts and query notes."
      }}
    };

    const drawerBackdrop = document.getElementById("drawerBackdrop"), drawerCat = document.getElementById("drawerCategory"), drawerTitle = document.getElementById("drawerTitle"), drawerBody = document.getElementById("drawerBody");
    function openCaseStudy(key) {
      const p = PROJECTS[key]; if (!p) return;
      drawerCat.textContent = p.category; drawerTitle.textContent = p.title;
      const svg = '<svg class="arch-svg" viewBox="0 0 600 96" role="img" aria-label="' + p.title + ' architecture diagram">' +
        p.nodes.map((n, i) => {
          const x = 16 + i * 146;
          return '<rect x="' + x + '" y="22" width="128" height="52" rx="10" fill="rgba(255,255,255,0.05)" stroke="rgba(255,92,57,0.65)" stroke-width="1.4"/>' +
            '<text x="' + (x + 64) + '" y="53" text-anchor="middle" fill="#f5f5f7" font-family="JetBrains Mono, monospace" font-size="12">' + n + '</text>' +
            (i < p.nodes.length - 1 ? '<text x="' + (x + 137) + '" y="53" text-anchor="middle" fill="#ff5c39" font-size="16">→</text>' : "");
        }).join("") + "</svg>";
      const labels = [
        ["01 · Overview", p.cs.overview], ["02 · Problem Statement", p.cs.problem], ["03 · Intended Users", p.cs.users],
        ["04 · Objectives & Scope", p.cs.scope], ["05 · Tools & Methods", p.cs.tools], ["06 · Implementation Approach", p.cs.approach],
        ["07 · Key Features", p.cs.features], ["08 · Evidence & Diagram", p.cs.evidence], ["09 · Challenges & Solutions", p.cs.challenges],
        ["10 · Testing & Evaluation", p.cs.testing], ["11 · Results & Limitations", p.cs.results], ["12 · Lessons & Next Steps", p.cs.lessons],
        ["13 · Artifacts", p.cs.artifacts]
      ];
      drawerBody.innerHTML = svg + labels.map(([h, b]) => '<div class="cs-block"><h4>' + h + "</h4><p>" + b + "</p></div>").join("");
      drawerBackdrop.classList.add("is-open"); drawerBackdrop.setAttribute("aria-hidden", "false");
    }
    function closeCaseStudy() { drawerBackdrop?.classList.remove("is-open"); drawerBackdrop?.setAttribute("aria-hidden", "true"); }
    document.querySelectorAll(".project-card").forEach((c) => {
      c.addEventListener("click", () => openCaseStudy(c.dataset.project));
      c.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openCaseStudy(c.dataset.project); } });
    });
    document.querySelectorAll("[data-open-project]").forEach((b) => b.addEventListener("click", () => openCaseStudy(b.dataset.openProject)));
    document.getElementById("drawerClose")?.addEventListener("click", closeCaseStudy);
    drawerBackdrop?.addEventListener("click", (e) => { if (e.target === drawerBackdrop) closeCaseStudy(); });

    /* Contact Form */
    const contactForm = document.getElementById("contactForm"), formOutcome = document.getElementById("formOutcome"), formOutcomeText = document.getElementById("formOutcomeText"), mailtoFallback = document.getElementById("mailtoFallback"), copyDraftBtn = document.getElementById("copyDraftBtn");
    let lastDraft = "";
    const isFormspreeLive = FORMSPREE_ENDPOINT.startsWith("https://formspree.io/f/") && !FORMSPREE_ENDPOINT.includes("YOUR_FORM_ID");

    contactForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("cName").value.trim(), email = document.getElementById("cEmail").value.trim(), phone = document.getElementById("cPhone").value.trim(), subject = document.getElementById("cSubject").value.trim(), message = document.getElementById("cMessage").value.trim();
      const errName = document.getElementById("errName"), errEmail = document.getElementById("errEmail"), errPhone = document.getElementById("errPhone"), errSubject = document.getElementById("errSubject"), errMessage = document.getElementById("errMessage");
      errName.textContent = name.length >= 2 ? "" : "Enter your name (min 2 chars).";
      errEmail.textContent = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "" : "Enter a valid email address.";
      errPhone.textContent = /^[0-9+\-\s()]{7,20}$/.test(phone) ? "" : "Enter a valid phone number.";
      errSubject.textContent = subject.length >= 3 ? "" : "Enter a subject or internship type.";
      errMessage.textContent = message.length >= 10 ? "" : "Write at least 10 characters.";
      if (errName.textContent || errEmail.textContent || errPhone.textContent || errSubject.textContent || errMessage.textContent) { formOutcome.hidden = true; showToast("Please fix highlighted fields"); return; }

      const body = "Name: " + name + "\nEmail: " + email + "\nPhone: " + phone + "\n\n" + message;
      lastDraft = "To: " + EMAIL + "\nSubject: " + subject + "\n\n" + body;
      mailtoFallback.href = "mailto:" + EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);

      if (isFormspreeLive) {
        try {
          const res = await fetch(FORMSPREE_ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ name, email, phone, subject, message }) });
          if (!res.ok) throw new Error("Failed");
          formOutcomeText.textContent = "Message sent. Thank you, " + name + ".";
          formOutcome.hidden = false; contactForm.reset(); showToast("Message sent"); return;
        } catch (_) {
          formOutcomeText.textContent = "Direct send failed. Your details are preserved—use the mailto draft or copy below.";
          formOutcome.hidden = false; showToast("Use mailto draft fallback"); return;
        }
      }
      formOutcomeText.textContent = "Your details are preserved—open the mailto draft or copy the message below.";
      formOutcome.hidden = false; showToast("Mailto draft ready");
    });
    copyDraftBtn?.addEventListener("click", () => { if (lastDraft) copyText(lastDraft, "Message copied"); });

    /* Command Palette */
    const cmdModal = document.getElementById("cmdModal"), cmdInput = document.getElementById("cmdInput"), cmdList = document.getElementById("cmdList");
    const jump = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    const COMMANDS = [
      { label: "Toggle Dark / Light Mode", meta: "Theme", run: toggleTheme },
      { label: "Download PDF Resume", meta: "PDF", run: generateResumePDF },
      { label: "Copy Email Address", meta: EMAIL, run: () => copyText(EMAIL, "Email copied") },
      { label: "Go to Home", meta: "Section", run: () => jump("home") },
      { label: "Go to About & Pathway", meta: "Section", run: () => jump("about") },
      { label: "Go to Skills & Education", meta: "Section", run: () => jump("skills") },
      { label: "Go to Projects", meta: "Section", run: () => jump("projects") },
      { label: "Go to Roadmap & Journal", meta: "Section", run: () => jump("growth") },
      { label: "Go to Resume & Contact", meta: "Section", run: () => jump("contact") },
      { label: "Case Study: RoboLumo", meta: "13-Point", run: () => openCaseStudy("robolumo") },
      { label: "Case Study: Gym Management System", meta: "13-Point", run: () => openCaseStudy("gym") },
      { label: "Case Study: Restaurant Web Ordering", meta: "13-Point", run: () => openCaseStudy("restaurant") },
      { label: "Case Study: Car Rental System", meta: "13-Point", run: () => openCaseStudy("carrental") },
      { label: "Case Study: E-Commerce Database System", meta: "13-Point", run: () => openCaseStudy("ecommerce") }
    ];
    let filtered = COMMANDS.slice(), sel = 0;
    function renderCmd() {
      cmdList.innerHTML = "";
      filtered.forEach((c, i) => {
        const li = document.createElement("li"), b = document.createElement("button");
        b.type = "button"; b.className = "cmd-item" + (i === sel ? " is-selected" : "");
        b.innerHTML = "<span>" + c.label + "</span><span>" + c.meta + "</span>";
        b.addEventListener("click", () => { closeCmd(); c.run(); });
        li.appendChild(b); cmdList.appendChild(li);
      });
    }
    function openCmd() { cmdModal.classList.add("is-open"); cmdModal.setAttribute("aria-hidden", "false"); cmdInput.value = ""; filtered = COMMANDS.slice(); sel = 0; renderCmd(); setTimeout(() => cmdInput?.focus(), 40); }
    function closeCmd() { cmdModal.classList.remove("is-open"); cmdModal.setAttribute("aria-hidden", "true"); }
    document.getElementById("cmdTrigger")?.addEventListener("click", openCmd);
    cmdModal?.addEventListener("click", (e) => { if (e.target === cmdModal) closeCmd(); });
    cmdInput?.addEventListener("input", () => { const q = cmdInput.value.trim().toLowerCase(); filtered = COMMANDS.filter((c) => c.label.toLowerCase().includes(q) || c.meta.toLowerCase().includes(q)); sel = 0; renderCmd(); });
    window.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); cmdModal.classList.contains("is-open") ? closeCmd() : openCmd(); return; }
      if (e.key === "Escape") { closeCmd(); closeCaseStudy(); closeResumeModal(); closeMobile(); return; }
      if (cmdModal.classList.contains("is-open") && filtered.length) {
        if (e.key === "ArrowDown") { e.preventDefault(); sel = (sel + 1) % filtered.length; renderCmd(); }
        else if (e.key === "ArrowUp") { e.preventDefault(); sel = (sel - 1 + filtered.length) % filtered.length; renderCmd(); }
        else if (e.key === "Enter") { e.preventDefault(); const c = filtered[sel]; closeCmd(); c?.run(); }
      }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
