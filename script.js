/* ==========================
   STARFIELD BACKGROUND
========================== */
const canvas = document.getElementById("stars");
const ctx = canvas.getContext("2d");
let w, h, stars = [];
function resize() {
  w = canvas.width = window.innerWidth;
  h = canvas.height = window.innerHeight;
  const count = Math.floor((w*h)/25000);
  stars = Array.from({ length: count }, () => ({
    x: Math.random()*w,
    y: Math.random()*h,
    r: Math.random()*1.2 + 0.25,
    v: Math.random()*0.6 + 0.15,
    a: Math.random()*0.7 + 0.2
  }));
}
window.addEventListener("resize", resize);
resize();
function drawStars(){
  ctx.clearRect(0,0,w,h);
  for(const s of stars){
    s.y += s.v;
    if(s.y > h+5) { s.y = -5; s.x = Math.random()*w; }
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI*2);
    ctx.fillStyle = `rgba(255,255,255,${s.a})`;
    ctx.fill();
  }
  requestAnimationFrame(drawStars);
}
drawStars();

/* ==========================
   ADMIN MODE
========================== */
const ADMIN_SECRET = "EMON-ADMIN-2026"; // <-- change if you want
const ADMIN_KEY = "emon_admin_enabled_v3";

const adminBtn = document.getElementById("adminBtn");
const adminState = document.getElementById("adminState");

let isAdmin = localStorage.getItem(ADMIN_KEY) === "true";
syncAdminUI();

adminBtn.addEventListener("click", ()=>{
  if(isAdmin){
    if(confirm("Turn OFF Admin Mode?")){
      isAdmin = false;
      localStorage.setItem(ADMIN_KEY, "false");
      syncAdminUI();
      render();
      flash("🔒 Admin OFF");
    }
    return;
  }

  const k = prompt("Enter Admin Secret Key:");
  if(k === ADMIN_SECRET){
    isAdmin = true;
    localStorage.setItem(ADMIN_KEY, "true");
    syncAdminUI();
    render();
    flash("🔓 Admin ON");
  }else{
    flash("❌ Wrong key");
  }
});

function syncAdminUI(){
  adminBtn.textContent = isAdmin ? "🔓 Admin ON" : "🔒 Admin";
  adminState.textContent = isAdmin ? "ON" : "OFF";
}

/* ==========================
   PROJECT SYSTEM
========================== */
const LS_KEY = "emon_pro_projects_v3";
const projectGrid = document.getElementById("projectGrid");
const projCount = document.getElementById("projCount");
const featuredCount = document.getElementById("featuredCount");

const searchInput = document.getElementById("searchInput");
const filterSelect = document.getElementById("filterSelect");
const sortSelect = document.getElementById("sortSelect");

const modal = document.getElementById("modal");
const modalBody = document.getElementById("modalBody");
const modalClose = document.getElementById("modalClose");

const editModal = document.getElementById("editModal");
const editBody = document.getElementById("editBody");
const editClose = document.getElementById("editClose");

const defaultProjects = [
  {
    id: uid(),
    createdAt: Date.now(),
    title: "Firebase Authentication (Email + Google)",
    category: "firebase",
    stack: "Java • Firebase Auth • Google Sign-In",
    tags: ["auth","security","ui"],
    desc: "Implemented secure authentication flow with Email/Password + Google sign in. Includes validation, error handling and smooth UX.",
    demo: "",
    repo: "",
    cover: "",
    featured: true
  }
];

let projects = loadProjects();
render();

/* ---------- Render ---------- */
function render(){
  const q = (searchInput.value || "").toLowerCase().trim();
  const cat = filterSelect.value;
  const sort = sortSelect.value;

  let list = [...projects];

  if(cat !== "all") list = list.filter(p => p.category === cat);

  if(q){
    list = list.filter(p => {
      const hay = `${p.title} ${p.stack} ${(p.tags||[]).join(" ")} ${p.desc}`.toLowerCase();
      return hay.includes(q);
    });
  }

  list.sort((a,b)=>{
    if(sort === "new") return b.createdAt - a.createdAt;
    if(sort === "old") return a.createdAt - b.createdAt;
    if(sort === "az") return a.title.localeCompare(b.title);
    if(sort === "featured") return (b.featured === true) - (a.featured === true) || (b.createdAt - a.createdAt);
    return 0;
  });

  projectGrid.innerHTML = list.map(cardTemplate).join("");

  projCount.textContent = projects.length;
  featuredCount.textContent = projects.filter(p => p.featured).length;

  attachCardEvents();
  applyMagneticHover();
}

