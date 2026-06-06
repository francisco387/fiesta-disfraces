// ─────────────────────────────────────────────────────────────────────────────
//  App.jsx  —  Fiesta de Disfraces · Votación en tiempo real
// ─────────────────────────────────────────────────────────────────────────────
import { useState, useRef, useEffect } from "react";
import { db, dbRef, set, push, onValue } from "./firebase";

// ─── Constantes ───────────────────────────────────────────────────────────────
const ADMIN_PASSWORD = "admin1234"; // 👈 cambiá esto
const EMOJIS = ["🍺","🥂","🍾","🎉","🎊","🥃","🍻","🎶","🕺","💃","🎭","🤡","👑","🔥","⚡"];
const rnd = (arr) => arr[Math.floor(Math.random() * arr.length)];

// ─── Bubbles ──────────────────────────────────────────────────────────────────
function Bubbles() {
  const items = useRef(Array.from({ length: 18 }, () => ({
    left: Math.random() * 100,
    size: 10 + Math.random() * 22,
    dur:  6  + Math.random() * 8,
    delay: Math.random() * 8,
    emoji: rnd(EMOJIS),
  }))).current;
  return (
    <div style={{ position:"fixed", inset:0, pointerEvents:"none", zIndex:0, overflow:"hidden" }}>
      {items.map((b, i) => (
        <div key={i} style={{
          position:"absolute", bottom:"-60px", left:`${b.left}%`,
          fontSize: b.size,
          animation: `rise ${b.dur}s ease-in infinite`,
          animationDelay: `${b.delay}s`,
          opacity: .45,
        }}>{b.emoji}</div>
      ))}
    </div>
  );
}

// ─── Toast ────────────────────────────────────────────────────────────────────
function Toast({ msg, type, onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 2800); return () => clearTimeout(t); }, [onDone]);
  const c = type === "error"
    ? { bg:"#2a0808", border:"#ff4444", text:"#ff8888" }
    : { bg:"#0d1f0d", border:"#44ff88", text:"#88ffaa" };
  return (
    <div style={{
      position:"fixed", top:20, left:"50%", transform:"translateX(-50%)",
      background:c.bg, border:`1.5px solid ${c.border}`, color:c.text,
      padding:"11px 22px", borderRadius:14,
      fontFamily:"'Bebas Neue',cursive", fontSize:16, letterSpacing:".12em",
      zIndex:9999, animation:"popUp .25s ease", boxShadow:`0 4px 32px ${c.border}44`,
      whiteSpace:"nowrap",
    }}>{msg}</div>
  );
}

