(() => {
  const DATA = window.__BATHROOM_SHOWCASE_DATA__;
  if (!DATA) {
    document.body.innerHTML = "<div style='padding:32px;font-family:sans-serif'>未加载到 data.js 数据文件。</div>";
    return;
  }

  // ---------- State ----------
  const state = {
    domain: "product",
    search: "",
    status: "all",
    op: "all",
    cat: "all",
    selectedId: "P01",
    viewMode: "grid",
    visibleSlots: {
      product: new Set(["scene", "image25"]),
      material: new Set(["scene", "nano21", "seedreampro"]),
    },
    zoom: 1,
    panX: 0,
    panY: 0,
    sliderLeft: "scene",
    sliderRight: "image25",
    sliderPos: 50,
    theme: "light",
  };

  // ---------- DOM Refs ----------
  const el = {
    domainTabs: document.getElementById("domainTabs"),
    kpiBar: document.getElementById("kpiBar"),
    btnTheme: document.getElementById("btnTheme"),
    themeLabel: document.getElementById("themeLabel"),
    btnHelp: document.getElementById("btnHelp"),

    searchInput: document.getElementById("searchInput"),
    filterPanel: document.getElementById("filterPanel"),
    btnToggleFilters: document.getElementById("btnToggleFilters"),
    statusDropdown: document.getElementById("statusDropdown"),
    opDropdown: document.getElementById("opDropdown"),
    catFilterRow: document.getElementById("catFilterRow"),
    filteredCount: document.getElementById("filteredCount"),
    btnResetFilters: document.getElementById("btnResetFilters"),
    sampleList: document.getElementById("sampleList"),
    btnPrev: document.getElementById("btnPrev"),
    btnNext: document.getElementById("btnNext"),
    pagerPos: document.getElementById("pagerPos"),

    btnModeGrid: document.getElementById("btnModeGrid"),
    btnModeSlider: document.getElementById("btnModeSlider"),
    toolbarDivider: document.getElementById("toolbarDivider"),
    modelToggles: document.getElementById("modelToggles"),
    btnZoomOut: document.getElementById("btnZoomOut"),
    btnZoomIn: document.getElementById("btnZoomIn"),
    btnZoomReset: document.getElementById("btnZoomReset"),
    zoomReadout: document.getElementById("zoomReadout"),

    stageGridWrap: document.getElementById("stageGridWrap"),
    compareGrid: document.getElementById("compareGrid"),
    stageSliderWrap: document.getElementById("stageSliderWrap"),
    sliderLeftDropdown: document.getElementById("sliderLeftDropdown"),
    sliderRightDropdown: document.getElementById("sliderRightDropdown"),
    sliderQuickModels: document.getElementById("sliderQuickModels"),
    sliderStage: document.getElementById("sliderStage"),
    sliderLayerLeft: document.getElementById("sliderLayerLeft"),
    sliderImgLeft: document.getElementById("sliderImgLeft"),
    sliderImgRight: document.getElementById("sliderImgRight"),
    sliderDivider: document.getElementById("sliderDivider"),
    sliderHandle: document.getElementById("sliderHandle"),
    sliderLabelLeft: document.getElementById("sliderLabelLeft"),
    sliderLabelRight: document.getElementById("sliderLabelRight"),
    sliderVerdictBar: document.getElementById("sliderVerdictBar"),

    inspectorContent: document.getElementById("inspectorContent"),

    lightbox: document.getElementById("lightbox"),
    lightboxBackdrop: document.getElementById("lightboxBackdrop"),
    lightboxTitle: document.getElementById("lightboxTitle"),
    lbViewport: document.getElementById("lbViewport"),
    lbImg: document.getElementById("lbImg"),
    lbZoomReadout: document.getElementById("lbZoomReadout"),
    lbResetBtn: document.getElementById("lbResetBtn"),
    lbCloseBtn: document.getElementById("lbCloseBtn"),

    helpModal: document.getElementById("helpModal"),
    helpBackdrop: document.getElementById("helpBackdrop"),
    helpCloseBtn: document.getElementById("helpCloseBtn"),
  };

  // ---------- Helpers ----------
  const escapeHtml = (s) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const gradeClass = (g) => {
    if (g === "可用") return "g-ok";
    if (g === "基本可用") return "g-mid";
    if (g === "基本不可用") return "g-warn";
    return "g-bad";
  };

  const computeSummary = () => {
    const out = { product: {}, material: {} };
    ["product", "material"].forEach((d) => {
      DATA.modelMeta[d].forEach((m) => {
        out[d][m.key] = { 可用: 0, 基本可用: 0, 基本不可用: 0, 不可用: 0, total: 0 };
      });
    });
    DATA.samples.forEach((s) => {
      const d = s.domain;
      DATA.modelMeta[d].forEach((m) => {
        const g = s.models[m.key]?.grade || "不可用";
        const bucket = out[d][m.key];
        if (bucket[g] !== undefined) bucket[g] += 1;
        bucket.total += 1;
      });
    });
    return out;
  };

  const SUMMARY = computeSummary();

  const getSampleById = (id) => DATA.samples.find((s) => s.id === id);

  const getDomainSamples = () => {
    if (state.domain === "all") return DATA.samples;
    return DATA.samples.filter((s) => s.domain === state.domain);
  };

  const getFilteredSamples = () => {
    const q = state.search.trim().toLowerCase();
    return getDomainSamples().filter((s) => {
      if (state.status !== "all") {
        if (state.status === "pass" && !s.onlinePassed) return false;
        if (state.status === "fail" && s.onlinePassed) return false;
        if (["可用", "基本可用", "基本不可用", "不可用"].includes(state.status) && s.onlineGrade !== state.status) {
          return false;
        }
      }
      if (state.op !== "all") {
        const opNorm = s.operation.startsWith("多区域换材") ? "多区域换材" : s.operation;
        if (opNorm !== state.op) return false;
      }
      if (state.cat !== "all" && !s.categories.includes(state.cat)) return false;
      if (q) {
        const hay = [s.id, s.domainLabel, s.operation, ...s.categories].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  };

  // ---------- Custom Dropdown Component ----------
  const CHEVRON_SVG = `<svg class="cselect-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>`;
  const CHECK_SVG = `<svg class="opt-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;

  const closeAllDropdowns = (exceptEl = null) => {
    document.querySelectorAll(".cselect.open").forEach((node) => {
      if (node !== exceptEl) {
        node.classList.remove("open");
        node.querySelector(".cselect-trigger")?.setAttribute("aria-expanded", "false");
      }
    });
  };

  const renderCustomDropdown = (container, { options, value, onChange, alignRight = false, highlightActive = false }) => {
    const selectedOpt = options.find((o) => o.value === value) || options[0];
    const isFiltered = highlightActive && selectedOpt && selectedOpt.value !== "all";
    container.classList.toggle("align-right", alignRight);
    container.innerHTML = `
      <button type="button" class="cselect-trigger ${isFiltered ? "has-value" : ""}" aria-haspopup="listbox" aria-expanded="false">
        <span class="cselect-label">${escapeHtml(selectedOpt ? (selectedOpt.triggerLabel || selectedOpt.label) : "")}</span>
        ${CHEVRON_SVG}
      </button>
      <div class="cselect-menu" role="listbox">
        ${options
          .map((opt) => {
            const isSel = opt.value === value;
            return `
              <button type="button" class="cselect-option ${isSel ? "selected" : ""}" data-val="${escapeHtml(opt.value)}" role="option" aria-selected="${isSel}">
                <span>${escapeHtml(opt.label)}</span>
                ${opt.count !== undefined ? `<span class="opt-cnt">${opt.count}</span>` : ""}
                ${CHECK_SVG}
              </button>
            `;
          })
          .join("")}
      </div>
    `;

    const trigger = container.querySelector(".cselect-trigger");
    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = !container.classList.contains("open");
      closeAllDropdowns(willOpen ? container : null);
      container.classList.toggle("open", willOpen);
      trigger.setAttribute("aria-expanded", String(willOpen));
    });

    container.querySelectorAll(".cselect-option").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const nextVal = btn.dataset.val;
        container.classList.remove("open");
        trigger.setAttribute("aria-expanded", "false");
        if (nextVal !== value) onChange(nextVal);
      });
    });
  };

  document.addEventListener("click", () => closeAllDropdowns());

  // ---------- Zoom & Pan Engine ----------
  const clampZoom = (z) => Math.max(1, Math.min(6, z));

  const clampPan = () => {
    if (state.zoom <= 1.001) {
      state.zoom = 1;
      state.panX = 0;
      state.panY = 0;
      return;
    }
    const maxOffset = (state.zoom - 1) / (2 * state.zoom) + 0.08;
    state.panX = Math.max(-maxOffset, Math.min(maxOffset, state.panX));
    state.panY = Math.max(-maxOffset, Math.min(maxOffset, state.panY));
  };

  const applyStageTransform = () => {
    clampPan();
    el.zoomReadout.textContent = `${Math.round(state.zoom * 100)}%`;

    document.querySelectorAll(".img-viewport").forEach((vp) => {
      const img = vp.querySelector("img");
      if (!img) return;
      const rect = vp.getBoundingClientRect();
      const tx = state.panX * rect.width;
      const ty = state.panY * rect.height;
      img.style.transform = `scale(${state.zoom}) translate(${tx}px, ${ty}px)`;
      vp.classList.toggle("zoomed", state.zoom > 1.01);
    });

    if (state.viewMode === "slider" && el.sliderStage) {
      const rect = el.sliderStage.getBoundingClientRect();
      const tx = state.panX * rect.width;
      const ty = state.panY * rect.height;
      const tf = `scale(${state.zoom}) translate(${tx}px, ${ty}px)`;
      el.sliderImgLeft.style.transform = tf;
      el.sliderImgRight.style.transform = tf;
      el.sliderStage.classList.toggle("zoomed", state.zoom > 1.01);
    }
  };

  const resetZoom = () => {
    state.zoom = 1;
    state.panX = 0;
    state.panY = 0;
    applyStageTransform();
  };

  const zoomAtPoint = (viewportEl, clientX, clientY, factor) => {
    const rect = viewportEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const prevZ = state.zoom;
    const nextZ = clampZoom(prevZ * factor);
    if (Math.abs(nextZ - prevZ) < 0.001) return;

    const nx = (clientX - rect.left) / rect.width - 0.5;
    const ny = (clientY - rect.top) / rect.height - 0.5;
    state.panX += nx * (1 / nextZ - 1 / prevZ);
    state.panY += ny * (1 / nextZ - 1 / prevZ);
    state.zoom = nextZ;
    applyStageTransform();
  };

  const bindZoomViewport = (vp, clickToSliderKey) => {
    vp.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
        zoomAtPoint(vp, e.clientX, e.clientY, factor);
      },
      { passive: false }
    );

    let dragging = false;
    let moved = false;
    let startX = 0;
    let startY = 0;
    let origPanX = 0;
    let origPanY = 0;

    vp.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      dragging = true;
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      origPanX = state.panX;
      origPanY = state.panY;
      if (state.zoom > 1.01) {
        vp.classList.add("dragging");
        vp.setPointerCapture(e.pointerId);
      }
    });

    vp.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved = true;
      if (state.zoom > 1.01) {
        const rect = vp.getBoundingClientRect();
        state.panX = origPanX + dx / (rect.width * state.zoom);
        state.panY = origPanY + dy / (rect.height * state.zoom);
        applyStageTransform();
      }
    });

    const endDrag = () => {
      dragging = false;
      vp.classList.remove("dragging");
    };
    vp.addEventListener("pointerup", endDrag);
    vp.addEventListener("pointercancel", endDrag);

    vp.addEventListener("dblclick", (e) => {
      e.preventDefault();
      if (state.zoom > 1.15) {
        resetZoom();
      } else {
        zoomAtPoint(vp, e.clientX, e.clientY, 2.4);
      }
    });

    if (clickToSliderKey) {
      let clickTimer = null;
      vp.addEventListener("click", () => {
        if (moved || state.zoom > 1.05) return;
        clearTimeout(clickTimer);
        clickTimer = setTimeout(() => {
          openSliderWithModel(clickToSliderKey);
        }, 210);
      });
      vp.addEventListener("dblclick", () => clearTimeout(clickTimer));
    }
  };

  // ---------- Render: Top KPI Bar ----------
  const renderKpiBar = () => {
    const activeSample = getSampleById(state.selectedId);
    const domainKey = state.domain === "all" ? (activeSample?.domain || "product") : state.domain;
    const models = DATA.modelMeta[domainKey];
    const counts = SUMMARY[domainKey];
    const vis = state.visibleSlots[domainKey];

    el.kpiBar.innerHTML = models
      .map((m) => {
        const c = counts[m.key];
        const pass = c["可用"] + c["基本可用"];
        const pct = Math.round((pass / (c.total || 50)) * 100);
        const on = vis.has(m.key);
        return `
          <button class="kpi-pill ${m.role === "online" ? "is-online" : ""} ${on ? "is-shown" : ""}" data-kpi-model="${m.key}" title="点击切换主视图显示 ${escapeHtml(m.name)}（${pass}/${c.total} 通过；${on ? "当前已显示" : "当前已隐藏"}）">
            ${m.role === "online" ? `<span class="kpi-role">线上</span>` : ""}
            <span class="kpi-name">${escapeHtml(m.name)}</span>
            <span class="kpi-rate">${pct}%</span>
          </button>
        `;
      })
      .join("");

    el.kpiBar.querySelectorAll("[data-kpi-model]").forEach((btn) => {
      btn.addEventListener("click", () => {
        toggleSlot(domainKey, btn.dataset.kpiModel);
      });
    });
  };

  // ---------- Render: Dynamic Left Filters ----------
  const STATUS_OPTIONS = [
    { value: "all", label: "评级：全部" },
    { value: "pass", label: "线上通过" },
    { value: "fail", label: "线上未通过" },
    { value: "可用", label: "仅：可用" },
    { value: "基本可用", label: "仅：基本可用" },
    { value: "基本不可用", label: "仅：基本不可用" },
    { value: "不可用", label: "仅：不可用" },
  ];

  const renderDynamicFilters = () => {
    const pool = getDomainSamples();
    const opMap = new Map();
    const catMap = new Map();
    pool.forEach((s) => {
      const opNorm = s.operation.startsWith("多区域换材") ? "多区域换材" : s.operation;
      opMap.set(opNorm, (opMap.get(opNorm) || 0) + 1);
      s.categories.forEach((c) => catMap.set(c, (catMap.get(c) || 0) + 1));
    });

    if (state.op !== "all" && !opMap.has(state.op)) state.op = "all";
    if (state.cat !== "all" && !catMap.has(state.cat)) state.cat = "all";

    renderCustomDropdown(el.statusDropdown, {
      options: STATUS_OPTIONS,
      value: state.status,
      highlightActive: true,
      onChange: (val) => {
        state.status = val;
        renderDynamicFilters();
        renderSampleList();
        renderStage();
        renderInspector();
      },
    });

    const opAllLabel = state.domain === "product" ? "操作：全部" : state.domain === "material" ? "区域：全部" : "场景：全部";
    const opOptions = [
      { value: "all", label: opAllLabel },
      ...Array.from(opMap.entries()).map(([k, n]) => ({
        value: k,
        label: k,
        triggerLabel: k,
        count: n,
      })),
    ];

    renderCustomDropdown(el.opDropdown, {
      options: opOptions,
      value: state.op,
      alignRight: true,
      highlightActive: true,
      onChange: (val) => {
        state.op = val;
        renderDynamicFilters();
        renderSampleList();
        renderStage();
        renderInspector();
      },
    });

    el.catFilterRow.innerHTML =
      `<button class="chip ${state.cat === "all" ? "active" : ""}" data-cat="all">全部</button>` +
      Array.from(catMap.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([k, n]) => `<button class="chip ${state.cat === k ? "active" : ""}" data-cat="${escapeHtml(k)}">${escapeHtml(k)} (${n})</button>`)
        .join("");

    el.catFilterRow.querySelectorAll(".chip").forEach((b) => {
      b.addEventListener("click", () => {
        state.cat = b.dataset.cat;
        renderAll();
      });
    });
  };

  // ---------- Render: Left Sample List ----------
  const renderSampleList = () => {
    const filtered = getFilteredSamples();
    const domainTotal = getDomainSamples().length;
    el.filteredCount.textContent = `显示 ${filtered.length} / ${domainTotal} 组`;

    if (filtered.length > 0 && !filtered.some((s) => s.id === state.selectedId)) {
      state.selectedId = filtered[0].id;
      syncSliderDefaultsForSample(filtered[0]);
    }

    const activeIdx = filtered.findIndex((s) => s.id === state.selectedId);
    el.pagerPos.textContent = filtered.length ? `${activeIdx + 1} / ${filtered.length}` : "0 / 0";
    el.btnPrev.disabled = activeIdx <= 0;
    el.btnNext.disabled = activeIdx < 0 || activeIdx >= filtered.length - 1;

    if (filtered.length === 0) {
      el.sampleList.innerHTML = `<div class="empty-state">当前筛选条件下暂无匹配样本，试试清空搜索或重置筛选。</div>`;
      return;
    }

    el.sampleList.innerHTML = filtered
      .map((s) => {
        const active = s.id === state.selectedId;
        const tagsHtml = [s.operation, ...s.categories.slice(0, 2)]
          .map((t) => `<span class="mini-tag">${escapeHtml(t)}</span>`)
          .join("");
        const gradeTip =
          s.domain === "material"
            ? `Seedream 5.0 Pro：${s.onlineGrade} / Nano 2.1：${s.onlineGradeNano21}`
            : `GPT Image 2.5 Sunburst：${s.onlineGrade}`;
        return `
          <button class="sample-item ${active ? "active" : ""}" data-id="${s.id}" role="option" aria-selected="${active}">
            <div class="sample-top">
              <div class="sample-id-wrap">
                <span class="sample-id">${s.id}</span>
                ${state.domain === "all" ? `<span class="domain-mini">${s.domain === "product" ? "商品" : "材质"}</span>` : ""}
              </div>
              <span class="grade-pill ${gradeClass(s.onlineGrade)}" title="${escapeHtml(gradeTip)}">${escapeHtml(s.onlineGrade)}</span>
            </div>
            <div class="sample-tags">${tagsHtml}</div>
          </button>
        `;
      })
      .join("");

    el.sampleList.querySelectorAll(".sample-item").forEach((btn) => {
      btn.addEventListener("click", () => selectSample(btn.dataset.id));
    });

    const activeEl = el.sampleList.querySelector(".sample-item.active");
    if (activeEl) activeEl.scrollIntoView({ block: "nearest" });
  };

  // ---------- Render: Model Toggles ----------
  const toggleSlot = (domainKey, slotKey) => {
    const set = state.visibleSlots[domainKey];
    if (set.has(slotKey)) {
      if (set.size <= 1) return;
      set.delete(slotKey);
    } else {
      set.add(slotKey);
    }
    renderKpiBar();
    renderStage();
  };

  const renderModelToggles = (sample) => {
    if (!sample) {
      el.modelToggles.innerHTML = "";
      return;
    }
    const d = sample.domain;
    const vis = state.visibleSlots[d];
    const mlist = DATA.modelMeta[d];

    const btns = [];
    btns.push(`
      <button class="mtoggle ${vis.has("scene") ? "active" : ""}" data-slot="scene" title="显示/隐藏图1原场景底图">原图</button>
    `);
    mlist.forEach((m) => {
      btns.push(`
        <button class="mtoggle ${vis.has(m.key) ? "active" : ""}" data-slot="${m.key}" title="${escapeHtml(m.name)}（${m.badge}）">
          ${m.role === "online" ? `<span class="online-dot" aria-hidden="true"></span>` : ""}
          <span>${escapeHtml(m.name)}</span>
        </button>
      `);
    });

    el.modelToggles.innerHTML = btns.join("");
    el.modelToggles.querySelectorAll("[data-slot]").forEach((b) => {
      b.addEventListener("click", () => toggleSlot(d, b.dataset.slot));
    });
  };

  // ---------- Render: Center Stage ----------
  const renderStage = () => {
    const sample = getSampleById(state.selectedId);
    const isGrid = state.viewMode === "grid";
    el.modelToggles.classList.toggle("hidden", !isGrid);
    el.toolbarDivider.classList.toggle("hidden", !isGrid);
    if (isGrid) renderModelToggles(sample);

    el.btnModeGrid.classList.toggle("active", isGrid);
    el.btnModeSlider.classList.toggle("active", !isGrid);
    el.stageGridWrap.classList.toggle("hidden", !isGrid);
    el.stageSliderWrap.classList.toggle("hidden", isGrid);

    if (!sample) {
      el.compareGrid.innerHTML = `<div class="empty-state">暂无可展示样本</div>`;
      return;
    }

    if (isGrid) {
      renderGridMode(sample);
    } else {
      renderSliderMode(sample);
    }
    requestAnimationFrame(applyStageTransform);
  };

  const renderGridMode = (sample) => {
    const d = sample.domain;
    const vis = state.visibleSlots[d];
    const mlist = DATA.modelMeta[d];

    const cards = [];
    if (vis.has("scene")) {
      cards.push({
        key: "scene",
        title: "图1 · 带标签原场景",
        role: "input",
        roleLabel: "底图",
        src: sample.scene,
        grade: "",
      });
    }
    mlist.forEach((m) => {
      if (!vis.has(m.key)) return;
      const res = sample.models[m.key];
      cards.push({
        key: m.key,
        title: m.name,
        role: m.role,
        roleLabel: m.badge,
        src: res.src,
        grade: res.grade,
      });
    });

    const n = cards.length;
    el.compareGrid.className = `compare-grid cols-${Math.min(5, Math.max(1, n))}`;
    el.compareGrid.innerHTML = cards
      .map((c) => {
        const isModel = c.key !== "scene";
        const gradeBadgeHtml = c.grade
          ? `<span class="grade-pill ${gradeClass(c.grade)}">${escapeHtml(c.grade)}</span>`
          : (n === 3 || n === 5 ? `<span class="card-sub-meta">带标签底图 · 同步缩放对照</span>` : "");
        return `
          <article class="img-card ${c.role === "online" ? "is-online" : ""}">
            <div class="card-head">
              <div class="card-title-wrap">
                <span class="card-title" title="${escapeHtml(c.title)}">${escapeHtml(c.title)}</span>
                <span class="role-tag ${c.role}">${escapeHtml(c.roleLabel)}</span>
              </div>
              <div class="card-actions">
                ${gradeBadgeHtml}
                ${isModel ? `<button class="card-slider-btn" data-open-slider="${c.key}" title="进入原图 vs 该模型滑杆对比">滑杆对比</button>` : ""}
              </div>
            </div>
            <div class="img-viewport" data-vp-key="${c.key}">
              <img class="is-loading" src="${escapeHtml(c.src)}" alt="${escapeHtml(sample.id + " " + c.title)}" draggable="false" decoding="async" fetchpriority="high" />
              <div class="viewport-overlay-tip">${isModel ? "滚轮同步放大 · 点击滑杆对比" : "滚轮同步放大 · 拖拽同步平移"}</div>
            </div>
          </article>
        `;
      })
      .join("");

    el.compareGrid.querySelectorAll(".img-viewport img").forEach((img) => {
      const done = () => img.classList.remove("is-loading");
      if (img.complete) done();
      else {
        img.addEventListener("load", done, { once: true });
        img.addEventListener("error", done, { once: true });
      }
    });

    el.compareGrid.querySelectorAll(".img-viewport").forEach((vp) => {
      const key = vp.dataset.vpKey;
      bindZoomViewport(vp, key !== "scene" ? key : null);
    });

    el.compareGrid.querySelectorAll("[data-open-slider]").forEach((btn) => {
      btn.addEventListener("click", () => openSliderWithModel(btn.dataset.openSlider));
    });
  };

  // ---------- Slider Mode ----------
  const syncSliderDefaultsForSample = (sample) => {
    if (!sample) return;
    const keys = ["scene", ...DATA.modelMeta[sample.domain].map((m) => m.key)];
    if (!keys.includes(state.sliderLeft)) state.sliderLeft = "scene";
    if (!keys.includes(state.sliderRight) || state.sliderRight === state.sliderLeft) {
      state.sliderRight = DATA.modelMeta[sample.domain][0].key;
    }
  };

  const openSliderWithModel = (modelKey) => {
    state.viewMode = "slider";
    state.sliderLeft = "scene";
    state.sliderRight = modelKey;
    state.sliderPos = 50;
    renderStage();
  };

  const getLayerInfo = (sample, key) => {
    if (key === "scene") {
      return {
        label: "图1 · 原场景",
        src: sample.scene,
        grade: "",
      };
    }
    const m = DATA.modelMeta[sample.domain].find((x) => x.key === key);
    const res = sample.models[key];
    return {
      label: m ? m.name : key,
      src: res?.src || sample.scene,
      grade: res?.grade || "",
    };
  };

  const setSliderPosition = (pct) => {
    state.sliderPos = Math.max(0, Math.min(100, pct));
    el.sliderDivider.style.left = `${state.sliderPos}%`;
    el.sliderLayerLeft.style.clipPath = `inset(0 ${100 - state.sliderPos}% 0 0)`;
  };

  const renderSliderMode = (sample) => {
    syncSliderDefaultsForSample(sample);
    const mlist = DATA.modelMeta[sample.domain];
    const options = [
      { value: "scene", label: "图1 · 原场景" },
      ...mlist.map((m) => ({
        value: m.key,
        label: `${m.name}（${m.badge}）`,
        triggerLabel: m.name,
      })),
    ];

    renderCustomDropdown(el.sliderLeftDropdown, {
      options,
      value: state.sliderLeft,
      onChange: (val) => {
        state.sliderLeft = val;
        renderSliderMode(sample);
      },
    });

    renderCustomDropdown(el.sliderRightDropdown, {
      options,
      value: state.sliderRight,
      onChange: (val) => {
        state.sliderRight = val;
        renderSliderMode(sample);
      },
    });

    el.sliderQuickModels.innerHTML = mlist
      .map(
        (m) => `
        <button class="quick-pill ${state.sliderRight === m.key && state.sliderLeft === "scene" ? "active" : ""}" data-quick-m="${m.key}">
          ${escapeHtml(m.name)}
        </button>
      `
      )
      .join("");

    el.sliderQuickModels.querySelectorAll("[data-quick-m]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.sliderLeft = "scene";
        state.sliderRight = btn.dataset.quickM;
        renderSliderMode(sample);
      });
    });

    const leftInfo = getLayerInfo(sample, state.sliderLeft);
    const rightInfo = getLayerInfo(sample, state.sliderRight);
    el.sliderImgLeft.src = leftInfo.src;
    el.sliderImgRight.src = rightInfo.src;
    el.sliderLabelLeft.innerHTML = `<span>${escapeHtml(leftInfo.label)}</span>${leftInfo.grade ? `<span class="grade-pill ${gradeClass(leftInfo.grade)}">${escapeHtml(leftInfo.grade)}</span>` : ""}`;
    el.sliderLabelRight.innerHTML = `<span>${escapeHtml(rightInfo.label)}</span>${rightInfo.grade ? `<span class="grade-pill ${gradeClass(rightInfo.grade)}">${escapeHtml(rightInfo.grade)}</span>` : ""}`;

    el.sliderVerdictBar.innerHTML = `
      <div class="verdict-side">
        <span class="picker-tag left-tag">左</span>
        <strong>${escapeHtml(leftInfo.label)}</strong>
        ${leftInfo.grade ? `<span class="grade-pill ${gradeClass(leftInfo.grade)}">${escapeHtml(leftInfo.grade)}</span>` : `<span class="insp-sub">带标签原场景</span>`}
      </div>
      <div class="verdict-side">
        <span class="picker-tag right-tag">右</span>
        <strong>${escapeHtml(rightInfo.label)}</strong>
        ${rightInfo.grade ? `<span class="grade-pill ${gradeClass(rightInfo.grade)}">${escapeHtml(rightInfo.grade)}</span>` : `<span class="insp-sub">带标签原场景</span>`}
      </div>
    `;

    setSliderPosition(state.sliderPos);
    requestAnimationFrame(applyStageTransform);
  };

  (() => {
    let dragMode = null;
    let startX = 0;
    let startY = 0;
    let origPanX = 0;
    let origPanY = 0;

    const updateDividerFromClientX = (clientX) => {
      const rect = el.sliderStage.getBoundingClientRect();
      if (!rect.width) return;
      setSliderPosition(((clientX - rect.left) / rect.width) * 100);
    };

    el.sliderHandle.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      dragMode = "divider";
      el.sliderStage.setPointerCapture(e.pointerId);
    });

    el.sliderDivider.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      dragMode = "divider";
      el.sliderStage.setPointerCapture(e.pointerId);
    });

    el.sliderStage.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      const rect = el.sliderStage.getBoundingClientRect();
      const dividerPx = rect.left + (state.sliderPos / 100) * rect.width;
      if (Math.abs(e.clientX - dividerPx) < 22 || state.zoom <= 1.01) {
        dragMode = "divider";
        updateDividerFromClientX(e.clientX);
      } else {
        dragMode = "pan";
        startX = e.clientX;
        startY = e.clientY;
        origPanX = state.panX;
        origPanY = state.panY;
        el.sliderStage.classList.add("dragging");
      }
      el.sliderStage.setPointerCapture(e.pointerId);
    });

    el.sliderStage.addEventListener("pointermove", (e) => {
      if (!dragMode) return;
      if (dragMode === "divider") {
        updateDividerFromClientX(e.clientX);
      } else if (dragMode === "pan") {
        const rect = el.sliderStage.getBoundingClientRect();
        state.panX = origPanX + (e.clientX - startX) / (rect.width * state.zoom);
        state.panY = origPanY + (e.clientY - startY) / (rect.height * state.zoom);
        applyStageTransform();
      }
    });

    const endSliderDrag = () => {
      dragMode = null;
      el.sliderStage.classList.remove("dragging");
    };
    el.sliderStage.addEventListener("pointerup", endSliderDrag);
    el.sliderStage.addEventListener("pointercancel", endSliderDrag);

    el.sliderStage.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
        zoomAtPoint(el.sliderStage, e.clientX, e.clientY, factor);
      },
      { passive: false }
    );

    el.sliderStage.addEventListener("dblclick", (e) => {
      if (state.zoom > 1.15) resetZoom();
      else zoomAtPoint(el.sliderStage, e.clientX, e.clientY, 2.4);
    });
  })();

  // ---------- Render: Right Sidebar ----------
  const renderInspector = () => {
    const s = getSampleById(state.selectedId);
    if (!s) {
      el.inspectorContent.innerHTML = `<div class="empty-state">请选择左侧样本</div>`;
      return;
    }

    const gradesHtml =
      s.domain === "product"
        ? `<span class="grade-pill ${gradeClass(s.onlineGrade)}">GPT Image 2.5 Sunburst · ${escapeHtml(s.onlineGrade)}</span>`
        : `
          <span class="grade-pill ${gradeClass(s.onlineGradeNano21)}">Nano 2.1 · ${escapeHtml(s.onlineGradeNano21)}</span>
          <span class="grade-pill ${gradeClass(s.onlineGrade)}">Seedream 5.0 Pro · ${escapeHtml(s.onlineGrade)}</span>
        `;

    const refsHtml = s.refs
      .map(
        (r) => `
        <div class="ref-tile" data-lb-src="${escapeHtml(r.src)}" data-lb-title="${escapeHtml(s.id + " · " + r.label)}">
          <img src="${escapeHtml(r.src)}" alt="${escapeHtml(r.label)}" decoding="async" />
          <span class="input-cap">${escapeHtml(r.label)}</span>
          <span class="input-zoom-hint">高清放大</span>
        </div>
      `
      )
      .join("");

    el.inspectorContent.innerHTML = `
      <div class="case-hero">
        <div class="case-hero-top">
          <div class="case-hero-id-wrap">
            <span class="case-hero-id">${s.id}</span>
            <span class="domain-mini">${escapeHtml(s.domainLabel)}</span>
          </div>
          <span class="insp-sub">参考图 ${s.refCount} 张</span>
        </div>
        <div class="case-hero-grades">${gradesHtml}</div>
        <div class="case-meta-line">
          <span>${escapeHtml(s.operation)}</span>
          <span>·</span>
          <span>${s.tagCount} 个定位标签</span>
        </div>
        <div class="sample-tags">
          ${s.categories.map((c) => `<span class="mini-tag">${escapeHtml(c)}</span>`).join("")}
        </div>
      </div>

      <div class="insp-section">
        <div class="insp-header">
          <span class="insp-title">输入图（底图与参考）</span>
          <span class="insp-sub">点击任意图片高清放大</span>
        </div>
        <div class="input-scene-box" data-lb-src="${escapeHtml(s.scene)}" data-lb-title="${escapeHtml(s.id + " · 图1 带标签原场景")}">
          <img src="${escapeHtml(s.scene)}" alt="图1 带标签原场景" decoding="async" />
          <span class="input-cap">图1 · 带标签原场景</span>
          <span class="input-zoom-hint">高清放大</span>
        </div>
        <div class="ref-stack">
          ${refsHtml}
        </div>
      </div>
    `;

    el.inspectorContent.querySelectorAll("[data-lb-src]").forEach((box) => {
      box.addEventListener("click", () => openLightbox(box.dataset.lbSrc, box.dataset.lbTitle));
    });
  };

  // ---------- Lightbox ----------
  let lbZoom = 1, lbX = 0, lbY = 0;
  const applyLbTransform = () => {
    if (lbZoom <= 1.001) { lbZoom = 1; lbX = 0; lbY = 0; }
    el.lbZoomReadout.textContent = `${Math.round(lbZoom * 100)}%`;
    el.lbImg.style.transform = `scale(${lbZoom}) translate(${lbX}px, ${lbY}px)`;
    el.lbViewport.classList.toggle("zoomed", lbZoom > 1.01);
  };

  const openLightbox = (src, title) => {
    lbZoom = 1; lbX = 0; lbY = 0;
    el.lightboxTitle.textContent = title;
    el.lbImg.src = src;
    el.lightbox.classList.remove("hidden");
    applyLbTransform();
  };

  const closeLightbox = () => el.lightbox.classList.add("hidden");

  (() => {
    let dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;
    el.lbViewport.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        lbZoom = clampZoom(lbZoom * (e.deltaY < 0 ? 1.2 : 1 / 1.2));
        applyLbTransform();
      },
      { passive: false }
    );
    el.lbViewport.addEventListener("pointerdown", (e) => {
      if (lbZoom <= 1.01) return;
      dragging = true; sx = e.clientX; sy = e.clientY; ox = lbX; oy = lbY;
      el.lbViewport.classList.add("dragging");
      el.lbViewport.setPointerCapture(e.pointerId);
    });
    el.lbViewport.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      lbX = ox + (e.clientX - sx) / lbZoom;
      lbY = oy + (e.clientY - sy) / lbZoom;
      applyLbTransform();
    });
    const endLb = () => { dragging = false; el.lbViewport.classList.remove("dragging"); };
    el.lbViewport.addEventListener("pointerup", endLb);
    el.lbViewport.addEventListener("pointercancel", endLb);
    el.lbResetBtn.addEventListener("click", () => { lbZoom = 1; lbX = 0; lbY = 0; applyLbTransform(); });
    el.lbCloseBtn.addEventListener("click", closeLightbox);
    el.lightboxBackdrop.addEventListener("click", closeLightbox);
  })();

  // ---------- Smart Preloading ----------
  const preloaded = new Set();
  const preloadUrl = (url) => {
    if (!url || preloaded.has(url)) return;
    preloaded.add(url);
    const img = new Image();
    img.decoding = "async";
    img.src = url;
  };

  const preloadNeighbors = () => {
    const filtered = getFilteredSamples();
    const idx = filtered.findIndex((s) => s.id === state.selectedId);
    if (idx < 0) return;
    [filtered[idx + 1], filtered[idx - 1]].forEach((s) => {
      if (!s) return;
      preloadUrl(s.scene);
      s.refs.forEach((r) => preloadUrl(r.src));
      const vis = state.visibleSlots[s.domain];
      DATA.modelMeta[s.domain].forEach((m) => {
        if (vis.has(m.key)) preloadUrl(s.models[m.key]?.src);
      });
    });
  };

  // ---------- Navigation & Render All ----------
  const selectSample = (id) => {
    const target = getSampleById(id);
    if (!target) return;
    state.selectedId = id;
    syncSliderDefaultsForSample(target);
    resetZoom();
    renderSampleList();
    renderKpiBar();
    renderStage();
    renderInspector();
    preloadNeighbors();
  };

  const stepSample = (delta) => {
    const filtered = getFilteredSamples();
    const idx = filtered.findIndex((s) => s.id === state.selectedId);
    if (idx < 0) return;
    const next = filtered[idx + delta];
    if (next) selectSample(next.id);
  };

  const renderAll = () => {
    renderDynamicFilters();
    renderSampleList();
    renderKpiBar();
    renderStage();
    renderInspector();
    preloadNeighbors();
  };

  // ---------- Global Events ----------
  el.domainTabs.querySelectorAll(".domain-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      el.domainTabs.querySelectorAll(".domain-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      state.domain = tab.dataset.domain;
      state.op = "all";
      state.cat = "all";
      resetZoom();
      renderAll();
    });
  });

  el.searchInput.addEventListener("input", () => {
    state.search = el.searchInput.value;
    renderSampleList();
    renderStage();
    renderInspector();
  });

  el.btnToggleFilters.addEventListener("click", () => {
    const collapsed = el.filterPanel.classList.toggle("collapsed");
    el.btnToggleFilters.textContent = collapsed ? "筛选 ▸" : "筛选 ▾";
  });

  el.btnResetFilters.addEventListener("click", () => {
    state.search = "";
    state.status = "all";
    state.op = "all";
    state.cat = "all";
    el.searchInput.value = "";
    renderAll();
  });

  el.btnPrev.addEventListener("click", () => stepSample(-1));
  el.btnNext.addEventListener("click", () => stepSample(1));

  el.btnModeGrid.addEventListener("click", () => { state.viewMode = "grid"; renderStage(); });
  el.btnModeSlider.addEventListener("click", () => { state.viewMode = "slider"; renderStage(); });

  el.btnZoomIn.addEventListener("click", () => { state.zoom = clampZoom(state.zoom * 1.25); applyStageTransform(); });
  el.btnZoomOut.addEventListener("click", () => { state.zoom = clampZoom(state.zoom / 1.25); applyStageTransform(); });
  el.btnZoomReset.addEventListener("click", resetZoom);

  el.btnTheme.addEventListener("click", () => {
    state.theme = state.theme === "light" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", state.theme);
    el.themeLabel.textContent = state.theme === "light" ? "暗室看图" : "浅色画廊";
  });

  el.btnHelp.addEventListener("click", () => el.helpModal.classList.remove("hidden"));
  el.helpCloseBtn.addEventListener("click", () => el.helpModal.classList.add("hidden"));
  el.helpBackdrop.addEventListener("click", () => el.helpModal.classList.add("hidden"));

  window.addEventListener("resize", () => requestAnimationFrame(applyStageTransform));

  window.addEventListener("keydown", (e) => {
    if (e.target && ["INPUT", "TEXTAREA"].includes(e.target.tagName)) return;
    if (e.key === "Escape") {
      closeAllDropdowns();
      if (!el.lightbox.classList.contains("hidden")) { closeLightbox(); return; }
      if (!el.helpModal.classList.contains("hidden")) { el.helpModal.classList.add("hidden"); return; }
      if (state.viewMode === "slider") { state.viewMode = "grid"; renderStage(); return; }
    }
    if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); stepSample(-1); }
    else if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); stepSample(1); }
    else if (e.key === "0") { resetZoom(); }
    else if (e.key === "=" || e.key === "+") { state.zoom = clampZoom(state.zoom * 1.25); applyStageTransform(); }
    else if (e.key === "-") { state.zoom = clampZoom(state.zoom / 1.25); applyStageTransform(); }
    else if (e.key === "c" || e.key === "C") { state.viewMode = state.viewMode === "grid" ? "slider" : "grid"; renderStage(); }
  });

  // ---------- Init ----------
  renderAll();
})();
