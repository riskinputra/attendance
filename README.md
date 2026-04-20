# Absen Talenta

App React + Vite untuk membantu generate atau mengirim bulk request absensi Talenta.

## Basic Auth

Proteksi HTTP Basic Auth aktif otomatis saat server dijalankan jika environment variable berikut diisi:

```bash
VITE_BASIC_AUTH_USERNAME=admin
VITE_BASIC_AUTH_PASSWORD=change-me
```

Langkah pakai:

1. Copy [.env.example](/Users/riskinputra/Documents/stickearn/absen-talenta/.env.example) menjadi `.env`.
2. Ubah username dan password sesuai kebutuhan.
3. Jalankan `npm run dev` atau `npm run preview`.
4. Browser akan meminta username dan password sebelum app bisa diakses.

Catatan:

- Proteksi ini berjalan di Vite server, jadi cocok untuk local/dev atau saat app dijalankan lewat `vite preview`.
- Jika nanti app di-deploy sebagai static file di Nginx, Vercel, Netlify, atau hosting lain, Basic Auth perlu dikonfigurasi juga di level server/hosting tersebut.

## UI Login Untuk Netlify

Karena build Netlify bersifat static, app ini juga mendukung login UI sederhana yang disimpan di `sessionStorage`.

Environment variable yang dipakai:

Perilaku login:

1. User harus login sebelum form bulk absensi ditampilkan.
2. Status login disimpan per-tab di `sessionStorage`.
3. Saat tab ditutup, user perlu login lagi.

Catatan penting:

- Ini hanya pembatas ringan untuk tool internal, bukan proteksi keamanan yang kuat.
- Nilai environment variable frontend tetap ikut masuk ke bundle hasil build dan tidak boleh dianggap secret.
- Jangan simpan kredensial Talenta sensitif di source code atau env frontend.
