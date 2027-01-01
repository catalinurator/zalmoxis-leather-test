// Vizualizator 3D/360 pentru paginile de produs. Instrucțiuni: viewer360/README.md
//
//   <div data-view360="geanta-vintage"></div>
//   <script type="module" src="../viewer360/viewer360.js"></script>
//
// Citește câmpul "view360" din products-data/<nume>.json. Dacă produsul nu are
// material 3D/360, nu afișează nimic.

const ROOT = new URL("../", import.meta.url);
const MIN_FRAMES = 12; // sub acest număr rotirea „sare" și nu arată a 360°

const TEXT = {
    ro: {
        open: "Vezi în 360°", openSample: "Vezi în 3D", close: "Închide", loading: "Se încarcă…",
        left: "Rotește la stânga", right: "Rotește la dreapta", zoomIn: "Apropie", zoomOut: "Depărtează", unfold: "Deschide produsul", fold: "Închide produsul", unroll: "Desfășoară cureaua", roll: "Rulează cureaua",
        tap: "Atinge produsul ca să-l deschizi sau să-l închizi.", tapRoll: "Atinge cureaua ca s-o desfășori sau s-o rulezi.",
        hint: "Trage pentru a roti. Apropie cu două degete sau cu rotița mouse-ului.",
        sample: "Ilustrație 3D făcută după fotografie. Părțile care nu se văd în poză sunt orientative.",
        error: "Vizualizarea nu s-a putut încărca. Verifică internetul și încearcă din nou."
    },
    en: {
        open: "View in 360°", openSample: "View in 3D", close: "Close", loading: "Loading…",
        left: "Rotate left", right: "Rotate right", zoomIn: "Zoom in", zoomOut: "Zoom out", unfold: "Open the product", fold: "Close the product", unroll: "Unroll the belt", roll: "Roll up the belt",
        tap: "Tap the product to open or close it.", tapRoll: "Tap the belt to unroll it or roll it up.",
        hint: "Drag to rotate. Pinch or use the mouse wheel to zoom.",
        sample: "3D illustration based on the photo. Parts not visible in the photo are indicative.",
        error: "The view could not be loaded. Check your connection and try again."
    }
};

