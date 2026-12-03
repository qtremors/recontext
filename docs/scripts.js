// ReConText website: reveal on scroll, expressive shapes, copy button, and live GitHub stats.
// The only network requests go to GitHub.

const REPO = "qtremors/recontext";
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Polar outline with `lobes` bumps, the same construction as the app's expressive shapes. */
function shapePath(lobes, depth, steps = 180) {
  const points = [];
  for (let i = 0; i <= steps; i++) {
    const angle = (i / steps) * Math.PI * 2;
    const radius = 46 * (1 + depth * Math.cos(lobes * angle)) / (1 + depth);
    points.push(`${(50 + radius * Math.cos(angle)).toFixed(2)},${(50 + radius * Math.sin(angle)).toFixed(2)}`);
  }
  return `M${points.join("L")}Z`;
}

function drawShapes() {
  document.getElementById("cookie")?.setAttribute("d", shapePath(9, 0.07));
  document.getElementById("sunny")?.setAttribute("d", shapePath(8, 0.12));
}

/** Reveals content as it scrolls in. Everything is revealed after a timeout, so nothing stays hidden. */
function setupReveal() {
  const items = document.querySelectorAll(".reveal");
  const showAll = () => items.forEach((item) => item.classList.add("is-visible"));
  if (reduceMotion || !("IntersectionObserver" in window)) {
    showAll();
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    },
    { rootMargin: "0px 0px -8% 0px" },
  );
  items.forEach((item) => observer.observe(item));
  setTimeout(showAll, 2500);
}

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to the textarea copy.
    }
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  const ok = document.execCommand("copy");
  area.remove();
  return ok;
}

function setupCopy() {
  document.querySelectorAll("[data-copy]").forEach((button) => {
    button.addEventListener("click", async () => {
      const source = document.getElementById(button.dataset.copy);
      if (!source || !(await copyText(source.textContent.trim()))) return;
      const use = button.querySelector("use");
      button.classList.add("is-done");
      use?.setAttribute("href", "#i-check");
      button.setAttribute("aria-label", "Copied");
      setTimeout(() => {
        button.classList.remove("is-done");
        use?.setAttribute("href", "#i-copy");
        button.setAttribute("aria-label", "Copy command");
      }, 1600);
    });
  });
}

const format = (value) => (value >= 1000 ? `${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}k` : String(value));

function setCount(id, value) {
  const element = document.getElementById(id);
  if (!element) return;
  if (reduceMotion || value < 10) {
    element.textContent = format(value);
    return;
  }
  const start = performance.now();
  const step = (now) => {
    const progress = Math.min((now - start) / 900, 1);
    element.textContent = format(Math.round(value * (1 - Math.pow(1 - progress, 3))));
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

async function getJson(url) {
  const response = await fetch(url, { headers: { Accept: "application/vnd.github+json" } });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.json();
}

/** Stars, forks, the current version, and download counts with a direct APK link once releases exist. */
async function loadStats() {
  const [repo, releases, pkg] = await Promise.allSettled([
    getJson(`https://api.github.com/repos/${REPO}`),
    getJson(`https://api.github.com/repos/${REPO}/releases?per_page=100`),
    getJson(`https://raw.githubusercontent.com/${REPO}/main/recontext/package.json`),
  ]);

  if (repo.status === "fulfilled") {
    setCount("gh-stars", repo.value.stargazers_count ?? 0);
    setCount("gh-forks", repo.value.forks_count ?? 0);
  }

  const latest = releases.status === "fulfilled" ? releases.value.find((release) => !release.draft) : undefined;
  const version = latest?.tag_name ?? (pkg.status === "fulfilled" ? `v${pkg.value.version}` : null);
  if (version) document.getElementById("gh-version").textContent = `Web App ${version}`;

  if (releases.status !== "fulfilled" || releases.value.length === 0) return;
  const sum = (release) => (release.assets ?? []).reduce((total, asset) => total + (asset.download_count ?? 0), 0);
  const total = releases.value.reduce((count, release) => count + sum(release), 0);
  document.querySelectorAll(".download-stat").forEach((item) => (item.hidden = false));
  setCount("gh-total-downloads", total);
  setCount("gh-latest-downloads", latest ? sum(latest) : 0);

  // A released APK turns the Android button into a direct download.
  const apk = latest?.assets?.find((asset) => asset.name.toLowerCase().endsWith(".apk"));
  if (apk) {
    const button = document.getElementById("apk-btn");
    button.href = apk.browser_download_url;
    button.classList.remove("is-disabled");
    button.removeAttribute("aria-disabled");
    button.querySelector("use")?.setAttribute("href", "#i-download");
    document.getElementById("apk-label").textContent = `Download APK ${latest.tag_name}`;
  }
}

drawShapes();
setupReveal();
setupCopy();
loadStats().catch(() => {
  // Stats are decoration; the page works without them.
});
