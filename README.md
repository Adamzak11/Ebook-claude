# Claude Untuk Zero: Panduan Pertama Kali Guna Claude

E-book interaktif (slide ala buku) dalam Bahasa Melayu untuk orang yang belum pernah guna Claude.
Satu fail HTML, tanpa framework, berfungsi offline. Oleh MAMATKILAT.

## Fail

| Fail | Kegunaan |
|---|---|
| `index.html` | E-book. Semua teks dalam array `SLIDES`, koordinat penanda dalam `MARKERS`. |
| `OUTLINE.md` | Rangka slide (tajuk + ayat utama). |
| `assets/screenshots/phone/` | Screenshot telefon (nama fail tetap, lihat bawah). |
| `assets/screenshots/desktop/` | Kosong buat masa ini. Untuk screenshot desktop kemudian. |
| `assets/logo.png` | Logo kredit (pilihan, belum ada). |
| `assets/fonts/` | Lora dan Inter (lesen SIL Open Font License), supaya fon berfungsi offline. |
| `dist/claude-untuk-zero.html` | Versi fail tunggal (imej dan fon dalam base64) untuk dikongsi. |
| `tools/build-inline.cjs` | Bina semula versi fail tunggal. |
| `tools/check.cjs` | Semakan Playwright (telefon 390x844 dan desktop 1280x720). |

Buka `index.html` terus dalam pelayar (dwiklik). Tiada pelayan diperlukan.

## Tukar atau tambah screenshot

1. Letak fail dalam `assets/screenshots/phone/` dengan nama **tepat** ini:
   `03-skrin-chat.png`, `04-bar-sisi.png`, `05-kotak-taip.png`, `06-lampir-fail.png`,
   `07-pilih-model.png`, `08-jawapan-claude.png`, `09-projects.png`, `10-artifacts.png`,
   `11-menu-lagi.png`, `12-effort.png`, `13-lebih-model.png`.
2. Muat semula halaman. Fail yang tiada dipapar sebagai kotak bergaris putus-putus
   "Letak screenshot: [nama fail]".
3. Gambar dimuatkan ikut lebar bingkai telefon, nisbah asal dikekalkan (tidak diregang).
   Gambar yang dipotong (pendek) akan jadi bingkai pendek.
4. Bina semula versi fail tunggal: `node tools/build-inline.cjs`.

**Screenshot desktop (kemudian):** letak dalam `assets/screenshots/desktop/` dengan nama fail
yang sama, kemudian dalam `index.html` tukar `const USE_DESKTOP_SHOTS = false;` kepada `true`.
Di skrin lebar, gambar desktop dipapar dalam bingkai pelayar (lajur gambar jadi lebih lebar).
Fail desktop yang tiada akan guna gambar telefon. Tambah koordinat dalam `desktop:[...]`
untuk setiap slide (jika kosong, penanda tidak dipapar pada gambar desktop, legenda kekal).

**Logo:** letak `assets/logo.png`. Jika tiada logo, kosongkan `logo:""` dalam `PATHS`
supaya tiada ralat 404 dalam console.

## Laras penanda (1, 2, 3)

Koordinat dalam `MARKERS` di `index.html`, dalam **peratus** dari bucu kiri atas gambar:

```js
"b3-chat": { phone:[[8,6],[50,45],[50,90]], desktop:[] },
//                  [X%, Y%] penanda 1, penanda 2, penanda 3
```

Kunci (`b3-chat`) ialah `id` slide dalam `SLIDES`. Urutan koordinat = nombor penanda = urutan `legend`.

Cara paling mudah: buka `index.html?laras` (contoh `index.html?laras#20`).
- Seret penanda ke tempat yang betul.
- Klik di mana-mana pada gambar untuk lihat koordinat titik itu.
- Tekan **Salin slide ini** atau **Salin semua MARKERS**, kemudian tampal ganti dalam `index.html`.

## Edit teks

Semua teks dalam array `SLIDES` di `index.html`. Reka bentuk tidak terjejas.
- `**teks**` = tebal. Dalam arahan siap salin, `[teks]` diserlahkan sebagai tempat untuk diisi.
- Jenis slide: `cover, list, toc, chapter, explain, steps, shot, try, compare, prompt, formula, warn, summary, faq, glossary, challenge, closing`.
- Kandungan dan nombor bab dijana automatik daripada slide `chapter`.
- Butang SALIN menyalin teks `prompt` tepat seperti ditulis.

