// Portfolio — Aboubakar Doumbia
// Petit JavaScript sans librairie : menu mobile, en-tête, lien actif,
// animations d'apparition, filtre des projets et copie de l'e-mail.


const header = document.getElementById("header");
const navToggle = document.getElementById("navToggle");
const navMenu = document.getElementById("navMenu");
const navLinks = document.querySelectorAll(".nav-link");

/* ---------- En-tête qui change au défilement ---------- */
function updateHeader() {
    header.classList.toggle("is-scrolled", window.scrollY > 30);
}
updateHeader();
window.addEventListener("scroll", updateHeader, { passive: true });

/* ---------- Menu mobile ---------- */
function setMenu(open) {
    navMenu.classList.toggle("is-open", open);
    header.classList.toggle("menu-open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
}

navToggle.addEventListener("click", () => {
    setMenu(navToggle.getAttribute("aria-expanded") !== "true");
});

navLinks.forEach((link) => link.addEventListener("click", () => setMenu(false)));

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setMenu(false);
});

/* ---------- Lien actif selon la section visible ---------- */
const sections = [...navLinks]
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

const sectionObserver = new IntersectionObserver(
    (entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            navLinks.forEach((link) => {
                link.classList.toggle("is-active", link.getAttribute("href") === `#${entry.target.id}`);
            });
        });
    },
    { rootMargin: "-45% 0px -50% 0px" }
);
sections.forEach((section) => sectionObserver.observe(section));

/* ---------- Apparition des éléments au défilement ---------- */
const revealObserver = new IntersectionObserver(
    (entries, observer) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
        });
    },
    { threshold: 0.12 }
);

document.querySelectorAll(".reveal").forEach((el, i) => {
    // léger décalage pour les éléments d'une même rangée
    el.style.transitionDelay = `${(i % 3) * 80}ms`;
    revealObserver.observe(el);
});

/* ---------- Filtre des projets ---------- */
const filters = document.querySelectorAll(".filter");
const cards = document.querySelectorAll("#gridProjets .card");
const emptyMsg = document.getElementById("emptyMsg");

filters.forEach((btn) => {
    btn.addEventListener("click", () => {
        const filter = btn.dataset.filter;

        filters.forEach((b) => {
            const active = b === btn;
            b.classList.toggle("is-active", active);
            b.setAttribute("aria-pressed", String(active));
        });

        let visible = 0;
        cards.forEach((card) => {
            const tags = card.dataset.tags.split(" ");
            const show = filter === "all" || tags.includes(filter);
            card.classList.toggle("is-hidden", !show);
            if (show) {
                card.classList.add("is-visible");
                visible++;
            }
        });
        emptyMsg.hidden = visible > 0;
    });
});

/* ---------- Copier l'adresse e-mail ---------- */
const toast = document.getElementById("toast");
let toastTimer;

function showToast(message) {
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2200);
}

document.getElementById("copyEmail").addEventListener("click", async (e) => {
    const email = e.currentTarget.dataset.email;
    try {
        await navigator.clipboard.writeText(email);
        showToast("Adresse e-mail copiée ✔");
    } catch {
        showToast(email);
    }
});

/* ---------- Année du pied de page ---------- */
document.getElementById("year").textContent = new Date().getFullYear();
