/* ============================================================
   DETAIL.JS FINAL
   ============================================================ */

// GLOBAL VARIABEL
let allData = [];
let selectedFeature = null;

// MAP GLOBAL AGAR TIDAK DIBUAT BERULANG
let mapDetail = null;
let markerDetail = null;

// ELEMENT HTML
const selectTitik = document.getElementById("pilih-titik");
const judulDiv = document.getElementById("judul-titik");
const deskDiv = document.getElementById("deskripsi");
const galeriDiv = document.getElementById("galeri");
const metaTable = document.getElementById("meta-table");
const downloadLink = document.getElementById("download-link");

// Ambil ID dari URL
const params = new URLSearchParams(window.location.search);
let currentID = params.get("id");


// ============================================================
// LOAD DATA GEOJSON (LEGAL & ILEGAL)
// ============================================================

Promise.all([
    fetch("data/titik_sampah_legal.geojson").then(r => r.json()),
    fetch("data/titik_sampah_ilegal.geojson").then(r => r.json())
])
.then(([legal, ilegal]) => {

    // Gabungkan & beri kategori
    allData = [
        ...legal.features.map(f => ({ ...f, kategori: "Legal" })),
        ...ilegal.features.map(f => ({ ...f, kategori: "Ilegal" }))
    ];

    isiDropdown();

    if (currentID) pilihTitik(currentID);
    else pilihTitik(allData[0].properties.Nama_Titik);
});


// ============================================================
// DROPDOWN TITIK
// ============================================================

function isiDropdown() {
    selectTitik.innerHTML = "";

    allData.forEach(f => {
        const opt = document.createElement("option");
        opt.value = f.properties.Nama_Titik;
        opt.textContent = `${f.properties.Nama_Titik} (${f.kategori})`;
        selectTitik.appendChild(opt);
    });

    if (currentID) selectTitik.value = currentID;

    selectTitik.onchange = () => pilihTitik(selectTitik.value);
}


// ============================================================
// PILIH TITIK
// ============================================================

function pilihTitik(nama) {
    currentID = nama;

    selectedFeature = allData.find(
        f => f.properties.Nama_Titik === nama
    );

    isiHeader();
    isiDeskripsi();
    isiFoto();
    isiMetadata();
    isiDownload();
    tampilkanMap();
}


// ============================================================
// HEADER TITIK
// ============================================================

function isiHeader() {
    judulDiv.textContent = selectedFeature.properties.Nama_Titik;
}


// ============================================================
// DESKRIPSI
// ============================================================

function isiDeskripsi() {
    const p = selectedFeature.properties;

    deskDiv.innerHTML = `
        <b>Nama Titik:</b> ${p.Nama_Titik}<br>
        <b>Kecamatan:</b> ${p.Kecamatan}<br>
        <b>Keterangan:</b> ${p.Keterangan || "-"}<br>
        <b>Kategori:</b> ${selectedFeature.kategori}
    `;
}


// ============================================================
// FOTO (img/Nama_Titik.jpg)
// ============================================================

function isiFoto() {
    const nama = selectedFeature.properties.Nama_Titik;
    const img = `img/${nama}.jpg`;

    galeriDiv.innerHTML = `
        <img src="${img}" 
             onerror="this.src='img/no-image.jpg'" 
             style="width:100%; border-radius:12px;">
    `;
}


// ============================================================
// METADATA (Semua atribut dari GeoJSON)
// ============================================================

function isiMetadata() {
    const p = selectedFeature.properties;

    metaTable.innerHTML = "";

    for (let key in p) {
        metaTable.innerHTML += `
            <tr>
                <td><b>${key}</b></td>
                <td>${p[key]}</td>
            </tr>
        `;
    }

    // Tambahkan kategori
    metaTable.innerHTML += `
        <tr>
            <td><b>Kategori</b></td>
            <td>${selectedFeature.kategori}</td>
        </tr>
    `;
}


// ============================================================
// UNDUH KE FOLDER data/
// ============================================================

function isiDownload() {
    downloadLink.href = "data/";
}


// ============================================================
// PETA (MENGIKUTI TITIK TERPILIH) — FIXED!!!
// ============================================================

function tampilkanMap() {
    const c = selectedFeature.geometry.coordinates;
    const lat = c[1];
    const lng = c[0];

    // Jika map belum ada → buat 1x saja
    if (!mapDetail) {

        mapDetail = L.map("map-detail").setView([lat, lng], 17);

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19
        }).addTo(mapDetail);

        markerDetail = L.marker([lat, lng]).addTo(mapDetail);

    } else {
        // Jika map sudah ada → pindahkan view
        mapDetail.setView([lat, lng], 17, { animate: true });

        // Pindahkan marker
        markerDetail.setLatLng([lat, lng])
            .bindPopup(selectedFeature.properties.Nama_Titik)
            .openPopup();
    }
}


// ============================================================
// TAB SYSTEM
// ============================================================

document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.onclick = () => {
        document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");

        const tab = btn.dataset.tab;

        document.querySelectorAll(".tab-content").forEach(c => c.classList.remove("active"));
        document.getElementById("tab-" + tab).classList.add("active");
    };
});