## Navigasi & ciri

- **Telefon (<768px):** slide potret penuh skrin; leret kiri/kanan atau ketik tepi kiri/kanan; butang 52px di bawah.
- **Desktop (≥768px):** slide 16:9, teks kiri dan screenshot kanan; anak panah, PageUp/PageDown, Home/End, `F` untuk skrin penuh.
- Bar kemajuan + nombor halaman, laci Kandungan (☰), butang Skrin penuh (disembunyikan jika pelayar tidak menyokong, cth. Safari iPhone).
- Ketik screenshot untuk zum.
- Animasi selak halaman; tiada animasi jika `prefers-reduced-motion` aktif.
- Kedudukan disimpan dalam URL (`#20` = halaman 20). Tanda cabaran 7 hari dan isi pembina arahan disimpan dalam pelayar (localStorage).
- **Simpan PDF:** butang di bar atas. Pilih "Save as PDF" dalam dialog cetak. Satu slide satu halaman (16:9, susun atur desktop).

## Semakan

```bash
node tools/check.cjs                 # semak index.html, hasil dalam _semakan/
PHONE_VP=360x700 node tools/check.cjs  # uji telefon kecil
```

Semakan: tiada limpahan/teks terpotong/blok bertindih, fon telefon ≥18px untuk kandungan,
kontras WCAG (4.5:1, atau 3:1 untuk teks besar), butang telefon ≥44px, nisbah gambar tidak berubah,
butang SALIN (papan klip), leret/ketik tepi/anak panah/Kandungan, animasi, zum, PDF (133 halaman),
dan ralat console. Nota: selagi screenshot tiada, console akan menunjukkan 404 untuk fail yang tiada.

## Senarai [SEMAK]

Screenshot telefon diambil dari Google Drive (folder "Ss ebook claude") dan penanda sudah
diletak ikut gambar sebenar. Perkara yang masih belum dapat disahkan:

1. **[SEMAK] Logo:** tiada logo dalam folder. Letak `assets/logo.png` dan isi `logo:"assets/logo.png"` dalam `PATHS`.
2. **Cara daftar (Bab 2):** disemak dengan [Log in to your Claude account](https://support.claude.com/en/articles/13189465-log-in-to-your-claude-account) dan [Verify your phone number](https://support.claude.com/en/articles/8287232-verify-your-phone-number). **[SEMAK]** Skrin selepas pengesahan telefon (nama, terma) tidak diterangkan di sana, jadi ditulis umum "Ikut arahan seterusnya di skrin".
3. **[SEMAK] Umur minimum 18 tahun** (Bab 2). Semak syarat terkini di support.claude.com.
4. **[SEMAK] Chat diselaraskan** antara telefon dan web (Bab 2, "Satu akaun, semua tempat").
5. **[SEMAK] Jenis fail yang boleh dilampir** (Bab 7): gambar, PDF, fail Word atau teks.
6. **[SEMAK] Memory boleh ditutup atau dipadam dalam tetapan** (Bab 9). Screenshot 11 menunjukkan suis Memory ("Can't be changed for this chat").
7. **[SEMAK] Padam/tukar nama chat dari senarai chat** (Soalan lazim 4). Tidak nampak dalam screenshot.
8. **[SEMAK] Legenda slide 08 (Bab 8):** ikon di bawah jawapan diterangkan sebagai "salin, suka, tak suka, cuba semula". Ikon kongsi dan main (play) tidak disebut.
9. **Nota:** screenshot 07 dan 13 memaparkan teks pelan/kredit penggunaan (cth. "Requires usage credits"). Teks e-book tidak menyebutnya, tetapi ia kelihatan dalam gambar.

Teks sengaja tidak menyebut nama model, harga, had mesej atau perbezaan pelan. Slide model merujuk
"seperti dalam gambar" dan ada pautan ke support.claude.com.

## Lesen fon

Lora dan Inter: SIL Open Font License 1.1 (Google Fonts). Fallback: Georgia / fon sistem.
