// Perantara ke Gemini & Fish Audio. Key dibaca dari Environment Variables Vercel.
const FIREBASE_WEB_KEY = "AIzaSyDxnz5SQ1WKJtr1R3DHBbO_YsYfE57dwtY";

const daftar = (s) => (s || "").split(/[\s,]+/).filter(Boolean);
const gagal = (res, status, message) => res.status(status).json({ error: { message } });

async function sudahLogin(req) {
  const idToken = (req.headers.authorization || "").replace(/^Bearer /, "");
  if (!idToken) return false;
  const r = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + FIREBASE_WEB_KEY, {
    method: "POST",
    headers: { "Content-Type": "application/json", Referer: "https://" + req.headers.host + "/" },
    body: JSON.stringify({ idToken }),
  });
  return r.ok;
}

module.exports = async (req, res) => {
  if (req.method !== "POST") return gagal(res, 405, "Pakai POST");
  if (!(await sudahLogin(req))) return gagal(res, 400, "Login dulu");

  const { t, m } = req.query;
  const gemini = t === "gemini";
  if (!gemini && t !== "fish") return gagal(res, 400, "Permintaan tidak dikenal");
  if (gemini && !/^[\w.-]+$/.test(m || "")) return gagal(res, 400, "Model tidak valid");
  const nama = gemini ? "GEMINI_KEYS" : "FISH_KEYS";
  const keys = daftar(process.env[nama]);
  if (!keys.length) return gagal(res, 424, nama + " belum diisi di Vercel");

  const url = gemini
    ? "https://generativelanguage.googleapis.com/v1beta/models/" + m + ":generateContent"
    : "https://api.fish.audio/v1/tts";
  const mulai = Math.floor(Math.random() * keys.length);
  let status = 424, pesan = "";

  for (let n = 0; n < keys.length; n++) {
    const key = keys[(mulai + n) % keys.length];
    const headers = { "Content-Type": "application/json" };
    if (gemini) headers["x-goog-api-key"] = key;
    else { headers.Authorization = "Bearer " + key; headers.model = req.headers.model || "s3-pro"; }

    const r = await fetch(url, { method: "POST", headers, body: JSON.stringify(req.body) });
    if (r.ok) {
      res.setHeader("Content-Type", r.headers.get("content-type") || "application/octet-stream");
      return res.status(200).send(Buffer.from(await r.arrayBuffer()));
    }
    status = r.status;
    pesan = (await r.text()).slice(0, 300);
    const gantiKey = [401, 402, 403, 429].includes(status) || status >= 500 || (status === 400 && /API key/i.test(pesan));
    if (!gantiKey) break;
  }
  // 429 diteruskan apa adanya; selain itu 424 supaya web menampilkan pesannya
  return gagal(res, status === 429 ? 429 : 424, "Server AI " + status + ": " + pesan.replace(/API key/gi, "kunci"));
};
