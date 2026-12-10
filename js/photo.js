// ===== SAŽIMANJE SLIKE PRIJE SLANJA =====
// Slika s iPhonea ima i 3–5 MB; smanjimo je na najviše 1280 px i JPEG (~200 KB).

// Učitaj datoteku u <img> (Safari tako zna otvoriti i HEIC)
function loadImage(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Slika se ne može otvoriti"));
    img.src = URL.createObjectURL(file);
  });
}

async function compressImage(file, maxSize = 1280, quality = 0.8) {
  const img = await loadImage(file);
  const scale = Math.min(1, maxSize / Math.max(img.width, img.height)); // nikad ne povećavaj

  // Nacrtaj sliku na manje "platno" (canvas) i izvezi ga kao JPEG
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  URL.revokeObjectURL(img.src); // oslobodi memoriju

  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Sažimanje nije uspjelo"))),
      "image/jpeg",
      quality
    )
  );
}
