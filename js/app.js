(() => {
  const { toDevanagari, formatAD, bsToAd, adToBs, getBSKey } = window.BSConverter;
  const store = {
    get(key, fallback) {
      try {
        const v = localStorage.getItem(key);
        return v ? JSON.parse(v) : fallback;
      } catch {
        return fallback;
      }
    },
    set(key, val) {
      localStorage.setItem(key, JSON.stringify(val));
    }
  };

  // App State
  const todayAD = new Date();
  const todayADStr = `${todayAD.getFullYear()}-${String(todayAD.getMonth() + 1).padStart(2, "0")}-${String(todayAD.getDate()).padStart(2, "0")}`;
  const todayBS = adToBs(todayADStr) || { year: 2083, month: 9, day: 14 };

  let currentYear = todayBS.year;
  let currentMonth = todayBS.month;
  let settings = store.get("np_settings", { devanagari: true, showAD: true, sundayHoliday: false });
  let notes = store.get("np_notes", []);
  let favoriteDates = store.get("np_fav_dates", []);
  let favoriteThemes = store.get("np_fav_themes", []);
  let customFestivals = store.get("np_custom_fests", []);
  let announcement = store.get("np_announcement", "");
  let selectedDateInfo = null;
  let currentRashifalPeriod = "daily";

  function allFestivals() {
    return [...window.NEPALI_FESTIVALS, ...customFestivals];
  }

  function fmtNum(n) {
    return settings.devanagari ? toDevanagari(n) : String(n);
  }

  function showToast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.remove("hidden");
    setTimeout(() => t.classList.add("hidden"), 2500);
  }

  function switchTab(tabId) {
    document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
    const target = document.getElementById(`view-${tabId}`);
    if (target) target.classList.add("active");

    document.querySelectorAll(".nav-btn, .bnav-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabId);
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Theme Engine
  function applyTheme(themeId) {
    const theme = window.PATRO_THEMES.find((t) => t.id === themeId) || window.PATRO_THEMES[0];
    const r = document.documentElement.style;
    r.setProperty("--bg", theme.bg);
    r.setProperty("--surface", theme.surface);
    r.setProperty("--text", theme.text);
    r.setProperty("--primary", theme.primary);
    r.setProperty("--secondary", theme.secondary);
    r.setProperty("--header-bg", theme.header);
    document.body.classList.toggle("dark-mode", theme.cat === "Dark");
    store.set("np_theme", theme.id);
    renderThemes();
  }

  function renderThemes() {
    const grid = document.getElementById("themesGrid");
    const q = (document.getElementById("themeSearchInput").value || "").toLowerCase();
    const cat = document.getElementById("themeCategoryFilter").value;
    const activeId = store.get("np_theme", "minimal-crimson");

    const filtered = window.PATRO_THEMES.filter((t) => {
      const matchText = t.name.toLowerCase().includes(q) || t.cat.toLowerCase().includes(q);
      const matchCat = cat === "all" || (cat === "favorites" ? favoriteThemes.includes(t.id) : t.cat === cat);
      return matchText && matchCat;
    });

    grid.innerHTML = filtered.map((t) => {
      const isFav = favoriteThemes.includes(t.id);
      return `
        <div class="theme-card ${t.id === activeId ? "active" : ""}" data-theme-id="${t.id}">
          <div class="theme-swatch" style="background:${t.header}">
            <span class="swatch-dot" style="background:${t.bg}"></span>
            <span class="swatch-dot" style="background:${t.primary}"></span>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <div>
              <strong style="font-size:0.88rem">${t.name}</strong>
              <div style="font-size:0.72rem;color:var(--text-muted)">${t.cat}</div>
            </div>
            <button class="icon-btn fav-theme-btn" data-fav="${t.id}" title="Favorite">${isFav ? "⭐" : "☆"}</button>
          </div>
        </div>
      `;
    }).join("");

    grid.querySelectorAll(".theme-card").forEach((card) => {
      card.addEventListener("click", (e) => {
        if (e.target.closest(".fav-theme-btn")) return;
        applyTheme(card.dataset.themeId);
        showToast("Theme applied!");
      });
    });

    grid.querySelectorAll(".fav-theme-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = btn.dataset.fav;
        if (favoriteThemes.includes(id)) {
          favoriteThemes = favoriteThemes.filter((x) => x !== id);
        } else {
          favoriteThemes.push(id);
        }
        store.set("np_fav_themes", favoriteThemes);
        renderThemes();
      });
    });
  }

  // Home View
  function renderHome() {
    const mObj = window.BS_MONTHS[todayBS.month - 1];
    document.getElementById("todayBSDisplay").textContent = `${fmtNum(todayBS.day)} ${mObj.ne} ${fmtNum(todayBS.year)}`;
    document.getElementById("todayADDisplay").textContent = todayAD.toLocaleDateString("en-US", {
      year: "numeric", month: "long", day: "numeric"
    });
    const wd = todayAD.getDay();
    document.getElementById("todayWeekdayDisplay").textContent = `${window.NE_WEEKDAYS[wd]} • ${window.EN_WEEKDAYS[wd]}`;

    const todayKey = getBSKey(todayBS.year, todayBS.month, todayBS.day);
    const fest = allFestivals().find((f) => f.bs === todayKey);
    const holBadge = document.getElementById("todayHolidayBadge");
    if (fest) {
      holBadge.textContent = fest.nameNe;
      holBadge.classList.remove("hidden");
    } else {
      holBadge.classList.add("hidden");
    }

    // Upcoming Festival
    const upcoming = allFestivals()
      .filter((f) => f.bs >= todayKey)
      .sort((a, b) => a.bs.localeCompare(b.bs))[0];
    const upEl = document.getElementById("upcomingFestivalCard");
    if (upcoming) {
      const [fy, fm, fd] = upcoming.bs.split("-").map(Number);
      const fad = bsToAd(fy, fm, fd);
      const diff = fad ? Math.max(0, Math.round((fad - new Date(todayADStr + "T00:00:00Z")) / 86400000)) : null;
      upEl.innerHTML = `
        <strong>${upcoming.nameNe}</strong> (${upcoming.nameEn})
        <p class="muted-note">BS: ${upcoming.bs} ${diff !== null ? `• ${diff} दिन बाँकी` : ""}</p>
      `;
    } else {
      upEl.innerHTML = `<p class="muted-note">आगामी चाडपर्व उपलब्ध छैन।</p>`;
    }

    document.getElementById("homePanchangSummary").innerHTML = `
      <p class="muted-note">सूर्योदय / तिथि / नक्षत्रको लागि लाइभ पञ्चाङ्ग API जडान आवश्यक हुन्छ। गलत वा काल्पनिक डाटा देखाइएको छैन।</p>
    `;

    document.getElementById("homeNotesSummary").innerHTML = notes.length
      ? `<strong>${notes.length}</strong> व्यक्तिगत नोट/रिमाइन्डर सेभ छन्।`
      : `<p class="muted-note">कुनै नोट सेभ गरिएको छैन।</p>`;

    document.getElementById("homeRashifalSummary").innerHTML = `
      <p class="muted-note">सबै १२ राशिका दैनिक, साप्ताहिक, मासिक र वार्षिक खण्डहरू हेर्न 'View All' मा क्लिक गर्नुहोस्।</p>
    `;

    const annBar = document.getElementById("announcementBar");
    if (announcement) {
      annBar.textContent = `📢 ${announcement}`;
      annBar.classList.remove("hidden");
    } else {
      annBar.classList.add("hidden");
    }
  }

  // Calendar Rendering
  function populateSelectors() {
    const years = Object.keys(window.BS_MONTH_DAYS).map(Number);
    const ySel = document.getElementById("bsYearSelect");
    const mSel = document.getElementById("bsMonthSelect");
    const cY = document.getElementById("convBsYear");
    const cM = document.getElementById("convBsMonth");
    const cD = document.getElementById("convBsDay");

    ySel.innerHTML = years.map((y) => `<option value="${y}">${fmtNum(y)}</option>`).join("");
    mSel.innerHTML = window.BS_MONTHS.map((m, i) => `<option value="${i + 1}">${m.ne} (${m.en})</option>`).join("");
    cY.innerHTML = years.map((y) => `<option value="${y}">${y}</option>`).join("");
    cM.innerHTML = window.BS_MONTHS.map((m, i) => `<option value="${i + 1}">${m.ne} (${m.en})</option>`).join("");
    cD.innerHTML = Array.from({ length: 32 }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join("");

    ySel.value = currentYear;
    mSel.value = currentMonth;
  }

  function renderCalendar() {
    const grid = document.getElementById("calendarGrid");
    const daysCount = window.BS_MONTH_DAYS[currentYear]?.[currentMonth - 1] || 30;
    const firstAD = bsToAd(currentYear, currentMonth, 1);
    const lastAD = bsToAd(currentYear, currentMonth, daysCount);
    const startWeekday = firstAD ? firstAD.getUTCDay() : 0;

    const mObj = window.BS_MONTHS[currentMonth - 1];
    document.getElementById("calHeaderBS").textContent = `${mObj.ne} ${fmtNum(currentYear)} (${mObj.en} ${currentYear})`;
    if (firstAD && lastAD) {
      document.getElementById("calHeaderAD").textContent = `${firstAD.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" })} – ${lastAD.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" })}`;
    }

    let html = "";
    for (let i = 0; i < startWeekday; i++) {
      html += `<div class="cal-cell empty"></div>`;
    }

    const fests = allFestivals();
    const todayKey = getBSKey(todayBS.year, todayBS.month, todayBS.day);

    for (let d = 1; d <= daysCount; d++) {
      const adObj = bsToAd(currentYear, currentMonth, d);
      const adStr = adObj ? formatAD(adObj) : "";
      const adDay = adObj ? adObj.getUTCDate() : "";
      const wd = adObj ? adObj.getUTCDay() : -1;
      const bsKey = getBSKey(currentYear, currentMonth, d);
      const fest = fests.find((f) => f.bs === bsKey);
      const hasNote = notes.some((n) => n.date === adStr);

      const isHoliday = wd === 6 || (settings.sundayHoliday && wd === 0) || (fest && fest.category === "public");
      const isRegional = fest && fest.category === "regional" && !isHoliday;
      const isToday = bsKey === todayKey;

      const cls = [
        "cal-cell",
        isHoliday ? "holiday" : "",
        isRegional ? "regional" : "",
        isToday ? "today" : ""
      ].filter(Boolean).join(" ");

      html += `
        <div class="${cls}" data-bs="${bsKey}" data-ad="${adStr}">
          <div class="bs-num">${fmtNum(d)}</div>
          ${settings.showAD ? `<span class="ad-num">${adDay}</span>` : ""}
          ${fest ? `<div class="fest-label">${fest.category === "public" ? '<span class="dot-indicator"></span>' : ""}${fest.nameNe}</div>` : ""}
          ${hasNote ? `<span class="note-dot"></span>` : ""}
        </div>
      `;
    }

    grid.innerHTML = html;
    grid.querySelectorAll(".cal-cell[data-bs]").forEach((cell) => {
      cell.addEventListener("click", () => openDateModal(cell.dataset.bs, cell.dataset.ad));
    });
  }

  function openDateModal(bsKey, adStr) {
    const [y, m, d] = bsKey.split("-").map(Number);
    const fest = allFestivals().find((f) => f.bs === bsKey);
    const dayNotes = notes.filter((n) => n.date === adStr);
    const mObj = window.BS_MONTHS[m - 1];
    selectedDateInfo = { bsKey, adStr, title: `${fmtNum(d)} ${mObj.ne} ${fmtNum(y)}` };

    document.getElementById("modalTitle").textContent = selectedDateInfo.title;
    document.getElementById("modalBody").innerHTML = `
      <p><strong>BS:</strong> ${bsKey} • <strong>AD:</strong> ${adStr}</p>
      ${fest ? `<div class="sub-card" style="margin-top:10px"><strong>🎉 ${fest.nameNe}</strong> (${fest.nameEn})<p class="muted-note">${fest.description}</p></div>` : `<p class="muted-note">यस मितिमा कुनै प्रमुख सार्वजनिक बिदा रेकर्ड छैन।</p>`}
      <div class="sub-card" style="margin-top:10px">
        <strong>🪔 पञ्चाङ्ग (Panchang)</strong>
        <p class="muted-note">लाइभ पञ्चाङ्ग डाटा उपलब्ध छैन (उपलब्ध हुँदा तिथि, नक्षत्र, योग, करण र सूर्योदय/सूर्यास्त देखाइन्छ)।</p>
      </div>
      ${dayNotes.length ? `<div style="margin-top:10px"><strong>📝 नोटहरू:</strong>${dayNotes.map((n) => `<p class="muted-note">• ${n.title}</p>`).join("")}</div>` : ""}
    `;
    document.getElementById("dateModal").classList.remove("hidden");
  }

  // Festivals
  function renderFestivals() {
    const q = (document.getElementById("festivalSearchInput").value || "").toLowerCase();
    const cat = document.getElementById("festivalCategoryFilter").value;
    const list = allFestivals().filter((f) => {
      const mText = f.nameNe.toLowerCase().includes(q) || f.nameEn.toLowerCase().includes(q) || f.bs.includes(q);
      const mCat = cat === "all" || f.category === cat;
      return mText && mCat;
    });

    document.getElementById("festivalList").innerHTML = list.map((f) => `
      <div class="sub-card">
        <div style="display:flex;justify-content:space-between;align-items:start;gap:8px">
          <strong>${f.nameNe}</strong>
          <span class="badge" style="background:var(--primary-soft);color:var(--primary)">${f.category}</span>
        </div>
        <div style="font-size:0.84rem;font-weight:600;margin-top:4px">${f.nameEn}</div>
        <div class="muted-note">BS: ${f.bs}</div>
        <p class="muted-note">${f.description}</p>
      </div>
    `).join("") || `<p class="muted-note">कुनै चाडपर्व भेटिएन।</p>`;
  }

  // Rashifal
  function renderRashifal() {
    const labels = {
      daily: "दैनिक",
      weekly: "साप्ताहिक",
      monthly: "मासिक",
      yearly: "वार्षिक"
    };
    document.getElementById("rashifalGrid").innerHTML = window.RASHIFAL_DATA.map((r) => `
      <div class="sub-card">
        <div style="font-size:1.35rem">${r.icon} <strong>${r.nameNe}</strong> <span style="font-size:0.8rem;color:var(--text-muted)">${r.nameEn}</span></div>
        <p class="muted-note" style="margin-top:8px">
          ${labels[currentRashifalPeriod]} राशिफल: लाइभ ज्योतिषीय सामग्री एडमिन प्यानलबाट अपडेट गरिन्छ। हाल उपलब्ध छैन।
        </p>
        <div style="margin-top:10px;font-size:0.8rem">
          <strong>शुभ रङ्ग:</strong> ${r.color} &nbsp;|&nbsp; <strong>शुभ अङ्क:</strong> ${r.number}
        </div>
      </div>
    `).join("");
  }

  // Panchang
  function renderPanchang() {
    document.getElementById("panchangDetails").innerHTML = [
      ["तिथि (Tithi)", "उपलब्ध छैन (Live API Required)"],
      ["पक्ष (Paksha)", "उपलब्ध छैन"],
      ["नक्षत्र (Nakshatra)", "उपलब्ध छैन"],
      ["योग (Yoga)", "उपलब्ध छैन"],
      ["करण (Karana)", "उपलब्ध छैन"],
      ["सूर्योदय / सूर्यास्त", "उपलब्ध छैन"],
      ["चन्द्रोदय / चन्द्रास्त", "उपलब्ध छैन"],
      ["शुभ साइत (Shubh Sait)", "उपलब्ध छैन"]
    ].map(([k, v]) => `
      <div class="sub-card">
        <div style="font-size:0.78rem;color:var(--text-muted)">${k}</div>
        <strong style="font-size:0.95rem">${v}</strong>
      </div>
    `).join("");
  }

  // Notes
  function renderNotes() {
    const el = document.getElementById("notesList");
    if (!notes.length) {
      el.innerHTML = `<p class="muted-note">कुनै नोट वा रिमाइन्डर थपिएको छैन।</p>`;
      return;
    }
    el.innerHTML = notes.map((n, i) => `
      <div class="sub-card" style="display:flex;justify-content:space-between;align-items:start;gap:10px">
        <div>
          <strong>${n.title}</strong> <span class="muted-note">(${n.type} • ${n.date})</span>
          ${n.body ? `<p class="muted-note">${n.body}</p>` : ""}
        </div>
        <button class="btn-outline del-note-btn" data-idx="${i}">🗑️</button>
      </div>
    `).join("");
    el.querySelectorAll(".del-note-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        notes.splice(Number(btn.dataset.idx), 1);
        store.set("np_notes", notes);
        renderNotes();
        renderCalendar();
        renderHome();
      });
    });
  }

  // Event Bindings
  document.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });
  document.querySelectorAll("[data-jump]").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.jump));
  });

  document.getElementById("prevMonthBtn").addEventListener("click", () => {
    currentMonth--;
    if (currentMonth < 1) {
      if (window.BS_MONTH_DAYS[currentYear - 1]) { currentYear--; currentMonth = 12; }
      else { currentMonth = 1; }
    }
    document.getElementById("bsYearSelect").value = currentYear;
    document.getElementById("bsMonthSelect").value = currentMonth;
    renderCalendar();
  });

  document.getElementById("nextMonthBtn").addEventListener("click", () => {
    currentMonth++;
    if (currentMonth > 12) {
      if (window.BS_MONTH_DAYS[currentYear + 1]) { currentYear++; currentMonth = 1; }
      else { currentMonth = 12; }
    }
    document.getElementById("bsYearSelect").value = currentYear;
    document.getElementById("bsMonthSelect").value = currentMonth;
    renderCalendar();
  });

  document.getElementById("bsYearSelect").addEventListener("change", (e) => {
    currentYear = Number(e.target.value);
    renderCalendar();
  });
  document.getElementById("bsMonthSelect").addEventListener("change", (e) => {
    currentMonth = Number(e.target.value);
    renderCalendar();
  });
  document.getElementById("goTodayBtn").addEventListener("click", () => {
    currentYear = todayBS.year;
    currentMonth = todayBS.month;
    document.getElementById("bsYearSelect").value = currentYear;
    document.getElementById("bsMonthSelect").value = currentMonth;
    renderCalendar();
  });
  document.getElementById("printCalBtn").addEventListener("click", () => window.print());

  document.getElementById("festivalSearchInput").addEventListener("input", renderFestivals);
  document.getElementById("festivalCategoryFilter").addEventListener("change", renderFestivals);

  document.querySelectorAll(".rashifal-tabs .pill-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".rashifal-tabs .pill-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentRashifalPeriod = btn.dataset.period;
      renderRashifal();
    });
  });

  // Converters
  document.getElementById("convertBsToAdBtn").addEventListener("click", () => {
    const y = Number(document.getElementById("convBsYear").value);
    const m = Number(document.getElementById("convBsMonth").value);
    const d = Number(document.getElementById("convBsDay").value);
    const ad = bsToAd(y, m, d);
    document.getElementById("bsToAdResult").textContent = ad ? `AD Date: ${formatAD(ad)}` : "Date out of supported range.";
  });
  document.getElementById("convertAdToBsBtn").addEventListener("click", () => {
    const v = document.getElementById("convAdInput").value;
    if (!v) return;
    const bs = adToBs(v);
    document.getElementById("adToBsResult").textContent = bs
      ? `BS Date: ${bs.year}-${String(bs.month).padStart(2, "0")}-${String(bs.day).padStart(2, "0")} (${window.BS_MONTHS[bs.month - 1].ne})`
      : "Date out of supported range (2080–2090 BS).";
  });

  // Notes Form
  document.getElementById("noteForm").addEventListener("submit", (e) => {
    e.preventDefault();
    notes.push({
      title: document.getElementById("noteTitle").value.trim(),
      type: document.getElementById("noteType").value,
      date: document.getElementById("noteDate").value,
      body: document.getElementById("noteBody").value.trim()
    });
    store.set("np_notes", notes);
    e.target.reset();
    renderNotes();
    renderCalendar();
    renderHome();
    showToast("Note saved!");
  });

  // Themes
  document.getElementById("themeSearchInput").addEventListener("input", renderThemes);
  document.getElementById("themeCategoryFilter").addEventListener("change", renderThemes);
  document.getElementById("resetThemeBtn").addEventListener("click", () => {
    applyTheme("minimal-crimson");
    showToast("Theme reset to default.");
  });

  // Header Buttons
  document.getElementById("toggleDarkBtn").addEventListener("click", () => {
    document.body.classList.toggle("dark-mode");
  });
  document.getElementById("quickSearchBtn").addEventListener("click", () => switchTab("festivals"));
  document.getElementById("openAdminBtn").addEventListener("click", () => switchTab("admin"));
  document.getElementById("shareTodayBtn").addEventListener("click", () => {
    const text = `आजको नेपाली मिति: ${document.getElementById("todayBSDisplay").textContent} (${todayADStr})`;
    if (navigator.share) navigator.share({ title: "Nepali Patro", text });
    else { navigator.clipboard?.writeText(text); showToast("Copied to clipboard!"); }
  });

  // Modal Buttons
  document.getElementById("closeModalBtn").addEventListener("click", () => document.getElementById("dateModal").classList.add("hidden"));
  document.getElementById("modalFavBtn").addEventListener("click", () => {
    if (!selectedDateInfo) return;
    if (!favoriteDates.includes(selectedDateInfo.bsKey)) {
      favoriteDates.push(selectedDateInfo.bsKey);
      store.set("np_fav_dates", favoriteDates);
      showToast("Saved to favorites!");
    }
  });
  document.getElementById("modalAddNoteBtn").addEventListener("click", () => {
    if (selectedDateInfo) document.getElementById("noteDate").value = selectedDateInfo.adStr;
    document.getElementById("dateModal").classList.add("hidden");
    switchTab("notes");
  });
  document.getElementById("modalShareBtn").addEventListener("click", () => {
    if (!selectedDateInfo) return;
    const txt = `${selectedDateInfo.title} (AD: ${selectedDateInfo.adStr})`;
    if (navigator.share) navigator.share({ title: "Nepali Patro", text: txt });
    else { navigator.clipboard?.writeText(txt); showToast("Date copied!"); }
  });

  // Settings
  document.getElementById("settingDevanagari").checked = settings.devanagari;
  document.getElementById("settingShowAD").checked = settings.showAD;
  document.getElementById("settingSundayHoliday").checked = settings.sundayHoliday;
  document.getElementById("settingDevanagari").addEventListener("change", (e) => {
    settings.devanagari = e.target.checked; store.set("np_settings", settings); populateSelectors(); renderCalendar(); renderHome();
  });
  document.getElementById("settingShowAD").addEventListener("change", (e) => {
    settings.showAD = e.target.checked; store.set("np_settings", settings); renderCalendar();
  });
  document.getElementById("settingSundayHoliday").addEventListener("change", (e) => {
    settings.sundayHoliday = e.target.checked; store.set("np_settings", settings); renderCalendar();
  });
  document.getElementById("exportDataBtn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify({ notes, favoriteDates, favoriteThemes, customFestivals }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "nepali-patro-backup.json";
    a.click();
  });
  document.getElementById("clearLocalDataBtn").addEventListener("click", () => {
    if (confirm("Clear all local notes and preferences?")) { localStorage.clear(); location.reload(); }
  });

  // Admin
  document.getElementById("adminLoginBtn").addEventListener("click", () => {
    if (document.getElementById("adminPinInput").value === "2083") {
      document.getElementById("adminLoginBox").classList.add("hidden");
      document.getElementById("adminPanel").classList.remove("hidden");
      document.getElementById("adminLogoutBtn").classList.remove("hidden");
      showToast("Admin unlocked");
    } else {
      showToast("Invalid PIN");
    }
  });
  document.getElementById("adminLogoutBtn").addEventListener("click", () => {
    document.getElementById("adminLoginBox").classList.remove("hidden");
    document.getElementById("adminPanel").classList.add("hidden");
    document.getElementById("adminLogoutBtn").classList.add("hidden");
  });
  document.getElementById("adminAddFestBtn").addEventListener("click", () => {
    const name = document.getElementById("adminFestName").value.trim();
    const bs = document.getElementById("adminFestBS").value.trim();
    const cat = document.getElementById("adminFestCat").value;
    if (!name || !bs) return;
    customFestivals.push({ bs, nameNe: name, nameEn: name, category: cat, description: "Added via Admin Dashboard." });
    store.set("np_custom_fests", customFestivals);
    renderFestivals();
    renderCalendar();
    showToast("Holiday added!");
  });
  document.getElementById("adminSaveAnnouncementBtn").addEventListener("click", () => {
    announcement = document.getElementById("adminAnnouncementInput").value.trim();
    store.set("np_announcement", announcement);
    renderHome();
    showToast("Announcement updated!");
  });

  // Init
  populateSelectors();
  applyTheme(store.get("np_theme", "minimal-crimson"));
  renderHome();
  renderCalendar();
  renderFestivals();
  renderRashifal();
  renderPanchang();
  renderNotes();
  document.getElementById("convAdInput").value = todayADStr;
  document.getElementById("panchangDateInput").value = todayADStr;
  document.getElementById("noteDate").value = todayADStr;

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})();
