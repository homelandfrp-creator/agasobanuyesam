import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useRef } from "react";

interface Movie {
  id: string;
  title: string;
  cast: string;
  description: string;
  totalChunks: number;
  fileType: string;
  createdAt?: string;
}

interface Ad {
  id: number;
  position: string;
  targetUrl: string;
  imageKey: string;
}

export const Route = createFileRoute("/")({
  component: SamFilms,
});

const CHUNK_SIZE = 4 * 1024 * 1024; // 4MB

function SamFilms() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [filteredMovies, setFilteredMovies] = useState<Movie[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentMovie, setCurrentMovie] = useState<Movie | null>(null);
  const [playerAd, setPlayerAd] = useState<Ad | null>(null);
  const [catalogAd, setCatalogAd] = useState<Ad | null>(null);
  const [screenSize, setScreenSize] = useState<"small" | "normal" | "large">("normal");
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCast, setNewCast] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [adPosition, setAdPosition] = useState("player");
  const [adUrl, setAdUrl] = useState("");
  const videoFileRef = useRef<HTMLInputElement>(null);
  const adFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadMovies();
    loadAds();
  }, []);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredMovies(movies);
    } else {
      const q = searchQuery.toLowerCase();
      setFilteredMovies(
        movies.filter(
          (m) =>
            m.title.toLowerCase().includes(q) ||
            m.cast.toLowerCase().includes(q) ||
            m.description.toLowerCase().includes(q)
        )
      );
    }
  }, [searchQuery, movies]);

  async function loadMovies() {
    const res = await fetch("/api/movies");
    const data = await res.json();
    setMovies(data);
  }

  async function loadAds() {
    const res = await fetch("/api/ads");
    const data: Ad[] = await res.json();
    setPlayerAd(data.find((a) => a.position === "player") || null);
    setCatalogAd(data.find((a) => a.position === "catalog") || null);
  }

  async function handleMovieUpload() {
    const file = videoFileRef.current?.files?.[0];
    if (!newTitle.trim() || !file) {
      alert("Nyamuneka uzuza Umutwe w'Amashusho (Movie Title) kandi uhitemo Amashusho (Video File).");
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    const movieId = "movie_" + Date.now();
    const totalChunks = Math.ceil(file.size / CHUNK_SIZE);

    try {
      for (let i = 0; i < totalChunks; i++) {
        const start = i * CHUNK_SIZE;
        const end = Math.min(start + CHUNK_SIZE, file.size);
        const chunk = file.slice(start, end);
        const buffer = await chunk.arrayBuffer();

        // Convert to base64
        const bytes = new Uint8Array(buffer);
        let binary = "";
        for (let j = 0; j < bytes.byteLength; j++) {
          binary += String.fromCharCode(bytes[j]);
        }
        const base64 = btoa(binary);

        const res = await fetch("/api/movies/chunk", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ movieId, chunkIndex: i, data: base64 }),
        });
        if (!res.ok) throw new Error("Chunk upload failed");

        setUploadProgress(Math.round(((i + 1) / totalChunks) * 90));
      }

      const finalizeRes = await fetch("/api/movies/finalize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          movieId,
          title: newTitle,
          cast: newCast || "",
          description: newDesc || "",
          totalChunks,
          fileType: file.type || "video/mp4",
        }),
      });
      if (!finalizeRes.ok) throw new Error("Finalize failed");

      setUploadProgress(100);
      await loadMovies();
      setNewTitle("");
      setNewCast("");
      setNewDesc("");
      if (videoFileRef.current) videoFileRef.current.value = "";
      alert("🎉 Filime yajyanywe mu bubiko neza!");
    } catch (err) {
      alert("Habaye ikosa mu guhuza filime. Gerageza nanone.");
    } finally {
      setIsUploading(false);
      setUploadProgress(null);
    }
  }

  async function handleDeleteMovie(movieId: string) {
    if (!confirm("Urareba neza ko ushaka gusiba iyi filime?")) return;
    await fetch(`/api/movies/${movieId}`, { method: "DELETE" });
    if (currentMovie?.id === movieId) setCurrentMovie(null);
    await loadMovies();
    alert("Filime yakuwemo burundu.");
  }

  async function handleAdUpload() {
    const file = adFileRef.current?.files?.[0];
    if (!file) {
      alert("Nyamuneka hitamo Ifoto y'icyapa (Image File) ubanze.");
      return;
    }

    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = "";
    for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
    const base64 = btoa(binary);

    await fetch("/api/ads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        position: adPosition,
        targetUrl: adUrl || "https://wa.me/250736111784",
        imageData: base64,
        imageType: file.type,
      }),
    });

    await loadAds();
    setAdUrl("");
    if (adFileRef.current) adFileRef.current.value = "";
    alert("🎉 Icyapa cyashyizweho neza kandi cyatangiye kugaragara!");
  }

  async function handleDeleteAd(position: string) {
    await fetch(`/api/ads/${position}`, { method: "DELETE" });
    await loadAds();
    alert("Icyapa cyakuwemo burundu.");
  }

  const screenMaxWidth = screenSize === "small" ? "500px" : screenSize === "large" ? "100%" : "850px";

  return (
    <>
      <style>{`
        :root {
          --bg-deep-black: #050508;
          --card-dark: #121225;
          --sky-blue: #00d2ff;
          --magic-purple: #8a2be2;
          --text-white: #ffffff;
          --ad-gold: #ffd700;
          --download-green: #25D366;
        }
        * { margin: 0; padding: 0; box-sizing: border-box; font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
        body { background: linear-gradient(180deg, #14092b 0%, #050508 40%) !important; background-attachment: fixed; color: #fff !important; overflow-x: hidden; min-height: 100vh; }
        .sf-magic-btn {
          position: relative; background: linear-gradient(45deg, var(--sky-blue), var(--magic-purple));
          color: white; border: none; padding: 14px 28px; font-weight: bold; font-size: 14px;
          border-radius: 50px; cursor: pointer; transition: all 0.4s ease-in-out;
          box-shadow: 0 0 15px rgba(0,210,255,0.4); text-transform: uppercase; letter-spacing: 1.5px;
          display: inline-flex; align-items: center; justify-content: center; gap: 10px; text-decoration: none;
        }
        .sf-magic-btn:hover { transform: scale(1.05) translateY(-2px); box-shadow: 0 0 30px var(--sky-blue), 0 0 60px var(--magic-purple); }
        .sf-magic-btn:disabled { opacity: 0.6; cursor: not-allowed; transform: none !important; }
        .sf-header {
          background: rgba(5,5,8,0.95); backdrop-filter: blur(15px); padding: 20px 5%;
          display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center;
          position: sticky; top: 0; z-index: 1000; border-bottom: 2px solid var(--magic-purple);
          box-shadow: 0 4px 20px rgba(138,43,226,0.3);
        }
        .sf-logo-box { display: flex; align-items: center; gap: 15px; text-decoration: none; }
        .sf-logo-sphere {
          width: 55px; height: 55px; background: radial-gradient(circle, var(--sky-blue), var(--magic-purple));
          border-radius: 50%; display: flex; align-items: center; justify-content: center;
          font-size: 28px; font-weight: 900; color: #fff; box-shadow: 0 0 20px var(--sky-blue);
        }
        .sf-logo-title {
          font-size: 32px; font-weight: 900; text-transform: uppercase;
          background: linear-gradient(to right, #ffffff, var(--sky-blue), var(--magic-purple));
          -webkit-background-clip: text; -webkit-text-fill-color: transparent;
        }
        .sf-search-wrap { position: relative; width: 100%; max-width: 400px; margin: 15px 0; }
        .sf-search-input {
          width: 100%; padding: 12px 20px 12px 20px; background: rgba(255,255,255,0.07);
          border: 2px solid var(--sky-blue); border-radius: 30px; color: white; font-size: 16px; outline: none; transition: all 0.3s;
        }
        .sf-search-input:focus { box-shadow: 0 0 15px var(--sky-blue); border-color: var(--magic-purple); }
        .sf-ad-slot {
          width: 100%; max-width: 850px; margin: 15px auto; background: #0b0b14;
          border: 1px dashed var(--ad-gold); border-radius: 10px; overflow: hidden; position: relative;
          display: flex; align-items: center; justify-content: center; min-height: 90px;
        }
        .sf-ad-link { display: block; width: 100%; height: 100%; text-decoration: none; }
        .sf-ad-img { width: 100%; max-height: 120px; object-fit: cover; display: block; }
        .sf-ad-badge {
          position: absolute; top: 5px; right: 5px; background: var(--ad-gold); color: #000;
          font-size: 10px; font-weight: 900; padding: 2px 6px; border-radius: 4px;
          text-transform: uppercase; z-index: 5;
        }
        .sf-ad-default { color: #555577; font-size: 14px; text-align: center; padding: 15px; line-height: 1.4; }
        .sf-ad-default a { color: var(--ad-gold); font-weight: bold; text-decoration: underline; }
        .sf-screen-ctrl {
          background: rgba(18,18,37,0.7); padding: 10px 20px; border-radius: 30px; margin-bottom: 15px;
          display: flex; align-items: center; justify-content: center; gap: 15px; border: 1px solid rgba(255,255,255,0.1);
        }
        .sf-screen-ctrl span { font-size: 13px; font-weight: bold; color: var(--sky-blue); text-transform: uppercase; }
        .sf-size-btn {
          background: rgba(255,255,255,0.1); border: 1px solid rgba(0,210,255,0.3); color: white;
          padding: 6px 14px; font-size: 12px; border-radius: 20px; cursor: pointer; font-weight: bold; transition: 0.2s;
        }
        .sf-size-btn:hover, .sf-size-btn.active { background: var(--sky-blue); color: #000; box-shadow: 0 0 10px var(--sky-blue); }
        .sf-theater { padding: 40px 5% 10px 5%; display: flex; flex-direction: column; align-items: center; }
        .sf-screen {
          width: 100%; aspect-ratio: 16/9; background: #000; border-radius: 16px;
          border: 4px solid var(--sky-blue); box-shadow: 0 0 40px rgba(0,210,255,0.4);
          overflow: hidden; position: relative; margin-bottom: 20px; transition: max-width 0.4s ease-in-out;
        }
        .sf-screen video { width: 100%; height: 100%; object-fit: contain; }
        .sf-placeholder {
          display: flex; flex-direction: column; align-items: center; justify-content: center;
          height: 100%; color: #555577; font-size: 18px; text-align: center; padding: 20px;
        }
        .sf-placeholder-icon { font-size: 60px; color: var(--magic-purple); margin-bottom: 15px; display: block; }
        .sf-now-playing { font-size: 26px; color: var(--sky-blue); text-shadow: 0 0 10px rgba(0,210,255,0.5); margin-bottom: 15px; font-weight: bold; }
        .sf-meta-box {
          width: 100%; max-width: 850px; background: var(--card-dark); border-radius: 12px; padding: 20px;
          margin-bottom: 15px; border: 1px solid rgba(138,43,226,0.3); box-shadow: 0 8px 25px rgba(0,0,0,0.5);
        }
        .sf-meta-title { font-size: 15px; color: var(--sky-blue); text-transform: uppercase; font-weight: bold; margin-bottom: 6px; display: flex; align-items: center; gap: 8px; }
        .sf-meta-text { font-size: 15px; color: #e0e0ff; line-height: 1.5; }
        .sf-catalog { padding: 20px 5% 60px 5%; }
        .sf-grid-header { font-size: 28px; border-left: 6px solid var(--magic-purple); padding-left: 15px; margin-bottom: 35px; text-transform: uppercase; color: white; }
        .sf-movies-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 35px; }
        .sf-movie-card {
          background: var(--card-dark); border-radius: 15px; overflow: hidden; border: 2px solid rgba(255,255,255,0.05);
          transition: all 0.4s cubic-bezier(0.165,0.84,0.44,1); cursor: pointer;
        }
        .sf-movie-card:hover { transform: translateY(-12px) scale(1.02); border-color: var(--sky-blue); box-shadow: 0 15px 35px rgba(0,210,255,0.3); }
        .sf-poster {
          height: 250px; background: linear-gradient(135deg, #180c30 0%, #080812 100%);
          display: flex; flex-direction: column; justify-content: center; align-items: center;
          padding: 20px; text-align: center; position: relative;
        }
        .sf-badge-new { position: absolute; top: 15px; left: 15px; background: var(--ad-gold); color: #000; padding: 5px 12px; font-weight: 900; border-radius: 6px; font-size: 11px; text-transform: uppercase; }
        .sf-poster-icon { font-size: 45px; color: var(--sky-blue); margin-bottom: 12px; display: block; }
        .sf-movie-name { font-size: 19px; font-weight: 800; line-height: 1.3; word-wrap: break-word; width: 100%; color: white; }
        .sf-card-body { padding: 15px; background: #0d0d1f; display: flex; flex-direction: column; gap: 10px; }
        .sf-play-hint { color: var(--sky-blue); font-weight: bold; font-size: 14px; }
        .sf-del-btn { background: #ff2a2a; color: white; border: none; padding: 8px; border-radius: 6px; cursor: pointer; font-size: 12px; font-weight: bold; width: 100%; }
        .sf-empty { text-align: center; padding: 40px; color: #666; grid-column: 1 / -1; }
        .sf-admin {
          background: radial-gradient(circle at top left, #170d33, var(--card-dark));
          margin: 40px 5%; padding: 40px; border-radius: 20px; border: 3px dashed var(--sky-blue);
        }
        .sf-admin-h { color: var(--sky-blue); font-size: 24px; margin-bottom: 25px; display: flex; align-items: center; gap: 12px; }
        .sf-admin-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px; margin-bottom: 40px; }
        .sf-input-card { display: flex; flex-direction: column; gap: 6px; }
        .sf-input-card label { font-size: 13px; color: #aaa; }
        .sf-input { background: rgba(0,0,0,0.4); border: 1px solid rgba(255,255,255,0.2); padding: 12px 14px; border-radius: 8px; color: white; outline: none; font-size: 14px; width: 100%; }
        .sf-file-box { background: rgba(0,0,0,0.5); border: 2px dashed var(--sky-blue); padding: 15px; border-radius: 8px; text-align: center; }
        .sf-progress-wrap { width: 100%; background: rgba(255,255,255,0.1); border-radius: 10px; height: 10px; overflow: hidden; }
        .sf-progress-bar { height: 100%; background: linear-gradient(90deg, var(--sky-blue), var(--magic-purple)); transition: width 0.3s; border-radius: 10px; }
        .sf-ad-mgr { background: rgba(0,0,0,0.3); border-radius: 10px; padding: 25px; border: 1px solid rgba(255,215,0,0.2); }
        .sf-ad-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 20px; margin-top: 15px; }
        .sf-ad-card { background: #090914; border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; overflow: hidden; padding: 10px; text-align: center; }
        .sf-footer { background: #04040a; border-top: 3px solid var(--magic-purple); padding: 60px 5% 30px 5%; margin-top: 80px; }
        .sf-footer-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 40px; }
        .sf-contact-row { display: flex; align-items: center; background: #0f0f24; padding: 15px 20px; border-radius: 12px; text-decoration: none; color: white; font-weight: bold; margin-top: 10px; }
        .sf-icon-box { width: 45px; height: 45px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 22px; margin-right: 15px; color: #fff; }
        @media (max-width: 768px) { .sf-header { flex-direction: column; gap: 15px; } }
      `}</style>

      <header className="sf-header">
        <a href="#" className="sf-logo-box">
          <div className="sf-logo-sphere">S</div>
          <div className="sf-logo-title">Sam Films</div>
        </a>
        <div className="sf-search-wrap">
          <input
            type="text"
            className="sf-search-input"
            placeholder="Search uploaded movies..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <a href="#adminZone" className="sf-magic-btn" style={{ padding: "10px 20px" }}>
          ☁️ Admin Console
        </a>
      </header>

      <section className="sf-theater">
        <div className="sf-now-playing">
          {currentMovie ? currentMovie.title : "No Movie Selected"}
        </div>

        <div className="sf-screen-ctrl">
          <span>📺 Screen Size:</span>
          <button className={`sf-size-btn ${screenSize === "small" ? "active" : ""}`} onClick={() => setScreenSize("small")}>Small</button>
          <button className={`sf-size-btn ${screenSize === "normal" ? "active" : ""}`} onClick={() => setScreenSize("normal")}>Normal</button>
          <button className={`sf-size-btn ${screenSize === "large" ? "active" : ""}`} onClick={() => setScreenSize("large")}>Theater Mode</button>
        </div>

        <div className="sf-screen" style={{ maxWidth: screenMaxWidth }}>
          {currentMovie ? (
            <video
              key={currentMovie.id}
              controls
              autoPlay
              style={{ width: "100%", height: "100%", objectFit: "contain" }}
            >
              <source src={`/api/videos/${currentMovie.id}`} type={currentMovie.fileType} />
              Your browser does not support the video tag.
            </video>
          ) : (
            <div className="sf-placeholder">
              <span className="sf-placeholder-icon">▶</span>
              <p>Click any movie poster below to start streaming instantly<br />or upload new movies in the Admin Panel.</p>
            </div>
          )}
        </div>

        {currentMovie && (
          <div className="sf-meta-box">
            <div className="sf-meta-title">ℹ️ Incamake ya Filime / Description</div>
            <div className="sf-meta-text">{currentMovie.description || "Nta ncamake yatanzwe."}</div>
            <div className="sf-meta-title" style={{ marginTop: 15 }}>👥 Abakinnyi b'imena / Cast</div>
            <div className="sf-meta-text">{currentMovie.cast || "Nta bakinnyi banditswe."}</div>
          </div>
        )}

        <div className="sf-ad-slot" style={{ maxWidth: screenMaxWidth }}>
          <div className="sf-ad-badge">Sponsor</div>
          {playerAd ? (
            <a href={playerAd.targetUrl} target="_blank" rel="noreferrer" className="sf-ad-link">
              <img src={`/api/ad-images/${playerAd.imageKey}`} className="sf-ad-img" alt="Sponsor" />
            </a>
          ) : (
            <div className="sf-ad-default">
              Ushaka kwamamaza ibikorwa byawe hano?{" "}
              <a href="https://wa.me/250736111784" target="_blank" rel="noreferrer">HANO utwandikire kuri WhatsApp</a> utangire twamaze!
            </div>
          )}
        </div>
      </section>

      <div className="sf-ad-slot" style={{ margin: "20px auto" }}>
        <div className="sf-ad-badge">Sponsor</div>
        {catalogAd ? (
          <a href={catalogAd.targetUrl} target="_blank" rel="noreferrer" className="sf-ad-link">
            <img src={`/api/ad-images/${catalogAd.imageKey}`} className="sf-ad-img" alt="Sponsor" />
          </a>
        ) : (
          <div className="sf-ad-default">
            🚀 <strong>Sam Advert Network Engine</strong>: Geza ibicuruzwa byawe kubakiriya basaga ibihumbi.<br />
            Duhamagare kuri <strong>+250 736 111 784</strong> niba ushaka umwanya.
          </div>
        )}
      </div>

      <section className="sf-catalog">
        <h2 className="sf-grid-header">🔥 Movie Database</h2>
        <div className="sf-movies-grid">
          {filteredMovies.length === 0 ? (
            <div className="sf-empty">
              <div style={{ fontSize: 40, color: "#333", marginBottom: 10 }}>📁</div>
              Nta filime ziri mu bubiko. Uzuza fomu y'Admin hano munsi!
            </div>
          ) : (
            filteredMovies.map((movie) => (
              <div
                key={movie.id}
                className="sf-movie-card"
                onClick={() => { setCurrentMovie(movie); window.scrollTo({ top: 0, behavior: "smooth" }); }}
              >
                <div className="sf-poster">
                  <div className="sf-badge-new">AGASOBANUYE</div>
                  <span className="sf-poster-icon">🎬</span>
                  <div className="sf-movie-name">{movie.title}</div>
                </div>
                <div className="sf-card-body">
                  <div className="sf-play-hint">▶ Reba Filime</div>
                  <button
                    className="sf-del-btn"
                    onClick={(e) => { e.stopPropagation(); handleDeleteMovie(movie.id); }}
                  >
                    🗑️ Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="sf-admin" id="adminZone">
        <h2 className="sf-admin-h">🗄️ 1. Upload New Movie</h2>
        <div className="sf-admin-grid">
          <div className="sf-input-card">
            <label>Movie Title</label>
            <input type="text" className="sf-input" placeholder="e.g., Bloodshot Agasobanuye" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
          </div>
          <div className="sf-input-card">
            <label>Abakinnyi b'imena (Cast)</label>
            <input type="text" className="sf-input" placeholder="Vin Diesel, Eiza González" value={newCast} onChange={(e) => setNewCast(e.target.value)} />
          </div>
          <div className="sf-input-card">
            <label>Incamake / Description</label>
            <input type="text" className="sf-input" placeholder="Hano Ray Garrison aba ari umusirikare..." value={newDesc} onChange={(e) => setNewDesc(e.target.value)} />
          </div>
          <div className="sf-input-card">
            <label>Select Video File</label>
            <div className="sf-file-box">
              <input type="file" accept="video/*" ref={videoFileRef} style={{ cursor: "pointer", width: "100%" }} />
            </div>
          </div>
          <div className="sf-input-card" style={{ justifyContent: "flex-end", gridColumn: "1 / -1", alignItems: "flex-end" }}>
            {uploadProgress !== null && (
              <div style={{ width: "100%", marginBottom: 10 }}>
                <div style={{ fontSize: 13, color: "#aaa", marginBottom: 4 }}>Uploading... {uploadProgress}%</div>
                <div className="sf-progress-wrap">
                  <div className="sf-progress-bar" style={{ width: `${uploadProgress}%` }} />
                </div>
              </div>
            )}
            <button className="sf-magic-btn" onClick={handleMovieUpload} disabled={isUploading}>
              {isUploading ? "⏳ Uploading..." : "➕ Save Movie"}
            </button>
          </div>
        </div>

        <hr style={{ border: "1px solid rgba(255,255,255,0.05)", margin: "40px 0" }} />

        <h2 className="sf-admin-h" style={{ color: "var(--ad-gold)" }}>📣 2. Sam Ad Manager Portal</h2>
        <p style={{ color: "#aaa", fontSize: 14, marginBottom: 20 }}>
          Shyiraho icyapa cy'uwamamaza (Banner Image) hanyuma ushyiremo na Link ye ya WhatsApp cyangwa urubuga rwe.
        </p>

        <div className="sf-admin-grid" style={{ marginBottom: 30 }}>
          <div className="sf-input-card">
            <label>Aho Icyapa Kijya (Position)</label>
            <select className="sf-input" style={{ background: "#000" }} value={adPosition} onChange={(e) => setAdPosition(e.target.value)}>
              <option value="player">Munsi ya Video Player (Slot 1)</option>
              <option value="catalog">Hejuru ya Catalog Grid (Slot 2)</option>
            </select>
          </div>
          <div className="sf-input-card">
            <label>Target Link (WhatsApp or Website URL)</label>
            <input type="url" className="sf-input" placeholder="https://wa.me/250736111784" value={adUrl} onChange={(e) => setAdUrl(e.target.value)} />
          </div>
          <div className="sf-input-card">
            <label>Select Ad Banner (Image)</label>
            <div className="sf-file-box" style={{ borderColor: "var(--ad-gold)" }}>
              <input type="file" accept="image/*" ref={adFileRef} style={{ cursor: "pointer", width: "100%" }} />
            </div>
          </div>
          <div className="sf-input-card" style={{ justifyContent: "flex-end" }}>
            <button
              className="sf-magic-btn"
              style={{ background: "linear-gradient(45deg, var(--ad-gold), var(--magic-purple))", color: "#000" }}
              onClick={handleAdUpload}
            >
              📢 Inject Active Ad
            </button>
          </div>
        </div>

        <div className="sf-ad-mgr">
          <h3 style={{ fontSize: 16, color: "#fff", marginBottom: 10 }}>Ibyapa Birimo Kwamamaza Gusa (Active Ads)</h3>
          <div className="sf-ad-grid">
            {!playerAd && !catalogAd ? (
              <div className="sf-empty" style={{ padding: 10, fontSize: 13 }}>Nta cyapa cyamamaza kiri ku rubuga ahasigaye.</div>
            ) : (
              ([playerAd, catalogAd].filter(Boolean) as Ad[]).map((ad) => (
                <div key={ad.position} className="sf-ad-card">
                  <div style={{ fontSize: 12, fontWeight: "bold", color: "var(--ad-gold)", marginBottom: 5, textTransform: "uppercase" }}>Slot: {ad.position}</div>
                  <img src={`/api/ad-images/${ad.imageKey}`} style={{ width: "100%", height: 50, objectFit: "cover", borderRadius: 4, marginBottom: 8 }} alt="Ad preview" />
                  <button className="sf-del-btn" style={{ padding: 4 }} onClick={() => handleDeleteAd(ad.position)}>🗑️ Siba Icyapa</button>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      <footer className="sf-footer">
        <div className="sf-footer-grid">
          <div>
            <h2 style={{ color: "white" }}>SAM FILMS</h2>
            <p style={{ color: "#aaa", marginTop: 10, lineHeight: 1.6 }}>
              The premium destination for translations and blockbuster action. Experience high-definition graphical performance with hyper-fast media streaming infrastructure.
            </p>
          </div>
          <div>
            <h3 style={{ color: "white" }}>Contact Dashboard</h3>
            <a href="tel:+250736111784" className="sf-contact-row">
              <div className="sf-icon-box" style={{ background: "#00a8ff" }}>📞</div>
              <div>+250 736 111 784</div>
            </a>
            <a href="https://wa.me/250736111784" target="_blank" rel="noreferrer" className="sf-contact-row">
              <div className="sf-icon-box" style={{ background: "#25D366" }}>💬</div>
              <div>+250 736 111 784</div>
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
