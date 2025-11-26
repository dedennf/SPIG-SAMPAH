// ------------------------------
// INISIALISASI PETA
// ------------------------------
const map = L.map('map').setView([-6.9, 107.6], 12);

const basemapOSM = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);
const basemapEsri = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}');
const basemapCarto = L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png');

// ------------------------------
// POPUP DETAIL
// ------------------------------
function popupHTML(p) {
  return `
    <h4>${p.Nama_Titik}</h4>
    <p><b>Kecamatan:</b> ${p.Kecamatan}</p>
    <p><b>Keterangan:</b> ${p.Keterangan}</p>

    <a href="detail.html?id=${p.Nama_Titik}"
       style="background:#2563eb; color:white; padding:6px 10px; border-radius:6px; text-decoration:none;">
       Detail
    </a>
  `;
}

// ------------------------------
const clusterLegal = L.markerClusterGroup();
const clusterIlegal = L.markerClusterGroup();

let dataLegal = [], dataIlegal = [];
let lastClickedLatLng = null;
let routing = null;

const kecSelect = document.getElementById("filter-kecamatan");
const statsLegalDiv = document.getElementById("stats-legal");
const statsIlegalDiv = document.getElementById("stats-ilegal");

// ------------------------------
// LOAD DATA
// ------------------------------
fetch("data/titik_sampah_legal.geojson")
  .then(r => r.json())
  .then(j => { dataLegal = j.features; renderLegal(); updateKecamatan(); updateStats(); });

fetch("data/titik_sampah_ilegal.geojson")
  .then(r => r.json())
  .then(j => { dataIlegal = j.features; renderIlegal(); updateKecamatan(); updateStats(); });

// ------------------------------
function renderLegal() {
  clusterLegal.clearLayers();
  if (!document.getElementById("layer-legal").checked) return;

  const filter = kecSelect.value;

  dataLegal.forEach(f => {
    if (filter && f.properties.Kecamatan !== filter) return;

    const c = f.geometry.coordinates;
    const m = L.circleMarker([c[1], c[0]], {
      radius:7, fillColor:"#10b981", color:"#fff",
      weight:2, fillOpacity:0.9
    });

    m.bindPopup(popupHTML(f.properties));
    m.on("click", e => lastClickedLatLng = e.latlng);

    clusterLegal.addLayer(m);
  });

  map.addLayer(clusterLegal);
}

// ------------------------------
function renderIlegal() {
  clusterIlegal.clearLayers();
  if (!document.getElementById("layer-ilegal").checked) return;

  const filter = kecSelect.value;

  dataIlegal.forEach(f => {
    if (filter && f.properties.Kecamatan !== filter) return;

    const c = f.geometry.coordinates;
    const m = L.circleMarker([c[1], c[0]], {
      radius:7, fillColor:"#ef4444", color:"#fff",
      weight:2, fillOpacity:0.9
    });

    m.bindPopup(popupHTML(f.properties));
    m.on("click", e => lastClickedLatLng = e.latlng);

    clusterIlegal.addLayer(m);
  });

  map.addLayer(clusterIlegal);
}

// ------------------------------
function updateKecamatan() {
  const all = [...dataLegal, ...dataIlegal];
  const kec = [...new Set(all.map(f => f.properties.Kecamatan))].sort();

  kecSelect.innerHTML = `<option value="">Semua Kecamatan</option>`;
  kec.forEach(k => kecSelect.innerHTML += `<option value="${k}">${k}</option>`);
}

function hitung(arr) {
  const out = {};
  arr.forEach(f => out[f.properties.Kecamatan] = (out[f.properties.Kecamatan] || 0) + 1);
  return out;
}

function updateStats() {
  const filter = kecSelect.value;

  const Lf = dataLegal.filter(f => !filter || f.properties.Kecamatan === filter);
  const If = dataIlegal.filter(f => !filter || f.properties.Kecamatan === filter);

  const sL = hitung(Lf);
  const sI = hitung(If);

  statsLegalDiv.innerHTML = "";
  statsIlegalDiv.innerHTML = "";

  Object.keys(sL).sort().forEach(k =>
    statsLegalDiv.innerHTML += `<div class="stats-row"><span>${k}</span><span>${sL[k]} titik</span></div>`
  );

  Object.keys(sI).sort().forEach(k =>
    statsIlegalDiv.innerHTML += `<div class="stats-row"><span>${k}</span><span>${sI[k]} titik</span></div>`
  );
}

document.getElementById("layer-legal").onchange =
document.getElementById("layer-ilegal").onchange =
kecSelect.onchange = () => {
  renderLegal();
  renderIlegal();
  updateStats();
};

// ------------------------------
// BASMAP
// ------------------------------
document.querySelectorAll("input[name='basemap']").forEach(r => {
  r.addEventListener("change", () => {
    map.eachLayer(l => map.removeLayer(l));
    if (r.value === "osm") basemapOSM.addTo(map);
    if (r.value === "esri") basemapEsri.addTo(map);
    if (r.value === "carto") basemapCarto.addTo(map);
    clusterLegal.addTo(map);
    clusterIlegal.addTo(map);
  });
});

// ------------------------------
// ROUTING
// ------------------------------
document.getElementById("btn-lacak").onclick = () => {
  if (!lastClickedLatLng) return alert("Klik titik terlebih dulu!");

  navigator.geolocation.getCurrentPosition(pos => {
    const loc = L.latLng(pos.coords.latitude, pos.coords.longitude);

    if (routing) map.removeControl(routing);

    routing = L.Routing.control({
      waypoints: [loc, lastClickedLatLng],
      lineOptions: { styles: [{ color:"#2563eb", weight:5 }] }
    }).addTo(map);

  }, () => alert("Izin lokasi ditolak."));
};

document.getElementById("btn-hapus-rute").onclick = () => {
  if (routing) map.removeControl(routing);
  routing = null;
};
