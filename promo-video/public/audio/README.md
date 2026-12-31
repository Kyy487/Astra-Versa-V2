# Audio Assets — Astra Versa V2 Promo Film

Letakkan file audio `.mp3` berikut di folder ini (`promo-video/public/audio/`) sebelum mengaktifkan flag audio di `promo-video/src/config/audio.ts` (atau melalui panel Props di Remotion Studio):

| Nama File | Fungsi | Mixing Otomatis |
| :--- | :--- | :--- |
| `bgm.mp3` | Musik latar *Cinematic Tech / Ambient Electronic* | Auto-ducking ke `0.18` saat VO aktif (`0.55` jika VO mati), fade-in `1.5s` (45f), fade-out `2.5s` (75f), loop otomatis |
| `vo.mp3` | Rekaman / TTS Voice-Over 7 Babak (~2 menit) | Volume `1.0`, mulai di frame `15` (`0.5s`) |
| `whoosh.mp3` | *Micro-SFX* transisi antar babak (opsional) | Volume `0.22` di frame `450, 900, 1350, 1800, 2700, 3150` |
| `hit.mp3` | *Bass hit* saat reveal logo `ASTRA VERSA V2` (opsional) | Volume `0.35` di frame `1350` (`00:45`) |

## Cara Mengaktifkan Audio
1. Salin file `.mp3` yang diinginkan ke folder ini.
2. Buka `promo-video/src/config/audio.ts` dan ubah flag yang sesuai menjadi `true` (`ENABLE_BGM`, `ENABLE_VO`, `ENABLE_SFX`), **atau** aktifkan langsung lewat panel *Input Props* saat menjalankan `npm run dev` (Remotion Studio).
3. Selama flag bernilai `false`, Remotion Studio dan proses render tetap berjalan normal tanpa error walaupun file `.mp3` belum diletakkan.
