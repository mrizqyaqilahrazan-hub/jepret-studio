// ====== DATA PRODUK (ubah di sini) ======
const WA_NUMBER = "6281234560019"; // nomor WhatsApp toko, format 62...
const PRODUCTS = [
  {id:1,name:"Kamera Mirrorless",cat:"Kamera",price:8500000,icon:"📷",bg:"hsl(275 40% 88%)",desc:"24 MP"},
  {id:2,name:"Lensa 50 mm",cat:"Lensa",price:1750000,icon:"🔭",bg:"hsl(300 40% 88%)",desc:"Bukaan f/1.8"},
  {id:3,name:"Tripod Aluminium",cat:"Aksesori",price:245000,icon:"🦵",bg:"hsl(325 40% 88%)",desc:"Tinggi 150 cm"},
  {id:4,name:"Kartu Memori 64 GB",cat:"Aksesori",price:99000,icon:"💾",bg:"hsl(350 40% 88%)",desc:"Kecepatan 90 MB/s"},
  {id:5,name:"Tas Kamera",cat:"Aksesori",price:275000,icon:"🎒",bg:"hsl(15 40% 88%)",desc:"Anti air"},
];

// ====== STATE ======
const rp = n => "Rp" + n.toLocaleString("id-ID");
const $ = s => document.querySelector(s);
let cart = {};
try {
  const saved = JSON.parse(localStorage.getItem("jepret-studio-cart"));
  // Perbaikan: hanya terima jumlah berupa bilangan bulat > 0
  if(saved && typeof saved === "object" && !Array.isArray(saved)){
    for(const [id,q] of Object.entries(saved)){
      if(Number.isInteger(q) && q > 0) cart[id] = q;
    }
  }
} catch(e){}
let state = {cat:"Semua", q:"", sort:"default"};

// ====== KATALOG ======
function renderChips(){
  const cats = ["Semua", ...new Set(PRODUCTS.map(p => p.cat))];
  $("#chips").innerHTML = cats.map(c =>
    `<button class="chip" aria-pressed="${c===state.cat}" data-cat="${c}">${c}</button>`).join("");
}
function renderGrid(){
  let list = PRODUCTS.filter(p =>
    (state.cat==="Semua" || p.cat===state.cat) &&
    (p.name+" "+p.desc).toLowerCase().includes(state.q.toLowerCase()));
  if(state.sort==="low") list.sort((a,b)=>a.price-b.price);
  if(state.sort==="high") list.sort((a,b)=>b.price-a.price);
  if(state.sort==="name") list.sort((a,b)=>a.name.localeCompare(b.name));
  $("#empty").hidden = list.length>0;
  $("#grid").innerHTML = list.map(p => `
    <article class="card">
      <div class="thumb" style="background:${p.bg}" aria-hidden="true">${p.icon}</div>
      <div class="card-body">
        <span class="cat">${p.cat}</span>
        <h3>${p.name}</h3>
        <p class="desc">${p.desc}</p>
        <div class="row"><span class="price">${rp(p.price)}</span>
        <button class="add" data-add="${p.id}">Tambah</button></div>
      </div>
    </article>`).join("");
}