const ICON = {
    spin: '<path d="M21 12c0 2.2-4 4-9 4s-9-1.8-9-4 4-4 9-4c2.3 0 4.4.4 6 1"/><path d="M19 5v4.4h-4.4"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>',
    zoomIn: '<path d="M12 5v14M5 12h14"/>', zoomOut: '<path d="M5 12h14"/>'
};
const icon = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[name]}</svg>`;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const asset = (path) => new URL(String(path).replace(/^\/+/, ""), ROOT).href;

function texts() {
    let lang = null;
    try { lang = localStorage.getItem("zalmoxisLang"); } catch (e) { /* stocare blocată */ }
    return TEXT[lang || document.documentElement.lang] || TEXT.ro;
}

// --- Varianta cu poze: un cerc de cadre la nivelul produsului și, opțional, unul de sus ---
function photoSpin(stage, rows, onProgress) {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    stage.append(canvas);

    const images = rows.map((row) => row.map(() => null));
    const pointers = new Map();
    let angle = 0, row = 0, tilt = 0, zoom = 1, panX = 0, panY = 0;
    let velocity = 0, pinch = null, raf = 0, queued = false, closed = false;

    function current() {
        const list = images[row], n = list.length;
        const want = ((Math.round(angle * n) % n) + n) % n;
        for (let d = 0; d <= n / 2; d++) {
            const hit = list[(want + d) % n] || list[(want - d + n) % n];
            if (hit) return hit;
        }
        return images.flat().find(Boolean);
    }
    function draw() {
        queued = false;
        const img = current();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (!img) return;
        const s = Math.min(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight) * zoom;
        const w = img.naturalWidth * s, h = img.naturalHeight * s, k = canvas.width / (stage.clientWidth || 1);
        const limX = Math.max(0, (w / k - stage.clientWidth) / 2), limY = Math.max(0, (h / k - stage.clientHeight) / 2);
        panX = clamp(panX, -limX, limX);
        panY = clamp(panY, -limY, limY);
        ctx.drawImage(img, (canvas.width - w) / 2 + panX * k, (canvas.height - h) / 2 + panY * k, w, h);
    }
    const redraw = () => { if (!queued && !closed) { queued = true; requestAnimationFrame(draw); } };
    const resize = new ResizeObserver(() => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.max(1, Math.round(stage.clientWidth * dpr));
        canvas.height = Math.max(1, Math.round(stage.clientHeight * dpr));
        draw();
    });
    resize.observe(stage);

    function setZoom(z) { zoom = clamp(z, 1, 4); redraw(); }
    function setTilt(t) {
        tilt = clamp(t, 0, 1);
        if (rows.length > 1) row = tilt > 0.5 ? 1 : 0;
    }
    function glide() {
        velocity *= 0.94;
        angle += velocity;
        redraw();
        raf = Math.abs(velocity) > 0.0004 ? requestAnimationFrame(glide) : 0;
    }
    const spread = () => {
        const [a, b] = [...pointers.values()];
        return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    };
    stage.addEventListener("pointerdown", (e) => {
        if (e.button) return;
        stage.setPointerCapture(e.pointerId);
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        cancelAnimationFrame(raf); raf = 0; velocity = 0;
        pinch = pointers.size === 2 ? { ...spread(), zoom } : null;
        stage.classList.add("is-dragging");
    });
    stage.addEventListener("pointermove", (e) => {
        const last = pointers.get(e.pointerId);
        if (!last) return;
        const dx = e.clientX - last.x, dy = e.clientY - last.y;
        last.x = e.clientX; last.y = e.clientY;
        if (pinch && pointers.size === 2) {
            const now = spread();
            panX += now.x - pinch.x; panY += now.y - pinch.y;
            pinch.x = now.x; pinch.y = now.y;
            setZoom(pinch.zoom * now.d / pinch.d);
        } else if (pointers.size === 1) {
            velocity = -dx / clamp(stage.clientWidth, 300, 700);
            angle += velocity;
            setTilt(tilt + dy / 220);
            redraw();
        }
    });
    const release = (e) => {
        if (!pointers.delete(e.pointerId)) return;
        pinch = null;
        if (pointers.size) { velocity = 0; return; }
        stage.classList.remove("is-dragging");
        if (!raf && !matchMedia("(prefers-reduced-motion: reduce)").matches) raf = requestAnimationFrame(glide);
    };
    stage.addEventListener("pointerup", release);
    stage.addEventListener("pointercancel", release);
    stage.addEventListener("wheel", (e) => { e.preventDefault(); setZoom(zoom * Math.exp(-e.deltaY * 0.002)); }, { passive: false });

    // Primul cadru întâi, apoi restul câte 4 deodată.
    const load = (r, i) => new Promise((resolve) => {
        if (closed) return resolve(false);
        const img = new Image();
        img.onload = () => { images[r][i] = img; redraw(); resolve(true); };
        img.onerror = () => resolve(false);
        img.src = asset(rows[r][i]);
    });
    const jobs = rows.flatMap((list, r) => list.map((_, i) => [r, i]));
    const ready = (async () => {
        let done = 0, good = 0;
        const next = async () => {
            while (jobs.length && !closed) {
                if (await load(...jobs.shift())) good++;
                onProgress(++done / rows.flat().length);
            }
        };
        await Promise.all([next(), next(), next(), next()]);
        if (!good && !closed) throw new Error("Nicio poză 360 nu s-a încărcat");
    })();

    return {
        ready,
        rotate(dir) { angle -= dir / rows[row].length; redraw(); },
        tilt(dir) { setTilt(tilt + dir); redraw(); },
        zoom(dir) { setZoom(zoom * (dir > 0 ? 1.35 : 1 / 1.35)); },
        destroy() { closed = true; cancelAnimationFrame(raf); resize.disconnect(); }
    };
}

// --- Varianta cu model 3D (fișier .glb, de exemplu o scanare făcută cu telefonul) ---
function modelSpin(stage, cfg, title, color, text, onProgress) {
    const mv = document.createElement("model-viewer");
    const attrs = {
        alt: title, "camera-controls": "", "touch-action": "none", "interaction-prompt": "none",
        "shadow-intensity": "1", "shadow-softness": "0.9", "tone-mapping": "neutral", "camera-orbit": cfg.orbit || "-30deg 75deg 105%",
        "min-camera-orbit": "auto 0deg auto", "max-camera-orbit": "auto 180deg 200%", "interpolation-decay": "90"
    };
    for (const [k, v] of Object.entries(attrs)) mv.setAttribute(k, v);
    // Ținta implicită de panoramare blochează tragerea exact în centrul produsului; o înlocuim cu una „transparentă".
    mv.innerHTML = '<div slot="pan-target" style="pointer-events:none"></div>';

    // Culoarea aleasă în pagină recolorează doar ilustrațiile, pornind de la culoarea de bază a modelului.
    const linear = (hex) => [1, 3, 5].map((i) => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    const isHex = (v) => /^#[0-9a-f]{6}$/i.test(v || "");
    const paint = (hex) => {
        if (!cfg.sample || !isHex(cfg.base) || !isHex(hex) || hex.toLowerCase() === cfg.base.toLowerCase()) return;
        const from = linear(cfg.base), to = linear(hex);
        for (const m of mv.model.materials) {
            if (!m.name.startsWith("leather")) continue;
            const pbr = m.pbrMetallicRoughness, old = pbr.baseColorFactor;
            const next = to.map((c, i) => old[i] * c / from[i]);
            const k = Math.min(1, 1 / next[0]);
            pbr.setBaseColorFactor([...next.map((c) => Math.min(1, c * k)), old[3]]);
        }
    };
    // Pe coperta portmoneului auto apare textul scris de client.
    const press = async (text) => {
        const pbr = mv.model.materials.find((m) => m.name === "leather-f")?.pbrMetallicRoughness, info = pbr?.baseColorTexture;
        if (!info?.texture) return;
        const W = 1024, H = 1588, url = await info.texture.source.createThumbnail(W, H);
        const img = new Image();
        img.src = url;
        await img.decode();
        URL.revokeObjectURL(url);
        const tex = mv.createCanvasTexture(), cv = tex.source.element, c = cv.getContext("2d");
        cv.width = W; cv.height = H;
        c.drawImage(img, 0, 0, W, H);
        try { c.letterSpacing = "5px"; } catch (e) { /* browser mai vechi */ }
        c.textAlign = "right";
        let size = 68;
        do { c.font = `600 ${size}px Montserrat, Arial, sans-serif`; size -= 2; } while (c.measureText(text).width > 760 && size > 20);
        // pe pielea neagră literele întunecate nu s-ar vedea, așa că prind ele lumina
        const factor = pbr.baseColorFactor, black = Math.max(...factor.slice(0, 3)) < 0.12;
        if (black) { // textura se închide de 4 ori, culoarea se deschide de 4 ori: pielea arată la fel, dar literele pot fi mai luminoase
            c.globalCompositeOperation = "multiply";
            c.fillStyle = "rgb(136,136,136)";
            c.fillRect(0, 0, W, H);
            c.globalCompositeOperation = "source-over";
            pbr.setBaseColorFactor([...factor.slice(0, 3).map((f) => f * 4), factor[3]]);
        }
        const layers = black
            ? [[2.5, 2.5, "#fff"], [-2, -2, "#000"], [0, 0, "rgba(190,190,190,.9)"]]
            : [[2.5, 2.5, "rgba(255,255,255,.75)"], [-2, -2, "rgba(0,0,0,.8)"], [0, 0, "rgba(35,35,35,.85)"]];
        for (const [dx, dy, color] of layers) {
            c.fillStyle = color;
            c.fillText(text, 924 + dx, 168 + dy);
        }
        tex.source.update();
        info.setTexture(tex);
    };
    mv.addEventListener("progress", (e) => onProgress(e.detail.totalProgress));
    const ready = new Promise((resolve, reject) => {
        mv.addEventListener("load", async () => {
            paint(color);
            if (cfg.engrave && text) await press(text).catch((e) => console.warn("viewer360: textul nu apare pe model", e));
            resolve();
        });
        mv.addEventListener("error", (e) => reject(e.detail?.sourceError || new Error("Modelul 3D nu s-a încărcat")));
        import("./vendor/model-viewer.min.js").then(() => { mv.src = asset(cfg.model); stage.append(mv); }, reject);
    });
    const orbit = (dTheta, dPhi) => {
        if (!mv.loaded) return;
        const o = mv.getCameraOrbit();
        mv.cameraOrbit = `${o.theta + dTheta}rad ${clamp(o.phi + dPhi, 0, Math.PI)}rad ${o.radius}m`;
    };
    // Un model cu animația „deschidere" (0 = închis, 1 = deschis) se poate deschide și închide.
    const FOLD = "deschidere", CENTER = "0m 0m 0m", opened = cfg.open || {};
    let raf = 0, fold = 0, home = null, follow = false;
    const canFold = () => !!mv.availableAnimations?.includes(FOLD);
    mv.addEventListener("load", () => {
        if (!canFold()) return;
        mv.animationName = FOLD;
        mv.cameraTarget = CENTER; // altfel produsul ar fugi din centru când se deschide
        mv.maxCameraOrbit = "auto 180deg 600%"; // produsul deschis e mai mare
        mv.pause();
        mv.currentTime = 0;
        mv.jumpCameraToGoal();
        home = mv.getCameraOrbit();
    });
    // Camera merge odată cu produsul, dar cedează imediat dacă vizitatorul începe să rotească.
    const stopFollow = () => { follow = false; };
    mv.addEventListener("pointerdown", stopFollow, true);
    mv.addEventListener("wheel", stopFollow, { capture: true, passive: true });
    const rad = Math.PI / 180, height = (v) => parseFloat(String(v || CENTER).split(" ")[1]) || 0;
    const openView = () => {
        const [theta, phi, radius] = (opened.orbit || "").split(" ").map(parseFloat);
        return radius ? { theta: theta * rad, phi: phi * rad, radius } : { theta: 0, phi: 82 * rad, radius: home.radius * 1.24 };
    };
    const setFold = (open) => {
        cancelAnimationFrame(raf);
        const from = fold, to = open ? 0.999 : 0, t0 = performance.now(); // la 1 animația ar lua-o de la capăt
        const ms = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1600;
        const a = mv.getCameraOrbit(), b = open ? openView() : { ...home };
        b.theta += Math.round((a.theta - b.theta) / (2 * Math.PI)) * 2 * Math.PI; // drumul cel mai scurt
        const y0 = mv.getCameraTarget().y, y1 = open ? height(opened.target) : 0;
        follow = true;
        const step = (now) => {
            const k = ms ? clamp((now - t0) / ms, 0, 1) : 1;
            const e = k * k * (3 - 2 * k), mix = (p, q) => p + (q - p) * e;
            fold = mix(from, to);
            mv.currentTime = fold;
            if (follow) {
                mv.cameraOrbit = `${mix(a.theta, b.theta)}rad ${mix(a.phi, b.phi)}rad ${mix(a.radius, b.radius)}m`;
                mv.cameraTarget = `0m ${mix(y0, y1)}m 0m`;
            }
            // Umbra are mărimea produsului închis; la cele care se întind mult ar apărea tăiată.
            if (opened.shadow === false) mv.shadowIntensity = clamp(1 - fold * 3, 0, 1);
            if (k < 1) raf = requestAnimationFrame(step);
        };
        step(t0);
    };
    // Atingere scurtă pe produs, cu un singur deget și fără tragere.
    const onTap = (fn) => {
        let down = null;
        mv.addEventListener("pointerdown", (e) => { down = e.isPrimary && !e.button ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null; }, true);
        mv.addEventListener("pointerup", (e) => {
            const d = down;
            down = null;
            if (!d || e.timeStamp - d.t > 400 || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) return;
            // Degetul nu nimerește exact; acceptăm și o atingere foarte aproape de produs.
            const near = [[0, 0], [18, 0], [-18, 0], [0, 18], [0, -18]];
            if (near.some(([x, y]) => mv.positionAndNormalFromPoint(e.clientX + x, e.clientY + y))) fn();
        }, true);
    };
    return {
        ready, canFold, setFold, onTap,
        rotate: (dir) => orbit(-dir * Math.PI / 8, 0),
        tilt: (dir) => orbit(0, -dir * Math.PI / 10),
        zoom: (dir) => mv.loaded && mv.zoom(dir * 3),
        destroy: () => { cancelAnimationFrame(raf); mv.remove(); }
    };
}

function openViewer(cfg, state) {
    const t = texts();
    const title = document.querySelector("h1")?.textContent.trim() || "";
    const dialog = document.createElement("dialog");
    dialog.className = "v360";
    dialog.innerHTML = `
        <div class="v360-top"><p class="v360-title"></p><button type="button" data-act="close">${icon("close")}</button></div>
        <div class="v360-stage"><div class="v360-status" role="status"></div></div>
        <div class="v360-bottom">
            <div class="v360-controls">${["left", "right", "zoomOut", "zoomIn"].map((a) => `<button type="button" data-act="${a}">${icon(a)}</button>`).join("")}</div>
            <p class="v360-hint"></p>
        </div>`;
    const $ = (s) => dialog.querySelector(s);
    $(".v360-title").textContent = title;
    $(".v360-hint").textContent = t.hint;
    dialog.setAttribute("aria-label", `${title} – ${cfg.sample ? t.openSample : t.open}`);
    dialog.querySelectorAll("[data-act]").forEach((b) => b.setAttribute("aria-label", t[b.dataset.act]));
    if (cfg.sample) {
        const note = document.createElement("p");
        note.className = "v360-sample";
        note.textContent = t.sample;
        $(".v360-bottom").prepend(note);
    }
    document.body.append(dialog);
    dialog.showModal();
    const oldOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";

    const stage = $(".v360-stage"), status = $(".v360-status");
    status.textContent = t.loading;
    let shown = false;
    const progress = (p) => { if (!shown) status.textContent = `${t.loading} ${Math.round(p * 100)}%`; };
    const view = cfg.rows ? photoSpin(stage, cfg.rows, progress) : modelSpin(stage, cfg, title, state.color, state.text, progress);
    view.ready.then(
        () => {
            shown = true; status.textContent = "";
            if (!view.canFold?.()) return;
            const roll = cfg.open?.label === "roll", names = roll ? [t.unroll, t.roll] : [t.unfold, t.fold];
            const btn = document.createElement("button");
            let open = false;
            btn.type = "button";
            btn.className = "v360-fold";
            btn.textContent = names[0];
            const toggle = () => { open = !open; btn.textContent = names[+open]; view.setFold(open); };
            btn.addEventListener("click", toggle);
            view.onTap(toggle);
            $(".v360-hint").textContent = `${roll ? t.tapRoll : t.tap} ${t.hint}`;
            $(".v360-controls").before(btn);
        },
        (err) => { shown = true; status.textContent = t.error; console.error("viewer360:", err); }
    );

    const actions = {
        close: () => dialog.close(), left: () => view.rotate(-1), right: () => view.rotate(1),
        zoomIn: () => view.zoom(1), zoomOut: () => view.zoom(-1)
    };
    dialog.addEventListener("click", (e) => actions[e.target.closest("[data-act]")?.dataset.act]?.());
    dialog.addEventListener("keydown", (e) => {
        const act = { ArrowLeft: () => view.rotate(-1), ArrowRight: () => view.rotate(1), ArrowUp: () => view.tilt(1), ArrowDown: () => view.tilt(-1), "+": () => view.zoom(1), "=": () => view.zoom(1), "-": () => view.zoom(-1) }[e.key];
        if (act) { e.preventDefault(); e.stopPropagation(); act(); }
    }, true);

    // Butonul „înapoi" al telefonului închide vizualizarea, nu pagina.
    try { history.pushState({ v360: true }, ""); } catch (e) { /* pagină izolată: rămâne butonul Închide */ }
    const onBack = () => dialog.close();
    window.addEventListener("popstate", onBack);
    dialog.addEventListener("close", () => {
        window.removeEventListener("popstate", onBack);
        if (history.state?.v360) history.back();
        document.documentElement.style.overflow = oldOverflow;
        view.destroy();
        dialog.remove();
    });
}

function readConfig(raw) {
    if (!raw || typeof raw !== "object") return null;
    const list = (v, whole) => (Array.isArray(v) ? v : []).map((f) => (!whole && f && typeof f === "object" ? f.image : f)).filter(Boolean);
    const frames = list(raw.frames), top = list(raw.framesTop);
    const sample = raw.sample === true;
    if (frames.length >= MIN_FRAMES) return { rows: top.length >= MIN_FRAMES ? [frames, top] : [frames], sample };
    if (frames.length) console.warn(`viewer360: sunt doar ${frames.length} poze; trebuie cel puțin ${MIN_FRAMES}.`);
    if (!raw.model) return null;
    // Unele culori pot avea modelul lor, făcut din fotografia ei.
    return { model: raw.model, sample, base: raw.base, orbit: raw.orbit, open: raw.open, engrave: raw.engrave === true, models: list(raw.models, true) };
}

async function mount(slot) {
    const res = await fetch(new URL(`products-data/${encodeURIComponent(slot.dataset.view360)}.json`, ROOT));
    if (!res.ok) throw new Error(`products-data: ${res.status}`);
    const data = await res.json();
    const cfg = readConfig(data.view360);
    if (!cfg) return;

    const state = { color: null, index: 0, text: "" };
    window.addEventListener("zalmoxis:text", (e) => { state.text = e.detail?.text || ""; });
    window.addEventListener("zalmoxis:color", (e) => { state.color = e.detail?.hex || null; state.index = e.detail?.index ?? 0; });

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "v360-open";
    btn.innerHTML = `${icon("spin")}<span></span>`;
    const label = () => { const t = texts(); btn.lastElementChild.textContent = cfg.sample ? t.openSample : t.open; };
    label();
    // Butoanele RO/EN ale site-ului salvează limba la click; recitim după ce au terminat.
    document.addEventListener("click", (e) => { if (e.target.closest?.("[data-lang]")) setTimeout(label); });
    btn.addEventListener("click", () => {
        const name = data.colors?.[state.index]?.name;
        const own = cfg.models?.find((m) => m.model && m.color === name);
        openViewer(own ? { ...cfg, model: own.model, orbit: own.orbit || cfg.orbit, base: null } : cfg, state);
    });
    slot.append(btn);
}

const css = document.createElement("link");
css.rel = "stylesheet";
css.href = new URL("viewer360.css", import.meta.url).href;
document.head.append(css);
document.querySelectorAll("[data-view360]").forEach((slot) => mount(slot).catch((e) => console.warn("viewer360:", e)));
