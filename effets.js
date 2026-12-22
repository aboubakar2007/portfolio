// =========================================================
// Effets : curseur, inclinaisons 3D et cube 3D
// Optimisé : uniquement des transform (carte graphique), une seule
// mise à jour par image (requestAnimationFrame), pas de curseur sur
// mobile, cube en pause hors écran, et pas d'animation automatique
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

        const CLIQUABLE = "a, button, [role='button'], label, .card, .scene";
        let x = -100, y = -100, rx = x, ry = y, raf = 0;

        // le disque rattrape le point avec un léger retard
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
    function incliner(el, max) {
        if (!el) return;
        el.dataset.tilt = "";
        let r = null, px = 0.5, py = 0.5, raf = 0;

        const appliquer = () => {
            raf = 0;
            el.style.setProperty("--ry", `${((px - 0.5) * 2 * max).toFixed(2)}deg`);
            el.style.setProperty("--rx", `${((0.5 - py) * 2 * max).toFixed(2)}deg`);
        };

        el.addEventListener("pointermove", (e) => {
            if (e.pointerType !== "mouse") return;
            // position mise en cache : pas de recalcul de mise en page à chaque mouvement
            if (!r) {
                r = el.getBoundingClientRect();
                el.style.transitionDelay = "";
                el.classList.add("tilting");
            }
            px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
            py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
            if (!raf) raf = requestAnimationFrame(appliquer);
        }, { passive: true });

        el.addEventListener("pointerleave", () => {
            r = null;
            cancelAnimationFrame(raf);
            el.classList.remove("tilting");
            px = py = 0.5;
            appliquer();
        });

        addEventListener("scroll", () => { r = null; }, { passive: true });
    }

    if (souris && !reduit) {
        incliner(document.querySelector(".featured"), 3);
        document.querySelectorAll(".card, .skill-card").forEach((el) => incliner(el, 7));
    }

    /* ---------- cube 3D ---------- */
    const scene = document.getElementById("scene");
    const cube = document.getElementById("cube");
    if (!scene || !cube) return;

    const AUTO = reduit ? 0 : 0.22;   // vitesse de rotation automatique (degrés par image)
    const REPOS_X = -18;              // inclinaison de repos
    let ax = REPOS_X, ay = -28, vx = 0, vy = AUTO;
    let drag = false, lastX = 0, lastY = 0, visible = true, enCours = false;

    const poser = () => {
        cube.style.transform = `rotateX(${ax.toFixed(2)}deg) rotateY(${ay.toFixed(2)}deg)`;
    };

    const boucle = () => {
        if (!visible || document.hidden) { enCours = false; return; }
        if (!drag) {
            ay += vy;
            vy += (AUTO - vy) * 0.03;        // l'élan retombe doucement vers la vitesse auto
            ax += vx;
            vx *= 0.92;
            ax += (REPOS_X - ax) * 0.03;     // revient à son inclinaison de repos
        }
        poser();
        requestAnimationFrame(boucle);
    };

    const demarrer = () => {
        if (!enCours && visible && !document.hidden) { enCours = true; requestAnimationFrame(boucle); }
    };

    // tourner le cube à la souris ou au doigt, avec de l'élan quand on lâche
    scene.addEventListener("pointerdown", (e) => {
        drag = true;
        lastX = e.clientX;
        lastY = e.clientY;
        scene.setPointerCapture(e.pointerId);
        scene.classList.add("is-dragging");
        demarrer();
    });

    scene.addEventListener("pointermove", (e) => {
        if (!drag) return;
        const dx = e.clientX - lastX, dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        ay += dx * 0.5;
        ax = Math.max(-85, Math.min(85, ax - dy * 0.5));
        vy = dx * 0.5;
        vx = -dy * 0.5;
    });

    const lacher = () => {
        drag = false;
        scene.classList.remove("is-dragging");
    };
    scene.addEventListener("pointerup", lacher);
    scene.addEventListener("pointercancel", lacher);

    // pause quand le cube sort de l'écran ou que l'onglet est caché
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; demarrer(); }).observe(scene);
    document.addEventListener("visibilitychange", demarrer);

    poser();
    demarrer();
})();