// ====== KERANJANG ======
function save(){ try{ localStorage.setItem("jepret-studio-cart", JSON.stringify(cart)); }catch(e){} }
function cartLines(){
  return Object.entries(cart)
    .map(([id,q]) => ({p:PRODUCTS.find(x=>String(x.id)===String(id)), q}))
    .filter(l => l.p && Number.isInteger(l.q) && l.q > 0);
}
function renderCart(){
  const lines = cartLines();
  const count = lines.reduce((s,l)=>s+l.q,0);
  const total = lines.reduce((s,l)=>s+l.q*l.p.price,0);
  $("#cartCount").textContent = count;
  $("#cartTotal").textContent = rp(total);
  $("#cartItems").innerHTML = lines.length ? lines.map(({p,q}) => `
    <div class="item">
      <div class="ico" aria-hidden="true">${p.icon}</div>
      <div><b>${p.name}</b><small>${rp(p.price)}</small></div>
      <div class="qty">
        <button data-dec="${p.id}" aria-label="Kurangi ${p.name}">−</button>
        <span>${q}</span>
        <button data-inc="${p.id}" aria-label="Tambah ${p.name}">+</button>
      </div>
    </div>`).join("") : `<p class="cart-empty">Keranjang masih kosong. Pilih produk lalu klik Tambah.</p>`;
  save();
}
function change(id, d){
  cart[id] = (cart[id]||0) + d;
  if(cart[id] <= 0) delete cart[id];   // Perbaikan: 0 ikut dihapus
  renderCart();
}
// Perbaikan: kembalikan fokus keyboard setelah render ulang
function refocus(selector, fallback){
  const el = $(selector) || (fallback && $(fallback));
  if(el) el.focus();
}
function toast(msg){
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.t); toast.t = setTimeout(()=>t.classList.remove("show"), 1800);
}
function openCart(open){
  const drawer = $("#drawer");
  drawer.classList.toggle("open", open);
  drawer.setAttribute("aria-hidden", !open);
  drawer.inert = !open;                          // Perbaikan: drawer tertutup tidak bisa difokus
  $("#overlay").hidden = !open;
  document.body.style.overflow = open ? "hidden" : ""; // Perbaikan: kunci scroll halaman
  if(open) $("#closeCart").focus(); else $("#openCart").focus();
}

// ====== CHECKOUT ======
function checkout(){
  const lines = cartLines();
  if(!lines.length) return toast("Keranjang masih kosong");
  const name = $("#custName").value.trim(), addr = $("#custAddr").value.trim();
  if(!name || !addr) return toast("Isi nama dan alamat dulu");
  const total = lines.reduce((s,l)=>s+l.q*l.p.price,0);
  const text = "Halo Jepret Studio, saya mau pesan:\n" +
    lines.map(l=>`- ${l.p.name} x${l.q} = ${rp(l.q*l.p.price)}`).join("\n") +
    `\n\nTotal: ${rp(total)} (belum ongkir)\nNama: ${name}\nAlamat: ${addr}`;
  window.open(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
}

// ====== EVENT ======
document.addEventListener("click", e => {
  // Perbaikan: closest() agar klik pada elemen di dalam tombol tetap terdeteksi
  const t = e.target.closest("[data-cat],[data-add],[data-inc],[data-dec]");
  if(!t) return;
  if(t.dataset.cat){
    state.cat = t.dataset.cat; renderChips(); renderGrid();
    refocus(`[data-cat="${state.cat}"]`);
  }
  if(t.dataset.add){ change(t.dataset.add, 1); toast("Ditambahkan ke keranjang"); }
  if(t.dataset.inc){
    const id = t.dataset.inc; change(id, 1);
    refocus(`[data-inc="${id}"]`);
  }
  if(t.dataset.dec){
    const id = t.dataset.dec; change(id, -1);
    refocus(`[data-dec="${id}"]`, "#closeCart"); // item terhapus → fokus ke tombol Tutup
  }
});
$("#search").addEventListener("input", e => { state.q = e.target.value; renderGrid(); });
$("#sort").addEventListener("change", e => { state.sort = e.target.value; renderGrid(); });
$("#openCart").onclick = () => openCart(true);
$("#closeCart").onclick = $("#overlay").onclick = () => openCart(false);
// Perbaikan: Esc hanya bereaksi bila drawer sedang terbuka
document.addEventListener("keydown", e => {
  if(e.key==="Escape" && $("#drawer").classList.contains("open")) openCart(false);
});
$("#checkout").onclick = checkout;
$("#clearCart").onclick = () => { cart = {}; renderCart(); };
$("#year").textContent = new Date().getFullYear();

// Kondisi awal: drawer tertutup dan tidak bisa difokus (tanpa mengubah index.html)
$("#drawer").inert = true;
renderChips(); renderGrid(); renderCart();
