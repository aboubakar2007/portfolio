// =========================================================
// Effets : curseur personnalisé, inclinaisons 3D, sphère 3D
// Optimisé : animations uniquement via transform (carte graphique),
// une seule mise à jour par image (requestAnimationFrame), pas de
// curseur sur mobile, sphère en pause hors écran, et tout est coupé
// si l'utilisateur préfère réduire les animations.
// =========================================================
(() => {
    const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const souris = matchMedia("(hover: hover) and (pointer: fine)").matches;
    const root = document.documentElement;

    /* ---------- curseur personnalisé ---------- */
    if (souris) {
        const dot = document.createElement("div");
        const ring = document.createElement("div");
        dot.className = "cursor-dot";
        ring.className = "cursor-ring";
        ring.innerHTML = "<i></i>";
        dot.setAttribute("aria-hidden", "true");
        ring.setAttribute("aria-hidden", "true");
        document.body.append(dot, ring);
        root.classList.add("has-cursor");

        const CLIQUABLE = "a, button, [role='button'], label, .card";
        let x = -100, y = -100, rx = x, ry = y, raf = 0;

        // l'anneau rattrape le point avec un léger retard
        const suivre = () => {
            rx += (x - rx) * 0.2;
            ry += (y - ry) * 0.2;
            ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
            raf = Math.abs(x - rx) + Math.abs(y - ry) > 0.2 ? requestAnimationFrame(suivre) : 0;
        };

        addEventListener("pointermove", (e) => {
            if (e.pointerType !== "mouse") return;
            x = e.clientX;
            y = e.clientY;
            dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
            root.classList.add("cur-on");
            if (!raf) raf = requestAnimationFrame(suivre);
        }, { passive: true });

        document.addEventListener("pointerover", (e) => {
            root.classList.toggle("cur-text", !!e.target.closest("input, textarea"));
            root.classList.toggle("cur-hover", !!e.target.closest(CLIQUABLE));
        });
        addEventListener("pointerdown", () => root.classList.add("cur-down"));
        addEventListener("pointerup", () => root.classList.remove("cur-down"));
        addEventListener("mouseout", (e) => { if (!e.relatedTarget) root.classList.remove("cur-on"); });
    }

    /* ---------- inclinaison 3D au survol ---------- */
    function incliner(el, max, zone = el) {
        if (!el || !zone) return;
        el.dataset.tilt = "";
        let r = null, px = 0.5, py = 0.5, raf = 0;

        const appliquer = () => {
            raf = 0;
            el.style.setProperty("--ry", `${((px - 0.5) * 2 * max).toFixed(2)}deg`);
            el.style.setProperty("--rx", `${((0.5 - py) * 2 * max).toFixed(2)}deg`);
            el.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
            el.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
        };

        zone.addEventListener("pointermove", (e) => {
            if (e.pointerType !== "mouse") return;
            // position mise en cache : pas de recalcul de mise en page à chaque mouvement
            if (!r) {
                r = zone.getBoundingClientRect();
                el.style.transitionDelay = ""; // retire le décalage d'apparition
                el.classList.add("tilting");
            }
            px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
            py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
            if (!raf) raf = requestAnimationFrame(appliquer);
        }, { passive: true });

        zone.addEventListener("pointerleave", () => {
            r = null;
            cancelAnimationFrame(raf);
            el.classList.remove("tilting");
            px = py = 0.5;
            appliquer();
        });

        addEventListener("scroll", () => { r = null; }, { passive: true });
    }

    if (souris && !reduit) {
        incliner(document.querySelector(".hero-visual"), 10, document.getElementById("home"));
        incliner(document.querySelector(".featured"), 3);
        document.querySelectorAll(".card, .skill-card").forEach((el) => incliner(el, 8));
    }

    /* ---------- sphère de points 3D ---------- */
    const cv = document.getElementById("sphere");
    if (!cv) return;
    const ctx = cv.getContext("2d");
    const DPR = Math.min(devicePixelRatio || 1, 2);
    const N = 420;
    const points = [];
    // points répartis régulièrement sur la sphère (spirale de Fibonacci)
    const or = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
        const y = 1 - (i / (N - 1)) * 2;
        const rayon = Math.sqrt(1 - y * y);
        points.push([Math.cos(or * i) * rayon, y, Math.sin(or * i) * rayon]);
    }

    let W = 0, angle = 0, inclX = 0.35, cibleX = 0.35, cibleY = 0, decalY = 0;
    let visible = true, enCours = false;

    const taille = () => {
        W = Math.round(cv.clientWidth * DPR);
        cv.width = cv.height = W;
    };

    const dessiner = () => {
        ctx.clearRect(0, 0, W, W);
        inclX += (cibleX - inclX) * 0.05;
        decalY += (cibleY - decalY) * 0.05;
        const cy = Math.cos(angle + decalY), sy = Math.sin(angle + decalY);
        const cx = Math.cos(inclX), sx = Math.sin(inclX);
        const c = W / 2, R = W * 0.42, f = 2.6;
        ctx.fillStyle = "rgb(61, 220, 132)";
        for (const [x0, y0, z0] of points) {
            // rotation autour de Y puis de X
            const x1 = x0 * cy + z0 * sy;
            const z1 = -x0 * sy + z0 * cy;
            const y2 = y0 * cx - z1 * sx;
            const z2 = y0 * sx + z1 * cx;
            // projection en perspective : les points proches sont plus gros et plus lumineux
            const k = f / (f + z2);
            const t = (1.6 - z2) * DPR * 1.1 * k;
            ctx.globalAlpha = 0.12 + (1 - z2) * 0.35;
            ctx.fillRect(c + x1 * R * k - t / 2, c + y2 * R * k - t / 2, t, t);
        }
        ctx.globalAlpha = 1;
    };

    const boucle = () => {
        if (!visible || document.hidden) { enCours = false; return; }
        angle += 0.004;
        dessiner();
        requestAnimationFrame(boucle);
    };

    const demarrer = () => {
        if (reduit) { dessiner(); return; }
        if (!enCours && visible) { enCours = true; requestAnimationFrame(boucle); }
    };

    taille();
    new ResizeObserver(() => { taille(); dessiner(); }).observe(cv);

    // pause quand la sphère sort de l'écran ou que l'onglet est caché
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; demarrer(); }).observe(cv);
    document.addEventListener("visibilitychange", demarrer);

    // la souris fait pivoter légèrement la sphère
    if (souris && !reduit) {
        addEventListener("pointermove", (e) => {
            cibleX = 0.35 + (e.clientY / innerHeight - 0.5) * 0.6;
            cibleY = (e.clientX / innerWidth - 0.5) * 0.8;
        }, { passive: true });
    }
    demarrer();
})();