// ─── Winner Overlay ───────────────────────────────────────────────────────────
function WinnerOverlay({ winner, onClose }) {
  return (
    <div style={{
      position:"fixed", inset:0, zIndex:8000,
      background:"rgba(10,7,20,.95)",
      display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center",
      animation:"fadeUp .5s ease",
    }}>
      {/* confetti rain */}
      {Array.from({ length: 40 }).map((_, i) => (
        <div key={i} style={{
          position:"absolute",
          left: `${Math.random()*100}%`,
          top: "-30px",
          fontSize: 16 + Math.random()*16,
          animation: `confettiFall ${2+Math.random()*3}s ease forwards`,
          animationDelay: `${Math.random()*2}s`,
          pointerEvents:"none",
        }}>{rnd(["🎉","⭐","🔥","💛","🏆","🎊","👑"])}</div>
      ))}

      <div style={{ textAlign:"center", zIndex:1, padding:32 }}>
        <div style={{ fontSize:18, fontFamily:"'Bebas Neue',cursive", letterSpacing:".3em", color:"#ff6b2b", marginBottom:8 }}>
          🏆 EL GANADOR ES 🏆
        </div>
        {winner.photo && (
          <div style={{
            width:160, height:160, borderRadius:"50%", overflow:"hidden",
            border:"5px solid #ffcc00", margin:"0 auto 20px",
            boxShadow:"0 0 60px #ffcc0088",
          }}>
            <img src={winner.photo} alt={winner.name} style={{ width:"100%", height:"100%", objectFit:"cover" }} />
          </div>
        )}
        <div style={{
          fontFamily:"'Bebas Neue',cursive", fontSize:"clamp(36px,10vw,72px)",
          letterSpacing:".06em",
          background:"linear-gradient(135deg,#ffcc00,#ff6b2b)",
          WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent",
          filter:"drop-shadow(0 0 24px #ffcc0088)",
        }}>{winner.name}</div>
        <div style={{ color:"#9060c0", fontFamily:"'Bebas Neue',cursive", letterSpacing:".15em", fontSize:20, marginTop:4 }}>
          🎭 {winner.costume}
        </div>
        <div style={{ color:"#ffcc00", fontFamily:"'Bebas Neue',cursive", fontSize:28, marginTop:16 }}>
          {winner.votes} VOTOS
        </div>
        <button onClick={onClose} style={{
          marginTop:28, background:"transparent", border:"1.5px solid #3a1f5a",
          color:"#5a3a7a", fontFamily:"'Bebas Neue',cursive", fontSize:15,
          letterSpacing:".12em", padding:"10px 24px", borderRadius:12, cursor:"pointer",
        }}>CERRAR</button>
      </div>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  // Firebase data
  const [participants, setParticipants] = useState({});
  const [votes, setVotes]               = useState({});
  const [announcement, setAnnouncement] = useState(null); // {winnerId} | null
  const [fbLoading, setFbLoading]       = useState(true);

  // UI state
  const [view, setView]     = useState("home");   // home|register|gallery|results|admin
  const [me, setMe]         = useState(null);     // {id, name}
  const [toast, setToast]   = useState(null);
  const [showWinner, setShowWinner] = useState(false);

  // Register form
  const [rName, setRName]       = useState("");
  const [rPhone, setRPhone]     = useState("");
  const [rCostume, setRCostume] = useState("");
  const [rPhoto, setRPhoto]     = useState(null);
  const [rPreview, setRPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef();

  // Login / Admin
  const [lName, setLName]       = useState("");
  const [adminPass, setAdminPass] = useState("");
  const [isAdmin, setIsAdmin]   = useState(false);
  const [adminView, setAdminView] = useState("home"); // home|register|gallery|results|admin

  const notify = (msg, type = "ok") => setToast({ msg, type });

  // ── Firebase listeners ────────────────────────────────────────────────────
  useEffect(() => {
    const unsub1 = onValue(dbRef("participants"), snap => {
      setParticipants(snap.val() || {});
      setFbLoading(false);
    });
    const unsub2 = onValue(dbRef("votes"), snap => {
      setVotes(snap.val() || {});
    });
    const unsub3 = onValue(dbRef("announcement"), snap => {
      const val = snap.val();
      setAnnouncement(val);
      if (val?.winnerId) setShowWinner(true);
    });
    return () => { unsub1(); unsub2(); unsub3(); };
  }, []);

  // ── Computed ─────────────────────────────────────────────────────────────
  const participantList = Object.entries(participants).map(([id, p]) => ({ id, ...p }));
  const ranked = [...participantList]
    .map(p => ({ ...p, votes: Object.values(votes).filter(v => v === p.id).length }))
    .sort((a, b) => b.votes - a.votes);
  const totalVotes = Object.keys(votes).length;
  const myVote = me ? votes[me.id] : null;

  // ── Register ──────────────────────────────────────────────────────────────
  async function handleRegister() {
    if (!rName.trim())   return notify("Escribe tu nombre 😤", "error");
    // Normalize phone: keep only digits
    const phone = rPhone.replace(/\D/g, "");
    if (phone.length < 7)  return notify("Teléfono inválido 📱", "error");
    if (!rCostume.trim()) return notify("¿Y el disfraz? 🤔", "error");
    if (!rPhoto)         return notify("¡Sube tu foto! 📸", "error");

    const nameTaken = participantList.find(
      p => p.name.toLowerCase() === rName.trim().toLowerCase()
    );
    if (nameTaken) return notify("Ese nombre ya está registrado", "error");

    const phoneTaken = participantList.find(p => p.phone === phone);
    if (phoneTaken) return notify("Ese teléfono ya está registrado 🚫", "error");

    setUploading(true);
    try {
      // Guardar participante con foto base64 directo en Realtime Database
      const newRef = push(dbRef("participants"));
      const id = newRef.key;
      await set(newRef, {
        name:    rName.trim(),
        phone:   phone,
        costume: rCostume.trim(),
        photo:   rPhoto,
        ts:      Date.now(),
      });

      setMe({ id, name: rName.trim() });
      // Save session in localStorage so refresh doesn't log them out
      localStorage.setItem("costume_me", JSON.stringify({ id, name: rName.trim() }));
      setRName(""); setRPhone(""); setRCostume(""); setRPhoto(null); setRPreview(null);
      notify("¡Registrado! 🎉 Ahora vota");
      setView("gallery");
    } catch (e) {
      console.error(e);
      notify("Error al subir foto 😓", "error");
    } finally {
      setUploading(false);
    }
  }

  // ── Login ─────────────────────────────────────────────────────────────────
  function handleLogin() {
    const phoneNorm = lName.replace(/\D/g, "");
    const found = participantList.find(
      p => p.name.toLowerCase() === lName.trim().toLowerCase()
        || (phoneNorm.length >= 7 && p.phone === phoneNorm)
    );
    if (!found) return notify("No te encontré 🤷", "error");
    setMe({ id: found.id, name: found.name });
    localStorage.setItem("costume_me", JSON.stringify({ id: found.id, name: found.name }));
    setLName("");
    notify(`¡Bienvenid@ ${found.name}! 🥂`);
    setView("gallery");
  }

  // Restore session from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem("costume_me");
      if (saved) setMe(JSON.parse(saved));
    } catch {}
  }, []);

  // ── Vote ──────────────────────────────────────────────────────────────────
  async function handleVote(targetId) {
    if (!me)           return notify("Regístrate primero", "error");
    if (targetId === me.id) return notify("No te votes a ti mismo 😂", "error");
    if (votes[me.id])  return notify("Ya votaste ✓", "error");
    await set(dbRef(`votes/${me.id}`), targetId);
    notify("🗳 ¡Voto registrado!");
  }

  // ── Admin ─────────────────────────────────────────────────────────────────
  function handleAdminLogin() {
    if (adminPass === ADMIN_PASSWORD) {
      setIsAdmin(true);
      setView("admin");
      notify("Acceso admin 🔐");
    } else {
      notify("Contraseña incorrecta", "error");
    }
    setAdminPass("");
  }

  async function announceWinner(winnerId) {
    await set(dbRef("announcement"), { winnerId, ts: Date.now() });
    notify("🏆 ¡Ganador anunciado a todos!");
  }

  async function clearAnnouncement() {
    await set(dbRef("announcement"), null);
    setShowWinner(false);
  }

  async function removeParticipant(id) {
    if (!window.confirm("¿Eliminar este participante?")) return;
    await set(dbRef(`participants/${id}`), null);
    // remove their vote too
    await set(dbRef(`votes/${id}`), null);
    // remove votes FOR them
    for (const [voterId, targetId] of Object.entries(votes)) {
      if (targetId === id) await set(dbRef(`votes/${voterId}`), null);
    }
    notify("Participante eliminado");
  }

  async function resetAll() {
    if (!window.confirm("¿Resetear TODO? Se borran participantes, votos y anuncios.")) return;
    await set(dbRef("participants"), null);
    await set(dbRef("votes"), null);
    await set(dbRef("announcement"), null);
    setMe(null);
    localStorage.removeItem("costume_me");
    setShowWinner(false);
    notify("Todo reseteado 🔄");
  }

  // ── Photo handler ─────────────────────────────────────────────────────────
  function handlePhoto(e) {
    const f = e.target.files[0];
    if (!f) return;
    // Resize to max 800px before uploading
    const img = new Image();
    const url = URL.createObjectURL(f);
    img.onload = () => {
      const MAX = 800;
      let { width, height } = img;
      if (width > MAX || height > MAX) {
        if (width > height) { height = Math.round(height * MAX / width); width = MAX; }
        else                { width  = Math.round(width  * MAX / height); height = MAX; }
      }
      const canvas = document.createElement("canvas");
      canvas.width = width; canvas.height = height;
      canvas.getContext("2d").drawImage(img, 0, 0, width, height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.75);
      setRPhoto(dataUrl);
      setRPreview(dataUrl);
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }

  // ─── Winner data ──────────────────────────────────────────────────────────
  const winnerData = announcement?.winnerId
    ? ranked.find(p => p.id === announcement.winnerId)
    : null;

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Barlow:wght@300;400;600;700&display=swap');
        *, *::before, *::after { box-sizing:border-box; margin:0; padding:0; }
        html { scroll-behavior:smooth; }
        body { background:#0e0b14; color:#f0e8d0; font-family:'Barlow',sans-serif; min-height:100vh; }

        @keyframes rise { 0%{transform:translateY(0) scale(1);opacity:.5} 80%{opacity:.3} 100%{transform:translateY(-110vh) scale(.4);opacity:0} }
        @keyframes popUp { from{transform:translateX(-50%) scale(.8);opacity:0} to{transform:translateX(-50%) scale(1);opacity:1} }
        @keyframes fadeUp { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:none} }
        @keyframes confettiFall { 0%{transform:translateY(-30px) rotate(0deg);opacity:1} 100%{transform:translateY(110vh) rotate(720deg);opacity:0} }
        @keyframes pulse { 0%,100%{box-shadow:0 0 0 0 #ff6b2b55} 50%{box-shadow:0 0 0 14px #ff6b2b00} }
        @keyframes neonFlicker { 0%,19%,21%,63%,65%,100%{opacity:1} 20%,64%{opacity:.4} }
        @keyframes spin { to{transform:rotate(360deg)} }

        ::-webkit-scrollbar{width:6px} ::-webkit-scrollbar-track{background:#0e0b14} ::-webkit-scrollbar-thumb{background:#3a1f5a;border-radius:3px}

        .card { background:linear-gradient(145deg,#1a1226,#110d1e); border:1px solid #2e1d4a; border-radius:18px; }
        .card:hover { border-color:#ff6b2b55; transition:border-color .2s; }

        .nav-item { background:none; border:none; cursor:pointer; font-family:'Bebas Neue',cursive; font-size:18px; letter-spacing:.12em; color:#5a3a7a; padding:10px 18px; border-radius:10px; transition:all .2s; position:relative; }
        .nav-item:hover,.nav-item.on { color:#ff6b2b; }
        .nav-item.on::after { content:''; position:absolute; bottom:4px; left:50%; transform:translateX(-50%); width:20px; height:3px; background:#ff6b2b; border-radius:2px; }

        .inp { background:#0e0b14; border:1.5px solid #2e1d4a; border-radius:12px; color:#f0e8d0; font-family:'Barlow',sans-serif; font-size:16px; padding:12px 16px; width:100%; outline:none; transition:border-color .2s; }
        .inp:focus { border-color:#ff6b2b; box-shadow:0 0 0 3px #ff6b2b20; }
        .inp::placeholder { color:#3a2a5a; }

        .btn-fire { border:none; cursor:pointer; font-family:'Bebas Neue',cursive; font-size:18px; letter-spacing:.14em; background:linear-gradient(135deg,#ff3d00,#ff8c00); color:#fff; border-radius:14px; padding:13px 32px; transition:all .2s; box-shadow:0 4px 20px #ff6b2b50; }
        .btn-fire:hover { transform:translateY(-3px); box-shadow:0 8px 32px #ff6b2b80; }
        .btn-fire:disabled { opacity:.5; cursor:not-allowed; transform:none; }

        .btn-outline { border:1.5px solid #3a1f5a; cursor:pointer; font-family:'Bebas Neue',cursive; font-size:17px; letter-spacing:.12em; background:transparent; color:#9060c0; border-radius:14px; padding:12px 28px; transition:all .2s; }
        .btn-outline:hover { border-color:#ff6b2b; color:#ff6b2b; }

        .vote-btn { border:none; cursor:pointer; font-family:'Bebas Neue',cursive; font-size:15px; letter-spacing:.12em; background:linear-gradient(135deg,#7c1fff,#ff3d00); color:#fff; border-radius:10px; padding:9px 20px; transition:all .2s; box-shadow:0 2px 12px #7c1fff40; }
        .vote-btn:hover { transform:scale(1.05); box-shadow:0 4px 20px #ff3d0060; }

        .voted-badge { font-family:'Bebas Neue',cursive; font-size:14px; letter-spacing:.1em; color:#ff6b2b; background:#ff6b2b18; border:1px solid #ff6b2b44; border-radius:10px; padding:8px 16px; }

        .rank-bar { height:8px; border-radius:4px; background:linear-gradient(90deg,#7c1fff,#ff6b2b,#ffcc00); transition:width 1.2s cubic-bezier(.4,0,.2,1); }

        .admin-card { background:linear-gradient(145deg,#0d0a18,#120e22); border:1px solid #ff6b2b33; border-radius:14px; }

        .spinner { width:24px; height:24px; border:3px solid #ff6b2b33; border-top-color:#ff6b2b; border-radius:50%; animation:spin .7s linear infinite; display:inline-block; }
      `}</style>

      <Bubbles />
      {toast && <Toast msg={toast.msg} type={toast.type} onDone={() => setToast(null)} />}
      {showWinner && winnerData && (
        <WinnerOverlay winner={winnerData} onClose={() => setShowWinner(false)} />
      )}

      <div style={{ maxWidth:920, margin:"0 auto", padding:"20px 16px", position:"relative", zIndex:1 }}>

        {/* ── HEADER ── */}
        <header style={{ textAlign:"center", padding:"28px 0 20px", animation:"fadeUp .6s ease" }}>
          <div style={{ fontSize:48, marginBottom:6, animation:"neonFlicker 4s infinite 2s" }}>🎭</div>
          <h1 style={{
            fontFamily:"'Bebas Neue',cursive", fontSize:"clamp(34px,9vw,70px)",
            letterSpacing:".06em", lineHeight:1,
            background:"linear-gradient(135deg,#ff3d00 0%,#ffcc00 50%,#ff3d00 100%)",
            WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent",
            filter:"drop-shadow(0 0 20px #ff6b2b55)",
          }}>MEJOR DISFRAZ</h1>
          <p style={{ color:"#5a3a7a", fontFamily:"'Bebas Neue',cursive", letterSpacing:".2em", fontSize:13, marginTop:4 }}>
            FIESTA · VOTACIÓN EN TIEMPO REAL
          </p>
          {/* live counters */}
          <div style={{ display:"flex", justifyContent:"center", gap:32, marginTop:18 }}>
            {[
              { n: participantList.length, label:"EN LA FIESTA", color:"#ff6b2b" },
              { n: totalVotes, label:"VOTOS", color:"#ffcc00" },
              { n: participantList.length - totalVotes, label:"SIN VOTAR", color:"#7c1fff" },
            ].map(({ n, label, color }) => (
              <div key={label} style={{ textAlign:"center" }}>
                <div style={{ fontFamily:"'Bebas Neue',cursive", fontSize:30, color, lineHeight:1 }}>{n}</div>
                <div style={{ fontSize:10, color:"#4a2a6a", letterSpacing:".15em" }}>{label}</div>
              </div>
            ))}
          </div>
        </header>

        {/* ── NAV ── */}
        <nav style={{ display:"flex", justifyContent:"center", gap:4, marginBottom:24, flexWrap:"wrap" }}>
          {[
            { v:"home",    label:"INICIO" },
            { v:"register",label:"ÚNETE"  },
            { v:"gallery", label:"GALERÍA"},
            { v:"results", label:"RANKING"},
            { v:"admin",   label:"🔐 ADMIN"},
          ].map(({ v, label }) => (
            <button key={v} className={`nav-item ${view===v?"on":""}`} onClick={() => setView(v)}>
              {label}
            </button>
          ))}
        </nav>

        {fbLoading && (
          <div style={{ textAlign:"center", padding:60, color:"#5a3a7a" }}>
            <div className="spinner" style={{ margin:"0 auto 16px" }} />
            <div style={{ fontFamily:"'Bebas Neue',cursive", letterSpacing:".1em" }}>CARGANDO...</div>
          </div>
        )}

        {!fbLoading && <>

        {/* ══════════════════════ HOME ══════════════════════════════════════ */}
        {view==="home" && (
          <div style={{ animation:"fadeUp .4s ease" }}>
            <div className="card" style={{ padding:"36px 32px", maxWidth:520, margin:"0 auto", textAlign:"center" }}>
              <h2 style={{ fontFamily:"'Bebas Neue',cursive", fontSize:28, color:"#ff6b2b", letterSpacing:".1em", marginBottom:16 }}>
                ¿CÓMO FUNCIONA?
              </h2>
              {[
                ["📸","Regístrate con tu nombre, disfraz y una foto"],
                ["🗳","Vota al disfraz que más te guste"],
                ["🏆","El admin anuncia al ganador en vivo"],
                ["⚠️","Solo un voto por persona — en tiempo real"],
              ].map(([icon, text]) => (
                <div key={text} style={{ display:"flex", alignItems:"center", gap:14, padding:"11px 0", borderBottom:"1px solid #1e1030" }}>
                  <span style={{ fontSize:24, flexShrink:0 }}>{icon}</span>
                  <span style={{ color:"#c0a0e0", fontSize:16, textAlign:"left" }}>{text}</span>
                </div>
              ))}
              <div style={{ display:"flex", gap:12, justifyContent:"center", marginTop:24, flexWrap:"wrap" }}>
                <button className="btn-fire" onClick={() => setView("register")}>UNIRME A LA FIESTA</button>
                <button className="btn-outline" onClick={() => setView("gallery")}>VER DISFRACES</button>
              </div>
            </div>

            {/* quick login */}
            <div className="card" style={{ padding:"24px 28px", maxWidth:520, margin:"20px auto 0" }}>
              <p style={{ color:"#5a3a7a", fontFamily:"'Bebas Neue',cursive", letterSpacing:".1em", marginBottom:12, fontSize:14 }}>
                YA ESTÁS REGISTRAD@ · ENTRA CON TU NOMBRE O TELÉFONO
              </p>
              <div style={{ display:"flex", gap:10 }}>
                <input className="inp" placeholder="Nombre o nro de teléfono..." value={lName}
                  onChange={e => setLName(e.target.value)}
                  onKeyDown={e => e.key==="Enter" && handleLogin()} />
                <button className="btn-fire" style={{ whiteSpace:"nowrap", padding:"12px 20px", fontSize:16 }} onClick={handleLogin}>
                  ENTRAR
                </button>
              </div>
              {me && (
                <p style={{ color:"#ff6b2b", fontFamily:"'Bebas Neue',cursive", letterSpacing:".1em", marginTop:10, fontSize:14 }}>
                  🔥 SESIÓN: {me.name}
                </p>
              )}
            </div>
          </div>
        )}

        {/* ══════════════════════ REGISTER ══════════════════════════════════ */}
        {view==="register" && (
          <div className="card" style={{ padding:"36px 32px", maxWidth:480, margin:"0 auto", animation:"fadeUp .4s ease" }}>
            <h2 style={{ fontFamily:"'Bebas Neue',cursive", fontSize:30, color:"#ff6b2b", letterSpacing:".1em", marginBottom:24, textAlign:"center" }}>
              ÚNETE A LA FIESTA 🎊
            </h2>
            <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
              <div>
                <div style={{ fontFamily:"'Bebas Neue',cursive", letterSpacing:".1em", color:"#5a3a7a", fontSize:13, marginBottom:6 }}>TU NOMBRE</div>
                <input className="inp" placeholder="¿Cómo te llamas?" value={rName} onChange={e => setRName(e.target.value)} />
              </div>
              <div>
                <div style={{ fontFamily:"'Bebas Neue',cursive", letterSpacing:".1em", color:"#5a3a7a", fontSize:13, marginBottom:6 }}>
                  📱 NÚMERO DE TELÉFONO
                  <span style={{ color:"#3a2a5a", fontSize:11, marginLeft:8, letterSpacing:".05em", fontFamily:"'Barlow',sans-serif", fontWeight:400 }}>
                    (evita votos duplicados)
                  </span>
                </div>
                <input
                  className="inp"
                  placeholder="Ej: 11 2345 6789"
                  value={rPhone}
                  onChange={e => setRPhone(e.target.value)}
                  type="tel"
                  inputMode="numeric"
                />
              </div>
              <div>
                <div style={{ fontFamily:"'Bebas Neue',cursive", letterSpacing:".1em", color:"#5a3a7a", fontSize:13, marginBottom:6 }}>TU DISFRAZ</div>
                <input className="inp" placeholder="Ej: El Joker, Moana, Shrek..." value={rCostume} onChange={e => setRCostume(e.target.value)} />
              </div>
              <div>
                <div style={{ fontFamily:"'Bebas Neue',cursive", letterSpacing:".1em", color:"#5a3a7a", fontSize:13, marginBottom:6 }}>FOTO DE TU DISFRAZ</div>
                <div
                  onClick={() => !uploading && fileRef.current?.click()}
                  style={{
                    border:"2px dashed #2e1d4a", borderRadius:14, padding:20,
                    textAlign:"center", cursor:"pointer",
                    background: rPreview ? "#0a0612" : "#0e0b14",
                    minHeight:130, display:"flex", alignItems:"center", justifyContent:"center",
                    transition:"border-color .2s",
                  }}
                  onMouseOver={e => e.currentTarget.style.borderColor="#ff6b2b"}
                  onMouseOut={e  => e.currentTarget.style.borderColor="#2e1d4a"}
                >
                  {rPreview
                    ? <img src={rPreview} alt="preview" style={{ maxHeight:180, borderRadius:8, maxWidth:"100%" }} />
                    : <div><div style={{ fontSize:40, marginBottom:6 }}>📸</div><div style={{ color:"#3a2a5a", fontSize:14 }}>Toca para subir foto</div></div>
                  }
                </div>
                <input ref={fileRef} type="file" accept="image/*" style={{ display:"none" }} onChange={handlePhoto} />
              </div>
              <button className="btn-fire" style={{ marginTop:4, width:"100%", fontSize:20 }}
                onClick={handleRegister} disabled={uploading}>
                {uploading ? <><span className="spinner" style={{ width:18, height:18, marginRight:8 }} />SUBIENDO...</> : "REGISTRARME Y VOTAR 🔥"}
              </button>
            </div>
          </div>
        )}

        {/* ══════════════════════ GALLERY ═══════════════════════════════════ */}
        {view==="gallery" && (
          <div style={{ animation:"fadeUp .4s ease" }}>
            {me ? (
              <div style={{
                textAlign:"center", marginBottom:24, padding:"11px 20px",
                background: myVote ? "#0d1f0d" : "#1a0a0a",
                border:`1px solid ${myVote?"#44ff8860":"#ff6b2b60"}`,
                borderRadius:12, maxWidth:420, margin:"0 auto 24px",
                fontFamily:"'Bebas Neue',cursive", letterSpacing:".1em", fontSize:15,
                color: myVote ? "#88ffaa" : "#ff8888",
              }}>
                {myVote ? "✅ YA VOTASTE — GRACIAS" : `🗳 VOTA AL MEJOR, ${me.name.toUpperCase()}`}
              </div>
            ) : (
              <div style={{
                textAlign:"center", marginBottom:24, padding:"11px 20px",
                background:"#0e0818", border:"1px solid #3a1f5a60", borderRadius:12,
                maxWidth:420, margin:"0 auto 24px",
                fontFamily:"'Bebas Neue',cursive", letterSpacing:".1em", fontSize:14, color:"#5a3a7a",
              }}>
                👤 <span onClick={() => setView("home")} style={{ color:"#ff6b2b", cursor:"pointer" }}>REGÍSTRATE</span> PARA PODER VOTAR
              </div>
            )}

            {participantList.length === 0 ? (
              <div style={{ textAlign:"center", padding:60, color:"#2e1d4a" }}>
                <div style={{ fontSize:48, marginBottom:12 }}>🎭</div>
                <p style={{ fontFamily:"'Bebas Neue',cursive", letterSpacing:".1em", fontSize:20 }}>AÚN NO HAY NADIE</p>
                <button className="btn-fire" style={{ marginTop:20 }} onClick={() => setView("register")}>SER EL PRIMERO</button>
              </div>
            ) : (
              <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(210px,1fr))", gap:16 }}>
                {participantList.map((p, i) => {
                  const isMe = me?.id === p.id;
                  const myVoteHere = myVote === p.id;
                  return (
                    <div key={p.id} className="card" style={{
                      padding:18, textAlign:"center",
                      animation:`fadeUp .4s ease ${i*.06}s both`,
                      border: myVoteHere ? "1.5px solid #ff6b2b" : undefined,
                      boxShadow: myVoteHere ? "0 0 30px #ff6b2b30" : undefined,
                    }}>
                      <div style={{ position:"relative", display:"inline-block", marginBottom:12 }}>
                        <div style={{
                          width:96, height:96, borderRadius:"50%", overflow:"hidden",
                          border:`3px solid ${myVoteHere?"#ff6b2b":isMe?"#ffcc00":"#2e1d4a"}`,
                          margin:"0 auto",
                          boxShadow: myVoteHere?"0 0 18px #ff6b2b66":undefined,
                        }}>
                          {p.photo
                            ? <img src={p.photo} alt={p.name} style={{ width:"100%", height:"100%", objectFit:"cover" }} />
                            : <div style={{ width:"100%", height:"100%", background:"#1a1226", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"'Bebas Neue',cursive", fontSize:30, color:"#5a3a7a" }}>{p.name[0].toUpperCase()}</div>
                          }
                        </div>
                        {isMe && <div style={{ position:"absolute", bottom:2, right:2, background:"#ffcc00", borderRadius:"50%", width:22, height:22, display:"flex", alignItems:"center", justifyContent:"center", fontSize:12 }}>👑</div>}
                      </div>
                      <div style={{ fontFamily:"'Bebas Neue',cursive", fontSize:16, color:"#f0e8d0", letterSpacing:".08em" }}>{p.name}</div>
                      <div style={{ color:"#5a3a7a", fontSize:13, marginBottom:12 }}>🎭 {p.costume}</div>
                      {me && !isMe && (
                        myVote
                          ? <div className={myVoteHere?"voted-badge":""} style={!myVoteHere?{color:"#2e1d4a",fontSize:13}:{}}>
                              {myVoteHere ? "⭐ TU VOTO" : "—"}
                            </div>
                          : <button className="vote-btn" onClick={() => handleVote(p.id)}>VOTAR</button>
                      )}
                      {isMe && <div style={{ fontFamily:"'Bebas Neue',cursive", color:"#ffcc00", fontSize:13, letterSpacing:".1em" }}>ERES TÚ 👑</div>}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ══════════════════════ RANKING ═══════════════════════════════════ */}
        {view==="results" && (
          <div style={{ maxWidth:580, margin:"0 auto", animation:"fadeUp .4s ease" }}>
            <h2 style={{ fontFamily:"'Bebas Neue',cursive", fontSize:32, color:"#ffcc00", letterSpacing:".1em", textAlign:"center", marginBottom:24 }}>
              🏆 RANKING EN VIVO
            </h2>
            {ranked.length === 0 ? (
              <div style={{ textAlign:"center", padding:60, color:"#2e1d4a" }}>
                <p style={{ fontFamily:"'Bebas Neue',cursive", letterSpacing:".1em", fontSize:20 }}>AÚN NO HAY PARTICIPANTES</p>
              </div>
            ) : (
              <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                {ranked.map((p, i) => {
                  const pct = totalVotes > 0 ? Math.round(p.votes / totalVotes * 100) : 0;
                  const podium = ["🥇","🥈","🥉"];
                  const isFirst = i === 0 && p.votes > 0;
                  return (
                    <div key={p.id} className="card" style={{
                      padding:"16px 18px", display:"flex", alignItems:"center", gap:14,
                      border: isFirst ? "1.5px solid #ffcc00" : undefined,
                      boxShadow: isFirst ? "0 0 28px #ffcc0030" : undefined,
                      animation:`fadeUp .4s ease ${i*.06}s both`,
                    }}>
                      <div style={{ fontFamily:"'Bebas Neue',cursive", fontSize:22, width:38, textAlign:"center", flexShrink:0, color:"#5a3a7a" }}>
                        {i < 3 && p.votes > 0 ? podium[i] : `#${i+1}`}
                      </div>
                      <div style={{ width:52, height:52, borderRadius:"50%", overflow:"hidden", border:`2px solid ${isFirst?"#ffcc00":"#2e1d4a"}`, flexShrink:0 }}>
                        {p.photo
                          ? <img src={p.photo} alt={p.name} style={{ width:"100%", height:"100%", objectFit:"cover" }} />
                          : <div style={{ width:"100%", height:"100%", background:"#1a1226", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"'Bebas Neue',cursive", fontSize:20, color:"#5a3a7a" }}>{p.name[0]}</div>
                        }
                      </div>
                      <div style={{ flex:1, minWidth:0 }}>
                        <div style={{ fontFamily:"'Bebas Neue',cursive", fontSize:16, color:"#f0e8d0", letterSpacing:".08em" }}>{p.name}</div>
                        <div style={{ color:"#4a2a6a", fontSize:13, marginBottom:7 }}>🎭 {p.costume}</div>
                        <div style={{ background:"#0e0b14", borderRadius:4, height:8, overflow:"hidden" }}>
                          <div className="rank-bar" style={{ width:`${pct}%` }} />
                        </div>
                      </div>
                      <div style={{ textAlign:"center", flexShrink:0 }}>
                        <div style={{ fontFamily:"'Bebas Neue',cursive", fontSize:26, color: isFirst?"#ffcc00":"#ff6b2b", lineHeight:1 }}>{p.votes}</div>
                        <div style={{ fontSize:10, color:"#3a2a5a", letterSpacing:".1em" }}>VOTOS</div>
                      </div>
                    </div>
                  );
                })}
                <p style={{ textAlign:"center", color:"#3a2a5a", fontSize:14, marginTop:8, fontFamily:"'Bebas Neue',cursive", letterSpacing:".1em" }}>
                  {totalVotes} DE {participantList.length} PERSONAS HAN VOTADO
                </p>
              </div>
            )}
          </div>
        )}

        {/* ══════════════════════ ADMIN ═════════════════════════════════════ */}
        {view==="admin" && (
          <div style={{ animation:"fadeUp .4s ease" }}>
            {!isAdmin ? (
              /* Login admin */
              <div className="card" style={{ padding:"36px 32px", maxWidth:420, margin:"0 auto", textAlign:"center" }}>
                <div style={{ fontSize:48, marginBottom:12 }}>🔐</div>
                <h2 style={{ fontFamily:"'Bebas Neue',cursive", fontSize:28, color:"#ff6b2b", letterSpacing:".1em", marginBottom:20 }}>
                  ACCESO ADMIN
                </h2>
                <input
                  className="inp" type="password" placeholder="Contraseña..."
                  value={adminPass} onChange={e => setAdminPass(e.target.value)}
                  onKeyDown={e => e.key==="Enter" && handleAdminLogin()}
                  style={{ marginBottom:14 }}
                />
                <button className="btn-fire" style={{ width:"100%" }} onClick={handleAdminLogin}>
                  ENTRAR
                </button>
              </div>
            ) : (
              /* Admin dashboard */
              <div style={{ maxWidth:760, margin:"0 auto" }}>
                <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:20, flexWrap:"wrap", gap:12 }}>
                  <h2 style={{ fontFamily:"'Bebas Neue',cursive", fontSize:28, color:"#ff6b2b", letterSpacing:".1em" }}>
                    🔐 PANEL DE ADMIN
                  </h2>
                  <button className="btn-outline" style={{ color:"#ff4444", borderColor:"#ff444460", fontSize:14, padding:"9px 18px" }}
                    onClick={resetAll}>
                    🗑 RESETEAR TODO
                  </button>
                </div>

                {/* Stats */}
                <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:12, marginBottom:20 }}>
                  {[
                    { n: participantList.length, label:"PARTICIPANTES", color:"#ff6b2b" },
                    { n: totalVotes, label:"VOTOS EMITIDOS", color:"#ffcc00" },
                    { n: participantList.length - totalVotes, label:"PENDIENTES", color:"#7c1fff" },
                  ].map(({ n, label, color }) => (
                    <div key={label} className="admin-card" style={{ padding:"18px", textAlign:"center" }}>
                      <div style={{ fontFamily:"'Bebas Neue',cursive", fontSize:36, color, lineHeight:1 }}>{n}</div>
                      <div style={{ fontSize:11, color:"#4a2a6a", letterSpacing:".12em", marginTop:4 }}>{label}</div>
                    </div>
                  ))}
                </div>

                {/* Announce winner */}
                <div className="admin-card" style={{ padding:20, marginBottom:20 }}>
                  <div style={{ fontFamily:"'Bebas Neue',cursive", letterSpacing:".12em", color:"#ffcc00", fontSize:16, marginBottom:14 }}>
                    🏆 ANUNCIAR GANADOR
                  </div>
                  {ranked.length === 0 ? (
                    <p style={{ color:"#4a2a6a" }}>Aún no hay participantes</p>
                  ) : (
                    <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                      {ranked.slice(0, 5).map((p, i) => (
                        <div key={p.id} style={{
                          display:"flex", alignItems:"center", gap:12,
                          padding:"10px 14px", borderRadius:10,
                          background: announcement?.winnerId === p.id ? "#1a1000" : "#0e0b14",
                          border: announcement?.winnerId === p.id ? "1px solid #ffcc00" : "1px solid #1e1030",
                        }}>
                          <div style={{ width:40, height:40, borderRadius:"50%", overflow:"hidden", border:"2px solid #2e1d4a", flexShrink:0 }}>
                            {p.photo ? <img src={p.photo} alt={p.name} style={{ width:"100%", height:"100%", objectFit:"cover" }} />
                              : <div style={{ width:"100%", height:"100%", background:"#1a1226", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"'Bebas Neue',cursive", fontSize:18, color:"#5a3a7a" }}>{p.name[0]}</div>}
                          </div>
                          <div style={{ flex:1 }}>
                            <div style={{ fontFamily:"'Bebas Neue',cursive", fontSize:15, color:"#f0e8d0" }}>
                              {["🥇","🥈","🥉"][i] || `#${i+1}`} {p.name}
                            </div>
                            <div style={{ fontSize:13, color:"#5a3a7a" }}>🎭 {p.costume} · {p.votes} votos</div>
                          </div>
                          <button
                            className="btn-fire"
                            style={{ fontSize:13, padding:"8px 16px" }}
                            onClick={() => announceWinner(p.id)}
                          >
                            ANUNCIAR
                          </button>
                        </div>
                      ))}
                      {announcement?.winnerId && (
                        <button className="btn-outline" style={{ marginTop:6, fontSize:14, padding:"9px" }}
                          onClick={clearAnnouncement}>
                          QUITAR ANUNCIO
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Participants management */}
                <div className="admin-card" style={{ padding:20, marginBottom:20 }}>
                  <div style={{ fontFamily:"'Bebas Neue',cursive", letterSpacing:".12em", color:"#ff6b2b", fontSize:16, marginBottom:14 }}>
                    👥 PARTICIPANTES ({participantList.length})
                  </div>
                  {participantList.length === 0 ? (
                    <p style={{ color:"#4a2a6a", fontSize:14 }}>Nadie registrado aún</p>
                  ) : (
                    <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
                      {participantList.map(p => {
                        const votedBy = Object.entries(votes).filter(([, v]) => v === p.id).map(([k]) => {
                          const voter = participants[k];
                          return voter?.name || k;
                        });
                        const theyVoted = votes[p.id];
                        const theyVotedName = theyVoted ? participants[theyVoted]?.name : null;
                        return (
                          <div key={p.id} style={{
                            display:"flex", alignItems:"center", gap:10, padding:"10px 12px",
                            background:"#0a0712", borderRadius:10, border:"1px solid #1e1030",
                          }}>
                            <div style={{ width:36, height:36, borderRadius:"50%", overflow:"hidden", border:"2px solid #2e1d4a", flexShrink:0 }}>
                              {p.photo ? <img src={p.photo} alt={p.name} style={{ width:"100%", height:"100%", objectFit:"cover" }} />
                                : <div style={{ width:"100%", height:"100%", background:"#1a1226", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"'Bebas Neue',cursive", fontSize:16, color:"#5a3a7a" }}>{p.name[0]}</div>}
                            </div>
                            <div style={{ flex:1, minWidth:0 }}>
                              <div style={{ fontFamily:"'Bebas Neue',cursive", fontSize:14, color:"#f0e8d0" }}>{p.name}</div>
                              <div style={{ fontSize:12, color:"#4a2a6a" }}>
                                🎭 {p.costume} · 📱 {p.phone || "sin tel"}
                                {theyVotedName && <span style={{ color:"#7c1fff" }}> · Votó a: {theyVotedName}</span>}
                                {!theyVoted && <span style={{ color:"#3a2a5a" }}> · Sin votar</span>}
                                {votedBy.length > 0 && <span style={{ color:"#ffcc0099" }}> · Recibió votos de: {votedBy.join(", ")}</span>}
                              </div>
                            </div>
                            <button onClick={() => removeParticipant(p.id)} style={{
                              background:"none", border:"1px solid #3a1020", color:"#ff4444",
                              borderRadius:8, padding:"5px 10px", cursor:"pointer", fontSize:13, flexShrink:0,
                            }}>✕</button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Votes log */}
                <div className="admin-card" style={{ padding:20 }}>
                  <div style={{ fontFamily:"'Bebas Neue',cursive", letterSpacing:".12em", color:"#7c1fff", fontSize:16, marginBottom:14 }}>
                    🗳 LOG DE VOTOS ({totalVotes})
                  </div>
                  {totalVotes === 0 ? (
                    <p style={{ color:"#4a2a6a", fontSize:14 }}>Aún no se emitieron votos</p>
                  ) : (
                    <div style={{ display:"flex", flexDirection:"column", gap:4 }}>
                      {Object.entries(votes).map(([voterId, targetId]) => {
                        const voter  = participants[voterId];
                        const target = participants[targetId];
                        return (
                          <div key={voterId} style={{
                            display:"flex", alignItems:"center", gap:8, padding:"7px 10px",
                            background:"#0a0712", borderRadius:8, border:"1px solid #1e1030", fontSize:14,
                          }}>
                            <span style={{ color:"#9060c0" }}>{voter?.name || "?"}</span>
                            <span style={{ color:"#3a2a5a" }}>→</span>
                            <span style={{ color:"#ff6b2b" }}>{target?.name || "?"}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        </>}
      </div>
    </>
  );
}