function cardTemplate(p){
  const badge = p.featured ? `<span class="badge2">⭐ Featured</span>` : `<span class="badge2">${escapeHtml(p.category.toUpperCase())}</span>`;
  const coverBadge = p.cover ? `<span class="tag">🖼 Cover</span>` : "";

  const adminBtns = isAdmin ? `
    <a href="#" data-edit="${p.id}">Edit</a>
    <a href="#" data-del="${p.id}">Delete</a>
  ` : "";

  return `
    <div class="card magnetic" data-id="${p.id}">
      <div class="topline">
        <h3>${escapeHtml(p.title)}</h3>
        ${badge}
      </div>

      <div class="tags">
        ${escapeHtml(p.stack).split("•").map(t=>`<span class="tag">${t.trim()}</span>`).join("")}
        ${coverBadge}
      </div>

      <p>${escapeHtml(shorten(p.desc, 130))}</p>

      <div class="actions" onclick="event.stopPropagation()">
        ${p.demo ? `<a href="${p.demo}" target="_blank">Live</a>` : ""}
        ${p.repo ? `<a href="${p.repo}" target="_blank">Repo</a>` : ""}
        ${adminBtns}
      </div>
    </div>
  `;
}

function attachCardEvents(){
  document.querySelectorAll(".card").forEach(c=>{
    c.addEventListener("click", ()=>{
      const id = c.dataset.id;
      const p = projects.find(x=>x.id===id);
      if(p) openModal(p);
    });
  });

  // edit/delete only when admin
  if(isAdmin){
    document.querySelectorAll("[data-del]").forEach(d=>{
      d.addEventListener("click", (e)=>{
        e.preventDefault();
        const id = d.dataset.del;
        if(confirm("Delete this project?")){
          projects = projects.filter(p=>p.id!==id);
          saveProjects();
          render();
          flash("🗑 Deleted");
        }
      });
    });

    document.querySelectorAll("[data-edit]").forEach(ed=>{
      ed.addEventListener("click", (e)=>{
        e.preventDefault();
        const id = ed.dataset.edit;
        const p = projects.find(x=>x.id===id);
        if(p) openEdit(p);
      });
    });
  }
}

