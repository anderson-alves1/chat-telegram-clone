import { useEffect, useRef, useState } from "react";
import { ref, onValue, push, set, update, query, limitToLast, serverTimestamp } from "firebase/database";
import { signInAnonymously, onAuthStateChanged } from "firebase/auth";
import { db, auth } from "./firebase";

const hue = (s) => [...s].reduce((a, c) => a + c.charCodeAt(0) * 17, 0) % 360;
const hora = (t) =>
  t ? new Date(t).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "";

function Avatar({ name, size = 50 }) {
  return (
    <div
      className="avatar"
      style={{ width: size, height: size, fontSize: size / 2.3, background: `hsl(${hue(name)} 55% 50%)` }}
    >
      {name.trim()[0]?.toUpperCase()}
    </div>
  );
}

export default function App() {
  const [uid, setUid] = useState(null);
  const [name, setName] = useState(localStorage.getItem("nome") || "");
  const [draft, setDraft] = useState("");
  const [rooms, setRooms] = useState([]);
  const [roomId, setRoomId] = useState(null);
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [theme, setTheme] = useState(
    localStorage.getItem("tema") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
  );
  const end = useRef();

  // tema claro/escuro (lembrado no navegador)
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("tema", theme);
  }, [theme]);

  // login anônimo (o nome de exibição fica no navegador)
  useEffect(() => {
    signInAnonymously(auth).catch(() => setError("Ative o login anônimo no Firebase Authentication."));
    return onAuthStateChanged(auth, (u) => setUid(u?.uid ?? null));
  }, []);

  // lista de grupos em tempo real (cria "Geral" se o banco estiver vazio)
  useEffect(() => {
    if (!uid) return;
    return onValue(
      ref(db, "rooms"),
      (snap) => {
        const v = snap.val();
        if (!v) {
          set(ref(db, "rooms/geral"), { name: "Geral", createdAt: serverTimestamp() });
          return;
        }
        const list = Object.entries(v).map(([id, r]) => ({ id, ...r }));
        list.sort((a, b) => (b.lastTs || b.createdAt || 0) - (a.lastTs || a.createdAt || 0));
        setRooms(list);
      },
      () => setError("Sem permissão no banco. Confira as regras do Realtime Database.")
    );
  }, [uid]);

  // mensagens do grupo aberto em tempo real
  useEffect(() => {
    if (!uid || !roomId) return;
    setMsgs([]);
    return onValue(query(ref(db, `messages/${roomId}`), limitToLast(100)), (snap) => {
      setMsgs(Object.entries(snap.val() || {}).map(([id, m]) => ({ id, ...m })));
    });
  }, [uid, roomId]);

  useEffect(() => end.current?.scrollIntoView({ behavior: "smooth" }), [msgs]);

  const room = rooms.find((r) => r.id === roomId);

  const enter = (e) => {
    e.preventDefault();
    const n = draft.trim().slice(0, 30);
    if (!n) return;
    localStorage.setItem("nome", n);
    setName(n);
  };

  const send = (e) => {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    setText("");
    push(ref(db, `messages/${roomId}`), { uid, name, text: t, ts: serverTimestamp() });
    update(ref(db, `rooms/${roomId}`), { lastText: t.slice(0, 80), lastName: name, lastTs: serverTimestamp() });
  };

  const newRoom = () => {
    const n = prompt("Nome do novo grupo:")?.trim();
    if (!n) return;
    const r = push(ref(db, "rooms"), { name: n.slice(0, 40), createdAt: serverTimestamp() });
    setRoomId(r.key);
  };

  if (!name)
    return (
      <div className="login">
        <form onSubmit={enter}>
          <h1>Bem-vindo</h1>
          <p>Escolha o nome que vai aparecer nas suas mensagens.</p>
          <input autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Seu nome" />
          <button>Entrar</button>
          {error && <p className="erro">{error}</p>}
        </form>
      </div>
    );

  return (
    <div className={"app" + (roomId ? " open" : "")}>
      <aside>
        <header>
          <h1>Conversas</h1>
          <button
            className="tema"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            aria-label="Alternar tema claro/escuro"
            title="Alternar tema"
          >
            {theme === "dark" ? "☀" : "☾"}
          </button>
          <button onClick={newRoom} aria-label="Novo grupo" title="Novo grupo">+</button>
        </header>
        {error && <p className="erro">{error}</p>}
        <ul>
          {rooms.map((r) => (
            <li key={r.id} className={r.id === roomId ? "on" : ""} onClick={() => setRoomId(r.id)}>
              <Avatar name={r.name} />
              <div>
                <b>{r.name}</b>
                <span>{r.lastText ? `${r.lastName}: ${r.lastText}` : "Nenhuma mensagem ainda"}</span>
              </div>
              <time>{hora(r.lastTs)}</time>
            </li>
          ))}
        </ul>
      </aside>

      <main>
        {room ? (
          <>
            <header>
              <button className="back" onClick={() => setRoomId(null)} aria-label="Voltar">‹</button>
              <Avatar name={room.name} size={40} />
              <b>{room.name}</b>
            </header>
            <div className="msgs">
              {msgs.map((m) => (
                <div key={m.id} className={"msg" + (m.uid === uid ? " me" : "")}>
                  {m.uid !== uid && <small style={{ color: `hsl(${hue(m.name)} 55% var(--name-l))` }}>{m.name}</small>}
                  <p>{m.text}</p>
                  <time>{hora(m.ts)}</time>
                </div>
              ))}
              <div ref={end} />
            </div>
            <form className="composer" onSubmit={send}>
              <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Escreva uma mensagem" maxLength={1000} />
              <button aria-label="Enviar">➤</button>
            </form>
          </>
        ) : (
          <div className="vazio"><span>Escolha uma conversa para começar</span></div>
        )}
      </main>
    </div>
  );
}
