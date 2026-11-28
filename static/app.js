(() => {
  const $ = (s) => document.querySelector(s);
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const CONDITION_INFO = {
    "Needs repair": ["🔧", "Cracks, seepage"],
    "Average": ["🙂", "Lived-in, fine"],
    "Good": ["👍", "Well kept"],
    "Like new": ["✨", "Fresh and modern"],
  };
  const WALL = { "Needs repair": "#DDD3C8", "Average": "#FFEBAE", "Good": "#FFCDB9", "Like new": "#BDEBD5" };

  let meta, saved = [], shown = 0, timer, controller, firstRender = true;
  const state = {
    city: "Jaipur", location: "Malviya Nagar", area_sqft: 1200, bhk: 3, bathrooms: 2, balconies: 1,
    condition: "Good", age_years: 5, floor: 3, furnishing: "Semi-furnished", parking: 1,
  };

  /* ---------- formatting ---------- */
  const parts = (n) => (n >= 1e7 ? { num: (n / 1e7).toFixed(2), unit: "Cr" } : { num: (n / 1e5).toFixed(1), unit: "Lakh" });
  const money = (n) => { const p = parts(n); return `₹${p.num} ${p.unit}`; };
  const short = (n) => {
    const a = Math.abs(n), s = n < 0 ? "−" : "+";
    return a >= 1e7 ? `${s}₹${(a / 1e7).toFixed(2)} Cr` : `${s}₹${(a / 1e5).toFixed(1)} L`;
  };
  const inr = (n) => n.toLocaleString("en-IN");

  /* ---------- build controls ---------- */
  function setPct(el) {
    el.style.setProperty("--pct", ((el.value - el.min) / (el.max - el.min)) * 100 + "%");
  }

  function buildCity() {
    $("#cityTabs").innerHTML = meta.cities.map((c) =>
      `<button type="button" class="tab" role="tab" data-city="${c.city}" aria-selected="${c.city === state.city}">${c.city}</button>`).join("");
    const localities = meta.cities.find((c) => c.city === state.city).localities;
    $("#localityChips").innerHTML = localities.map((l) =>
      `<button type="button" class="chip" data-loc="${l}" aria-pressed="${l === state.location}">${l}</button>`).join("");
  }

  function buildStatic() {
    const L = meta.limits;
    $("#condCards").innerHTML = meta.conditions.map((c) =>
      `<button type="button" class="cond" data-c="${c}" aria-pressed="${c === state.condition}"><span class="em">${CONDITION_INFO[c][0]}</span><b>${c}</b><small>${CONDITION_INFO[c][1]}</small></button>`).join("");
    $("#furnSeg").innerHTML = meta.furnishing.map((f) =>
      `<button type="button" data-f="${f}" aria-pressed="${f === state.furnishing}">${f}</button>`).join("");
    [["area", "area_sqft"], ["age", "age_years"], ["floor", "floor"]].forEach(([id, key]) => {
      const el = $("#" + id);
      el.min = L[key][0]; el.max = L[key][1]; el.step = key === "area_sqft" ? 25 : 1;
    });
    $("#areaNum").min = L.area_sqft[0]; $("#areaNum").max = L.area_sqft[1];
  }

  function syncControls() {
    $("#area").value = state.area_sqft; $("#areaNum").value = state.area_sqft;
    $("#age").value = state.age_years; $("#floor").value = state.floor;
    $("#ageOut").textContent = state.age_years === 0 ? "Brand new" : `${state.age_years} year${state.age_years > 1 ? "s" : ""}`;
    $("#floorOut").textContent = state.floor === 0 ? "Ground floor" : `Floor ${state.floor}`;
    ["#area", "#age", "#floor"].forEach((s) => setPct($(s)));
    document.querySelectorAll(".stepper").forEach((st) => {
      const key = st.dataset.key, [lo, hi] = meta.limits[key];
      st.querySelector("input").value = state[key];
      st.querySelector('[data-d="-1"]').disabled = state[key] <= lo;
      st.querySelector('[data-d="1"]').disabled = state[key] >= hi;
    });
    const bal = state.balconies ? `${state.balconies} balcon${state.balconies > 1 ? "ies" : "y"}` : "no balcony";
    $("#summary").textContent = `${state.bhk} BHK · ${bal} · ${inr(state.area_sqft)} sq ft · ${state.location}, ${state.city}`;
  }

  /* ---------- the house illustration ---------- */
  function house() {
    const s = state, w = 150 + ((s.area_sqft - 300) / 4700) * 140, cx = 190, x0 = cx - w / 2, ground = 250;
    const two = s.bhk >= 4, bodyH = two ? 150 : 100, top = ground - bodyH;
    const wall = WALL[s.condition], worn = s.condition === "Needs repair";
    const roof = worn ? "#9C93B5" : "#A99AE6";
    let svg = "";

    // tree (left) and bush
    svg += `<rect x="20" y="206" width="8" height="44" rx="3" fill="#B49A86"/><circle cx="24" cy="196" r="26" fill="${worn ? "#BFD8C6" : "#A9E0C2"}"/><circle cx="38" cy="210" r="15" fill="${worn ? "#BFD8C6" : "#A9E0C2"}"/>`;

    // garage with car(s)
    if (s.parking > 0) {
      const gx = x0 + w;
      svg += `<rect x="${gx}" y="${ground - 66}" width="64" height="66" fill="#E8E0FF"/><rect x="${gx - 4}" y="${ground - 72}" width="72" height="9" rx="3" fill="${roof}"/>
        <rect x="${gx + 8}" y="${ground - 38}" width="48" height="22" rx="9" fill="#FFB8A3"/><rect x="${gx + 16}" y="${ground - 50}" width="30" height="16" rx="7" fill="#FFB8A3"/><rect x="${gx + 21}" y="${ground - 46}" width="20" height="9" rx="3" fill="#D6E8FF"/>
        <circle cx="${gx + 20}" cy="${ground - 16}" r="6" fill="#2E2547"/><circle cx="${gx + 44}" cy="${ground - 16}" r="6" fill="#2E2547"/>`;
      if (s.parking > 1) svg += `<text x="${gx + 32}" y="${ground - 78}" text-anchor="middle" font-size="13" font-weight="700" fill="#2E2547">×${s.parking}</text>`;
    }

    // body + roof + chimney
    svg += `<rect x="${x0 + w * 0.7}" y="${top - 70}" width="18" height="46" fill="#C9BDF3"/>`;
    svg += `<rect x="${x0}" y="${top}" width="${w}" height="${bodyH}" rx="6" fill="${wall}"/>`;
    if (two) svg += `<rect x="${x0}" y="${top + 74}" width="${w}" height="4" fill="rgba(46,37,71,.12)"/>`;
    svg += `<polygon points="${x0 - 16},${top + 2} ${cx},${top - 62} ${x0 + w + 16},${top + 2}" fill="${roof}" stroke="${roof}" stroke-width="6" stroke-linejoin="round"/>`;

    // windows and door
    const lit = (i) => s.furnishing === "Fully furnished" || (s.furnishing === "Semi-furnished" && i % 2 === 0);
    let wi = 0;
    const spots = [];
    const winRow = (count, y, withDoor) => {
      const items = count + (withDoor ? 1 : 0), doorAt = Math.floor(items / 2), ww = Math.min(28, (w / items) * 0.58);
      let out = "", placed = 0;
      for (let i = 0; i < items; i++) {
        const x = x0 + (w * (i + 0.5)) / items;
        if (withDoor && i === doorAt) {
          out += `<path d="M${x - 15} ${ground}V${ground - 38}a15 15 0 0 1 30 0V${ground}z" fill="#8D7BDA"/><circle cx="${x + 8}" cy="${ground - 26}" r="2.5" fill="#FFF0B3"/>`;
        } else {
          const on = lit(wi++);
          spots.push([x, y, ww]);
          out += `<g><rect x="${x - ww / 2}" y="${y}" width="${ww}" height="${ww * 1.15}" rx="6" fill="${on ? "#FFE7A0" : "#EAF4FF"}" stroke="#fff" stroke-width="3"/>${on ? `<rect class="glow" x="${x - ww / 2}" y="${y}" width="${ww}" height="${ww * 1.15}" rx="6" fill="#FFD66B" opacity=".35"/>` : ""}<path d="M${x} ${y}v${ww * 1.15}M${x - ww / 2} ${y + ww * 0.57}h${ww}" stroke="#fff" stroke-width="2"/></g>`;
        }
        placed++;
      }
      return out;
    };
    if (two) svg += winRow(Math.floor(s.bhk / 2), top + 22, false) + winRow(Math.ceil(s.bhk / 2), top + 92, true);
    else svg += winRow(s.bhk, top + 28, true);

    // balconies: railed ledges under windows, upper floor first
    const order = two ? spots.slice(0, Math.floor(s.bhk / 2)).concat(spots.slice(Math.floor(s.bhk / 2))) : spots;
    order.slice(0, s.balconies).forEach(([x, y, ww]) => {
      const by = y + ww * 1.15 + 2, bw = ww + 12;
      svg += `<rect x="${x - bw / 2}" y="${by}" width="${bw}" height="4" rx="2" fill="#8D7BDA"/><path d="M${x - bw / 2 + 2} ${by - 9}h${bw - 4}M${[0, 1, 2, 3, 4].map((i) => `${x - bw / 2 + 2 + (i * (bw - 4)) / 4} ${by - 9}v9`).join("M")}" stroke="#8D7BDA" stroke-width="1.5" fill="none"/><circle cx="${x + bw / 2 - 7}" cy="${by - 4}" r="3.5" fill="#A9E0C2"/>`;
    });

    // condition details
    if (worn) {
      svg += `<path d="M${x0 + 18} ${top + 6} l10 22 l-8 16 l12 20" fill="none" stroke="#6B5F7E" stroke-width="2.5" stroke-linecap="round" opacity=".55"/>
        <ellipse cx="${x0 + w - 28}" cy="${top + bodyH - 20}" rx="18" ry="9" fill="#6B5F7E" opacity=".18"/><rect x="${cx - 18}" y="${top - 40}" width="14" height="8" rx="2" fill="#C9BFDA" transform="rotate(8 ${cx} ${top - 36})"/>`;
    } else {
      svg += `<circle cx="${x0 + 22}" cy="${ground - 6}" r="12" fill="#A9E0C2"/><circle cx="${x0 + w - 24}" cy="${ground - 6}" r="12" fill="#A9E0C2"/>`;
      if (s.condition !== "Average") svg += `<circle cx="${x0 + 16}" cy="${ground - 12}" r="3.5" fill="#FF9FB8"/><circle cx="${x0 + 28}" cy="${ground - 9}" r="3.5" fill="#FFF0B3"/><circle cx="${x0 + w - 28}" cy="${ground - 12}" r="3.5" fill="#FF9FB8"/>`;
    }
    if (s.condition === "Like new") {
      [[x0 - 8, top - 20], [x0 + w + 6, top + 10], [cx + 20, top - 74]].forEach(([x, y], i) =>
        svg += `<path class="twinkle" style="animation-delay:${i * 0.4}s" d="M${x} ${y - 9}l2.6 6.4 6.4 2.6-6.4 2.6L${x} ${y + 9}l-2.6-6.4-6.4-2.6 6.4-2.6z" fill="#FFD66B"/>`);
    }
    return svg;
  }

  function drawHouse() {
    const layer = $("#houseLayer");
    layer.innerHTML = house();
    layer.classList.remove("pop", "enter");
    void layer.getBoundingClientRect(); // restart the animation
    if (!reduceMotion) layer.classList.add(firstRender ? "enter" : "pop");
    firstRender = false;
  }

  /* ---------- prediction ---------- */
  function countTo(target) {
    const from = shown, start = performance.now(), dur = reduceMotion ? 0 : 750;
    const step = (now) => {
      const t = dur ? Math.min(1, (now - start) / dur) : 1, e = 1 - Math.pow(1 - t, 3), v = from + (target - from) * e;
      const p = parts(v);
      $("#priceNum").textContent = p.num; $("#priceUnit").textContent = p.unit;
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    shown = target;
  }

  function showFactors(factors) {
    const max = Math.max(...factors.map((f) => Math.abs(f.impact_inr)), 1);
    $("#factorList").innerHTML = factors.map((f) => {
      const pos = f.impact_inr >= 0;
      return `<li><span>${f.factor}</span><span class="track"><span class="bar ${pos ? "pos" : "neg"}" data-w="${(Math.abs(f.impact_inr) / max) * 50}"></span></span><span class="val">${short(f.impact_inr)}</span></li>`;
    }).join("");
    requestAnimationFrame(() => requestAnimationFrame(() =>
      document.querySelectorAll(".bar").forEach((b) => (b.style.width = b.dataset.w + "%"))));
  }

  async function predict() {
    controller?.abort();
    controller = new AbortController();
    const card = $("#priceCard");
    card.classList.add("loading");
    const { city, _price, ...payload } = state;
    try {
      const res = await fetch("/api/predict", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload), signal: controller.signal,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      $("#err").hidden = true;
      countTo(data.price_inr);
      $("#rangeLine").textContent = `Likely between ${money(data.low_inr)} and ${money(data.high_inr)}`;
      $("#perSq").textContent = `About ₹${inr(data.price_per_sqft)} per sq ft`;
      $("#miniPrice").textContent = money(data.price_inr);
      showFactors(data.factors);
      state._price = data.price_inr;
      card.classList.remove("landed"); void card.offsetWidth; card.classList.add("landed");
    } catch (e) {
      if (e.name === "AbortError") return;
      $("#err").hidden = false;
      $("#err").textContent = e.message === "Failed to fetch" ? "Can't reach the server. Check that the app is running, then change any detail to retry." : e.message;
    } finally {
      if (!controller.signal.aborted) card.classList.remove("loading");
    }
  }

  function changed() {
    syncControls();
    drawHouse();
    clearTimeout(timer);
    timer = setTimeout(predict, 300);
  }

  /* ---------- saved estimates ---------- */
  function renderSaved() {
    $("#savedList").innerHTML = saved.map((s, i) =>
      `<li><button type="button" class="load" data-i="${i}"><span>${s.state.bhk} BHK · ${s.state.location}</span><b>${money(s.price)}</b></button><button type="button" class="x" data-x="${i}" aria-label="Remove saved estimate">✕</button></li>`).join("");
  }

  /* ---------- events ---------- */
  function bind() {
    $("#cityTabs").addEventListener("click", (e) => {
      const b = e.target.closest("[data-city]"); if (!b) return;
      state.city = b.dataset.city;
      state.location = meta.cities.find((c) => c.city === state.city).localities[0];
      buildCity(); changed();
    });
    $("#localityChips").addEventListener("click", (e) => {
      const b = e.target.closest("[data-loc]"); if (!b) return;
      state.location = b.dataset.loc; buildCity(); changed();
    });
    $("#condCards").addEventListener("click", (e) => {
      const b = e.target.closest("[data-c]"); if (!b) return;
      state.condition = b.dataset.c;
      document.querySelectorAll(".cond").forEach((c) => c.setAttribute("aria-pressed", c === b));
      changed();
    });
    $("#furnSeg").addEventListener("click", (e) => {
      const b = e.target.closest("[data-f]"); if (!b) return;
      state.furnishing = b.dataset.f;
      document.querySelectorAll("#furnSeg button").forEach((c) => c.setAttribute("aria-pressed", c === b));
      changed();
    });
    document.querySelectorAll(".stepper").forEach((st) => st.addEventListener("click", (e) => {
      const b = e.target.closest("[data-d]"); if (!b) return;
      const [lo, hi] = meta.limits[st.dataset.key];
      state[st.dataset.key] = Math.min(hi, Math.max(lo, state[st.dataset.key] + +b.dataset.d));
      changed();
    }));
    document.querySelectorAll(".stepper input").forEach((inp) => inp.addEventListener("change", () => {
      const key = inp.closest(".stepper").dataset.key, [lo, hi] = meta.limits[key];
      state[key] = Math.min(hi, Math.max(lo, Math.round(+inp.value || lo)));
      if (key === "bhk") state.parking = Math.min(state.parking, state.bhk);
      changed();
    }));
    [["#area", "area_sqft"], ["#age", "age_years"], ["#floor", "floor"]].forEach(([sel, key]) =>
      $(sel).addEventListener("input", (e) => { state[key] = +e.target.value; changed(); }));
    $("#areaNum").addEventListener("change", (e) => {
      const [lo, hi] = meta.limits.area_sqft;
      state.area_sqft = Math.min(hi, Math.max(lo, Math.round(+e.target.value || lo))); changed();
    });
    $("#saveBtn").addEventListener("click", () => {
      if (!state._price) return;
      saved = [{ state: { ...state }, price: state._price }, ...saved].slice(0, 4);
      renderSaved();
    });
    $("#savedList").addEventListener("click", (e) => {
      const x = e.target.closest("[data-x]"), l = e.target.closest("[data-i]");
      if (x) { saved.splice(+x.dataset.x, 1); renderSaved(); }
      else if (l) {
        const { _price, ...rest } = saved[+l.dataset.i].state;
        Object.assign(state, rest); buildCity(); buildStatic(); changed();
      }
    });
  }

  /* ---------- start ---------- */
  fetch("/api/meta").then((r) => r.json()).then((m) => {
    meta = m;
    buildCity(); buildStatic(); bind(); changed();
    const mt = m.metrics;
    $("#foot").textContent = `Estimates come from a ${mt.model.toLowerCase()} model trained on ${inr(mt.train_rows)} homes (R² ${mt.r2.toFixed(2)}, typically within ${mt.mape_pct.toFixed(1)}%). Treat them as a starting point, not a valuation.`;
  }).catch(() => {
    $("#err").hidden = false;
    $("#err").textContent = "Can't load the app data. Start the server with `python app.py` and refresh.";
  });
})();