/* ---------- Modal ---------- */
function openModal(p){
  modalBody.innerHTML = `
    <div class="modal-title">${escapeHtml(p.title)}</div>
    <div class="modal-meta">
      <b>Category:</b> ${escapeHtml(p.category)} •
      <b>Stack:</b> ${escapeHtml(p.stack)} •
      <b>Tags:</b> ${(p.tags||[]).map(t=>`#${escapeHtml(t)}`).join(" ")}
    </div>

    ${p.cover ? `<div class="modal-cover"><img alt="cover" src="${p.cover}"/></div>` : ""}

    <div class="modal-desc">${escapeHtml(p.desc)}</div>

    <div class="actions" style="margin-top:14px;">
      ${p.demo ? `<a href="${p.demo}" target="_blank">Live Demo</a>` : ""}
      ${p.repo ? `<a href="${p.repo}" target="_blank">GitHub Repo</a>` : ""}
      <a href="#" onclick="navigator.clipboard.writeText('${escapeJs(p.title)}'); return false;">Copy Title</a>
    </div>
  `;
  modal.classList.add("show");
}
modalClose.addEventListener("click", ()=> modal.classList.remove("show"));
modal.addEventListener("click", (e)=> { if(e.target === modal) modal.classList.remove("show"); });

/* ---------- Edit Modal ---------- */
function openEdit(p){
  editBody.innerHTML = `
    <div class="modal-title">✏️ Edit Project</div>
    <div class="modal-meta">Editing: <b>${escapeHtml(p.title)}</b></div>

    <div style="margin-top:12px; display:grid; gap:10px;">
      <input class="control" id="e_title" value="${escapeAttr(p.title)}" placeholder="Title"/>
      <input class="control" id="e_stack" value="${escapeAttr(p.stack)}" placeholder="Stack"/>
      <input class="control" id="e_tags" value="${escapeAttr((p.tags||[]).join(','))}" placeholder="tags: a,b,c"/>
      <input class="control" id="e_demo" value="${escapeAttr(p.demo||'')}" placeholder="Demo link"/>
      <input class="control" id="e_repo" value="${escapeAttr(p.repo||'')}" placeholder="Repo link"/>
      <textarea class="control" id="e_desc" style="min-height:120px;">${escapeHtml(p.desc||'')}</textarea>
      <label class="checkbox"><input type="checkbox" id="e_featured" ${p.featured?'checked':''}/> <span>Featured</span></label>
      <button class="cta wide" id="saveEditBtn">Save Changes</button>
    </div>
  `;

  document.getElementById("saveEditBtn").onclick = ()=>{
    p.title = document.getElementById("e_title").value.trim() || p.title;
    p.stack = document.getElementById("e_stack").value.trim();
    p.tags = document.getElementById("e_tags").value.split(",").map(x=>x.trim()).filter(Boolean);
    p.demo = document.getElementById("e_demo").value.trim();
    p.repo = document.getElementById("e_repo").value.trim();
    p.desc = document.getElementById("e_desc").value.trim();
    p.featured = document.getElementById("e_featured").checked;

    saveProjects();
    render();
    flash("✅ Updated");
    editModal.classList.remove("show");
  };

  editModal.classList.add("show");
}
editClose.addEventListener("click", ()=> editModal.classList.remove("show"));
editModal.addEventListener("click", (e)=> { if(e.target === editModal) editModal.classList.remove("show"); });

/* ---------- Controls ---------- */
searchInput.addEventListener("input", render);
filterSelect.addEventListener("change", render);
sortSelect.addEventListener("change", render);

document.getElementById("clearBtn").addEventListener("click", ()=>{
  if(!isAdmin){
    alert("Admin Mode required to clear all projects!");
    return;
  }
  if(confirm("Clear all projects?")){
    projects = [];
    saveProjects();
    render();
    flash("🗑 Cleared All");
  }
});

/* ---------- Add Project Form ---------- */
const uploadForm = document.getElementById("uploadForm");
uploadForm.addEventListener("submit", (e)=>{
  e.preventDefault();

  const p = {
    id: uid(),
    createdAt: Date.now(),
    title: val("title"),
    category: val("category"),
    stack: val("stack"),
    tags: (document.getElementById("tags").value || "").split(",").map(x=>x.trim()).filter(Boolean),
    desc: document.getElementById("desc").value.trim(),
    demo: val("demo", false),
    repo: val("repo", false),
    cover: coverData || "",
    featured: document.getElementById("featured").checked
  };

  projects.unshift(p);
  saveProjects();
  uploadForm.reset();
  clearCover();
  render();
  flash("✅ Project added!");
});

document.getElementById("seedBtn").addEventListener("click", ()=>{
  projects = [...defaultProjects, ...projects];
  saveProjects();
  render();
  flash("⚡ Sample projects added!");
});

/* ---------- Export/Import JSON ---------- */
document.getElementById("exportBtn").addEventListener("click", ()=>{
  const blob = new Blob([JSON.stringify(projects, null, 2)], {type:"application/json"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "projects.json";
  a.click();
  URL.revokeObjectURL(url);
  flash("⬇ Exported projects.json");
});

document.getElementById("importFile").addEventListener("change", async (e)=>{
  const file = e.target.files?.[0];
  if(!file) return;
  try{
    const text = await file.text();
    const json = JSON.parse(text);
    if(!Array.isArray(json)) throw new Error("Invalid JSON format");

    projects = json.map(p=>({
      id: p.id || uid(),
      createdAt: p.createdAt || Date.now(),
      title: p.title || "Untitled",
      category: p.category || "web",
      stack: p.stack || "",
      tags: Array.isArray(p.tags) ? p.tags : [],
      desc: p.desc || "",
      demo: p.demo || "",
      repo: p.repo || "",
      cover: p.cover || "",
      featured: !!p.featured
    }));

    saveProjects();
    render();
    flash("⬆ Imported JSON!");
  }catch(err){
    alert("Import failed: " + err.message);
  }finally{
    e.target.value = "";
  }
});

/* ---------- Theme Toggle ---------- */
const themeBtn = document.getElementById("themeBtn");
let neon = true;
themeBtn.addEventListener("click", ()=>{
  neon = !neon;
  document.documentElement.style.setProperty("--g1", neon ? "#7c3aed" : "#f97316");
  document.documentElement.style.setProperty("--g2", neon ? "#06b6d4" : "#22c55e");
  document.documentElement.style.setProperty("--g3", neon ? "#22c55e" : "#60a5fa");
  themeBtn.textContent = neon ? "⚡ Neon" : "🌈 Mix";
});

/* ---------- Drag & Drop Cover Upload ---------- */
const dropzone = document.getElementById("dropzone");
const coverFile = document.getElementById("coverFile");
const coverPreview = document.getElementById("coverPreview");
const removeCoverBtn = document.getElementById("removeCoverBtn");

let coverData = ""; // base64

dropzone.addEventListener("click", ()=> coverFile.click());
dropzone.addEventListener("dragover", (e)=>{ e.preventDefault(); dropzone.classList.add("drag"); });
dropzone.addEventListener("dragleave", ()=> dropzone.classList.remove("drag"));
dropzone.addEventListener("drop", (e)=>{
  e.preventDefault();
  dropzone.classList.remove("drag");
  const file = e.dataTransfer.files?.[0];
  if(file) handleCoverFile(file);
});
coverFile.addEventListener("change", ()=>{
  const file = coverFile.files?.[0];
  if(file) handleCoverFile(file);
});

removeCoverBtn.addEventListener("click", clearCover);

function handleCoverFile(file){
  if(!file.type.startsWith("image/")){
    alert("Only image file allowed!");
    return;
  }
  const reader = new FileReader();
  reader.onload = ()=>{
    coverData = reader.result; // base64
    coverPreview.style.display = "block";
    coverPreview.innerHTML = `<img alt="cover preview" src="${coverData}">`;
    flash("🖼 Cover ready");
  };
  reader.readAsDataURL(file);
}

function clearCover(){
  coverData = "";
  coverFile.value = "";
  coverPreview.style.display = "none";
  coverPreview.innerHTML = "";
}

/* ---------- Storage ---------- */
function loadProjects(){
  const saved = localStorage.getItem(LS_KEY);
  if(saved){
    try{
      const arr = JSON.parse(saved);
      if(Array.isArray(arr)) return arr;
    }catch(e){}
  }
  return [...defaultProjects];
}
function saveProjects(){ localStorage.setItem(LS_KEY, JSON.stringify(projects)); }

/* ---------- Magnetic Hover ---------- */
function applyMagneticHover(){
  const cards = document.querySelectorAll(".magnetic");
  cards.forEach(card=>{
    card.addEventListener("mousemove", (e)=>{
      const r = card.getBoundingClientRect();
      const x = e.clientX - r.left - r.width/2;
      const y = e.clientY - r.top - r.height/2;
      card.style.transform = `translateY(-6px) rotateX(${(-y/30)}deg) rotateY(${(x/30)}deg)`;
    });
    card.addEventListener("mouseleave", ()=> card.style.transform = "");
  });
}

/* ---------- Helpers ---------- */
function uid(){ return "p_" + Math.random().toString(16).slice(2) + "_" + Date.now().toString(16); }
function escapeHtml(str=""){ return String(str).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
function escapeAttr(str=""){ return escapeHtml(str).replace(/"/g,'&quot;'); }
function escapeJs(str=""){ return String(str).replace(/\\/g, "\\\\").replace(/'/g, "\\'"); }
function shorten(str="", n=120){ return str.length>n ? str.slice(0,n-1)+"…" : str; }
function val(id, required=true){
  const el = document.getElementById(id);
  if(!el) return "";
  const v = el.value.trim();
  if(required && !v) throw new Error("Missing " + id);
  return v;
}
function flash(msg){
  const el = document.createElement("div");
  el.textContent = msg;
  el.style.cssText = `
    position:fixed;left:50%;top:22px;transform:translateX(-50%);
    padding:10px 14px;border-radius:14px;
    border:1px solid rgba(255,255,255,.16);
    background:rgba(0,0,0,.55);backdrop-filter: blur(10px);
    color:white;font-weight:900;z-index:9999;
  `;
  document.body.appendChild(el);
  setTimeout(()=>el.remove(), 1800);
}
document.getElementById("year").textContent = new Date().getFullYear();

