// A category of the home page (/category/?c=finances): its apps and lists, grouped (e.g.
// Big events → Reno, Wedding). Live items open their app; the rest open their own page
// (?c=finances&i=buincome), which for now shows an empty preview of how it will look.
// The categories and items are defined in /life.js.

import { $, esc } from "/common.js";
import { CATEGORIES, findCategory, itemsOf, categoryUrl, itemUrl, previewHtml } from "/life.js";

const q = new URLSearchParams(location.search);
const cat = findCategory(q.get("c"));
const item = cat && itemsOf(cat).find((i) => i.id === q.get("i"));
const groupOf = (it) => cat.groups.find((g) => g.items.includes(it));

function itemCard(it) {
  if (it.href) {
    return `<a class="cat-item live" href="${it.href}">
      <span class="cat-item-icon" aria-hidden="true">${it.icon}</span>
      <span class="cat-item-text"><b>${esc(it.name)}</b><small>${esc(it.note ?? "")}</small></span>
      <span class="hub-tag good">Live</span><span class="hub-chev" aria-hidden="true">›</span></a>`;
  }
  return `<a class="cat-item empty" href="${categoryUrl(cat, it)}">
    <span class="cat-item-icon" aria-hidden="true">${it.icon}</span>
    <span class="cat-item-text"><b>${esc(it.name)}</b><small>Nothing added yet</small></span>
    <span class="hub-tag">Empty</span><span class="hub-chev" aria-hidden="true">›</span>
    <span class="cat-item-preview">${previewHtml(it, 2)}</span></a>`;
}

function renderCategory() {
  document.title = `${cat.name} · Life Kalicc`;
  $("#pageTitle").textContent = `${cat.icon} ${cat.name}`;
  $("#pageSub").textContent = cat.blurb;
  const items = itemsOf(cat);
  const live = items.filter((i) => i.href).length;
  $("#page").innerHTML = `
    <section class="cat-hero tint-${cat.tint}">
      <span class="hub-cat-icon" aria-hidden="true">${cat.icon}</span>
      <div><h2>${esc(cat.name)}</h2><p>${items.length} pages · ${live} live, ${items.length - live} still empty</p></div>
    </section>
    ${cat.groups.map((g) => `<section>
      ${g.name ? `<h2 class="home-h">${g.icon ?? ""} ${esc(g.name)}</h2>` : ""}
      <div class="cat-items">${g.items.map(itemCard).join("")}</div>
    </section>`).join("")}
    <nav class="cat-others" aria-label="Other categories">${CATEGORIES.filter((c) => c !== cat).map((c) => `<a class="tint-${c.tint}" href="${categoryUrl(c)}"><span aria-hidden="true">${c.icon}</span>${esc(c.name)}</a>`).join("")}</nav>`;
}

function renderItem() {
  const g = groupOf(item);
  document.title = `${item.name} · Life Kalicc`;
  $("#backBtn").href = categoryUrl(cat);
  $("#backBtn").textContent = "‹";
  $("#backBtn").title = `Back to ${cat.name}`;
  $("#pageTitle").textContent = `${item.icon} ${item.name}`;
  $("#pageSub").textContent = `${cat.name}${g.name ? ` · ${g.name}` : ""}`;
  $("#page").innerHTML = `
    <section class="panel cat-detail">
      <div class="cat-empty-note"><span aria-hidden="true">🌱</span><div><b>Nothing here yet</b>
        <p class="muted small">This is how ${esc(item.name)} will look once it has data.</p></div></div>
      <div class="cat-detail-preview">${previewHtml(item, 6)}</div>
    </section>
    <a class="btn ghost cat-back" href="${categoryUrl(cat)}">‹ All of ${esc(cat.name)}</a>`;
}

if (!cat) {
  location.replace("/home/");
} else if (item?.href) {
  location.replace(itemUrl(cat, item));
} else if (item) {
  renderItem();
} else {
  renderCategory();
}
