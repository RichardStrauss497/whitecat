const SUPABASE_URL = "https://tlgtwyrlwwphqbolaulm.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_RjPya1snbOPiRhQQEXFDVw_ra7VitVL";
const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const cards = document.querySelector("#cards");
const search = document.querySelector("#search");
const total = document.querySelector("#total");
const artistIndex = document.querySelector("#artists .index");
let albums = [];
let genre = "全部";

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function safeImageUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

function setFeatured(album) {
  if (!album) return;
  const cover = document.querySelector(".featured .cover");
  const title = document.querySelector(".feature-copy h3");
  const artist = document.querySelector(".feature-copy > p");
  const score = document.querySelector(".rating b");
  const genreLabel = document.querySelector(".rating small");
  const excerpt = document.querySelector(".feature-copy .excerpt");
  const featureLink = document.querySelector(".feature-copy .pill");
  if (featureLink) featureLink.href = "album.html?slug=" + encodeURIComponent(album.slug || "");

  title.innerHTML = escapeHtml(album.title) + "<br><i>" + escapeHtml(album.release_year || "") + "</i>";
  artist.textContent = album.artist || "";
  score.textContent = album.score == null ? "—" : Number(album.score).toFixed(1);
  genreLabel.textContent = album.genre || "未分类";
  const reviewText = album.review?.trim() || "这张专辑的乐评尚未撰写。";
  excerpt.replaceChildren();
  reviewText.split(/\\r?\\n/).filter(paragraph => paragraph.trim()).forEach(paragraph => {
    const p = document.createElement("p");
    p.textContent = paragraph.trim();
    p.style.textIndent = "2em";
    p.style.margin = "0 0 1em";
    excerpt.appendChild(p);
  });

  const imageUrl = safeImageUrl(album.cover_url);
  if (imageUrl) {
    cover.style.backgroundImage = 'url("' + imageUrl + '")';
    cover.style.backgroundSize = "cover";
    cover.style.backgroundPosition = "center";
    cover.textContent = "";
  } else {
    cover.style.backgroundImage = "";
    cover.textContent = "WHITECAT / FEATURED";
  }
}

function render() {
  const q = search.value.trim().toLowerCase();
  const rows = albums.filter(album =>
    (genre === "全部" || (album.genre || "") === genre) &&
    [album.title, album.artist, album.release_year, album.genre]
      .join(" ").toLowerCase().includes(q)
  );

  total.textContent = "共 " + albums.length + " 张专辑";
  cards.innerHTML = rows.length ? rows.map(album => {
    const imageUrl = safeImageUrl(album.cover_url);
    const artwork = imageUrl
      ? '<div class="card-art" data-cover="' + escapeHtml(imageUrl) + '"></div>'
      : '<div class="card-art">' + escapeHtml((album.artist || "WC").slice(0, 2).toUpperCase()) + " / " + escapeHtml(album.release_year || "") + "</div>";
    return '<a class="card-link" href="album.html?slug=' + encodeURIComponent(album.slug || "") + '"><article class="card">' + artwork +
      '<div class="card-meta"><span>' + escapeHtml(album.genre || "未分类") + '</span><span>' + escapeHtml(album.release_year || "") + '</span></div>' +
      '<h3>' + escapeHtml(album.title) + '</h3><p>' + escapeHtml(album.artist) + '</p>' +
      '<div class="card-score"><b>' + (album.score == null ? "—" : Number(album.score).toFixed(1)) + '</b><span>WHITECAT RATING / 10</span></div></article></a>';
  }).join("") : '<div class="empty">没有找到匹配的专辑。</div>';

  cards.querySelectorAll(".card-art[data-cover]").forEach(art => {
    art.style.backgroundImage = 'url("' + art.dataset.cover + '")';
    art.style.backgroundSize = "cover";
    art.style.backgroundPosition = "center";
  });
}

function renderArtists() {
  if (!artistIndex) return;
  const groups = new Map();
  albums.forEach(album => {
    const name = (album.artist || "").trim();
    if (!name) return;
    const key = name.toLocaleLowerCase();
    if (!groups.has(key)) groups.set(key, { name, count: 0 });
    groups.get(key).count += 1;
  });
  const artists = [...groups.values()].sort((a, b) => a.name.localeCompare(b.name, "en"));
  artistIndex.replaceChildren();
  if (!artists.length) {
    artistIndex.textContent = "收录专辑后，音乐人将自动出现在这里。";
    return;
  }
  artists.forEach(artist => {
    const link = document.createElement("a");
    link.href = "artist.html?name=" + encodeURIComponent(artist.name);
    const name = document.createElement("span");
    name.textContent = artist.name;
    const count = document.createElement("span");
    count.textContent = String(artist.count).padStart(2, "0") + (artist.count === 1 ? " ALBUM ↗" : " ALBUMS ↗");
    link.append(name, count);
    artistIndex.appendChild(link);
  });
}

async function loadAlbums() {
  cards.innerHTML = '<div class="empty">正在载入专辑档案……</div>';
  const { data, error } = await client
    .from("albums")
    .select("id,title,artist,release_year,genre,score,review,cover_url,slug,created_at")
    .eq("published", true)
    .order("created_at", { ascending: false });

  if (error) {
    cards.innerHTML = '<div class="empty">专辑载入失败，请稍后刷新页面。</div>';
    total.textContent = "读取失败";
    console.error("WHITECAT album loading error:", error.message);
    return;
  }

  albums = data || [];
  if (albums.length) setFeatured(albums[0]);
  render();
  renderArtists();
}

document.querySelector("#filters").addEventListener("click", event => {
  const button = event.target.closest("button[data-genre]");
  if (!button) return;
  genre = button.dataset.genre;
  document.querySelectorAll("#filters button").forEach(item =>
    item.classList.toggle("selected", item === button)
  );
  render();
});

search.addEventListener("input", render);
document.querySelector("#menu").addEventListener("click", () =>
  document.querySelector("#nav").classList.toggle("open")
);

loadAlbums();
