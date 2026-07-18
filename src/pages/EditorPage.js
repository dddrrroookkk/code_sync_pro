import React, { useEffect, useRef, useState, useCallback } from "react";
import toast from "react-hot-toast";
import {
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";

import ACTIONS from "../Actions";
import Client from "../components/Client";
import Editor from "../components/Editor";
import LanguageSelector from "../components/LanguageSelector";
import OutputPanel from "../components/OutputPanel";
import { initSocket } from "../socket";

const RUNNABLE_LANGUAGES = new Set(["javascript", "jsx"]);

const THEMES = [
  { id: "dracula", label: "Dracula" },
  { id: "material-darker", label: "Material Darker" },
  { id: "nord", label: "Nord" },
];

const EditorPage = () => {
  const socketRef = useRef(null);
  const codeRef = useRef("");
  const languageRef = useRef("javascript");
  const location = useLocation();
  const { roomId } = useParams();
  const reactNavigator = useNavigate();

  const [clients, setClients] = useState([]);
  const [status, setStatus] = useState("connecting"); // connecting | online | offline
  const [language, setLanguage] = useState("javascript");
  const [theme, setTheme] = useState("dracula");
  const [fontSize, setFontSize] = useState(16);
  const [isOutputOpen, setIsOutputOpen] = useState(false);
  const [runToken, setRunToken] = useState(0); // bump to trigger a fresh run
  const [username, setUsername] = useState(location.state?.username || "");
  const [nameDraft, setNameDraft] = useState("");

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  useEffect(() => {
    if (!username) return; // guarded by the invite/join screen below

    let active = true;

    // Assigned synchronously (see socket.js) so the effect cleanup below
    // always has a real socket to disconnect, even under React 18
    // StrictMode's mount -> cleanup -> mount double-invoke in dev.
    socketRef.current = initSocket();
    const socket = socketRef.current;

    const handleErrors = (err) => {
      console.error("socket error", err);
      setStatus("offline");
      toast.error("Connection failed. Redirecting home…");
      reactNavigator("/");
    };

    socket.on("connect_error", handleErrors);
    socket.on("connect_failed", handleErrors);
    socket.on("connect", () => active && setStatus("online"));
    socket.on("disconnect", () => active && setStatus("offline"));

    socket.emit(ACTIONS.JOIN, { roomId, username });

    socket.on(ACTIONS.JOINED, ({ clients: roomClients, username: joinedUser, socketId }) => {
      const isNewJoin = joinedUser !== username;
      if (isNewJoin) {
        toast.success(`${joinedUser} joined the room`);
      }
      setClients(roomClients);

      // IMPORTANT: only existing members sync state to the newcomer.
      // The newcomer's own client must NOT sync itself here, otherwise
      // its still-empty codeRef races with the real code from other
      // members and can wipe the editor blank right after joining.
      if (isNewJoin) {
        socket.emit(ACTIONS.SYNC_CODE, {
          code: codeRef.current,
          socketId,
        });
        socket.emit(ACTIONS.SYNC_LANGUAGE, {
          language: languageRef.current,
          socketId,
        });
      }
    });

    socket.on(ACTIONS.LANGUAGE_CHANGE, ({ language: newLanguage }) => {
      setLanguage(newLanguage);
    });

    socket.on(ACTIONS.DISCONNECTED, ({ socketId, username: leftUser, clients: updated }) => {
      toast(`${leftUser || "Someone"} left the room`, { icon: "👋" });
      if (updated) {
        setClients(updated);
      } else {
        setClients((prev) => prev.filter((c) => c.socketId !== socketId));
      }
    });

    return () => {
      active = false;
      socket.emit(ACTIONS.LEAVE, { roomId });
      socket.removeAllListeners();
      socket.disconnect();
      if (socketRef.current === socket) {
        socketRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, username]);

  const handleLanguageChange = useCallback(
    (newLanguage) => {
      setLanguage(newLanguage);
      socketRef.current?.emit(ACTIONS.LANGUAGE_CHANGE, { roomId, language: newLanguage });
    },
    [roomId]
  );

  const copyRoomId = async () => {
    try {
      await navigator.clipboard.writeText(roomId);
      toast.success("Room ID copied to clipboard");
    } catch {
      toast.error("Could not copy Room ID");
    }
  };

  const copyInviteLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Invite link copied to clipboard");
    } catch {
      toast.error("Could not copy the link");
    }
  };

  const leaveRoom = () => reactNavigator("/");

  const handleJoinFromInvite = (e) => {
    e.preventDefault();
    if (!nameDraft.trim()) {
      toast.error("Enter a name to join");
      return;
    }
    setUsername(nameDraft.trim());
  };

  const canRun = RUNNABLE_LANGUAGES.has(language);

  const runCode = () => {
    if (!canRun) {
      toast.error("Run currently supports JavaScript / JSX only");
      return;
    }
    setIsOutputOpen(true);
    setRunToken((t) => t + 1); // tells OutputPanel to execute codeRef.current again
  };

  if (!username) {
    return (
      <div className="home">
        <div className="home__glow home__glow--one" />
        <div className="home__glow home__glow--two" />
        <div className="home__card">
          <div className="home__brand">
            <span className="home__brand-mark">{"</>"}</span>
            <span className="home__brand-name">CodeSync</span>
            <span className="home__brand-pro">PRO</span>
          </div>
          <p className="home__tagline">
            You've been invited to room <code>{roomId}</code>. Enter a name to join.
          </p>
          <form className="home__form" onSubmit={handleJoinFromInvite}>
            <label className="home__label" htmlFor="inviteUsername">
              Your name
            </label>
            <input
              id="inviteUsername"
              autoFocus
              type="text"
              className="home__input"
              placeholder="How should others see you?"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
            />
            <button type="submit" className="home__join-btn">
              Join Room →
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mainWrap">
      <aside className="aside">
        <div className="asideInner">
          <div className="logo">
            <span className="logo__mark">{"</>"}</span>
            <span className="logo__text">CodeSync</span>
            <span className={`status-dot status-dot--${status}`} title={status} />
          </div>

          <h3 className="asideHeading">
            Connected <span className="asideHeading__count">({clients.length})</span>
          </h3>
          <div className="clientsList">
            {clients.map((client) => (
              <Client
                key={client.socketId}
                username={client.username}
                isYou={client.username === username}
              />
            ))}
          </div>

          <h3 className="asideHeading">Settings</h3>
          <div className="settingsGroup">
            <label className="settingsLabel">Language</label>
            <LanguageSelector value={language} onChange={handleLanguageChange} />

            <label className="settingsLabel">Theme</label>
            <select
              className="lang-select"
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
            >
              {THEMES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>

            <label className="settingsLabel">
              Font size <span className="settingsValue">{fontSize}px</span>
            </label>
            <input
              type="range"
              min="12"
              max="24"
              value={fontSize}
              onChange={(e) => setFontSize(Number(e.target.value))}
              className="fontSlider"
            />
          </div>
        </div>

        <div className="asideFooter">
          <button className="btn copyBtn" onClick={copyInviteLink}>
            Copy invite link
          </button>
          <button className="btn copyBtn copyBtn--ghost" onClick={copyRoomId}>
            Copy room ID
          </button>
          <button className="btn leaveBtn" onClick={leaveRoom}>
            Leave room
          </button>
        </div>
      </aside>

      <div className="editorColumn">
        <div className="editorToolbar">
          <button
            className={`btn runBtn ${canRun ? "" : "runBtn--disabled"}`}
            onClick={runCode}
            title={canRun ? "Run this code" : "Run supports JavaScript / JSX only"}
          >
            ▶ Run
          </button>
          <button
            className="btn copyBtn copyBtn--ghost outputToggle"
            onClick={() => setIsOutputOpen((v) => !v)}
          >
            {isOutputOpen ? "Hide output" : "Show output"}
          </button>
        </div>

        <div className="editorWrap">
          <Editor
            socketRef={socketRef}
            roomId={roomId}
            language={language}
            theme={theme}
            fontSize={fontSize}
            onCodeChange={(code) => {
              codeRef.current = code;
            }}
          />
        </div>

        {isOutputOpen && (
          <OutputPanel
            code={codeRef.current}
            runToken={runToken}
            onClose={() => setIsOutputOpen(false)}
          />
        )}
      </div>
    </div>
  );
};

export default EditorPage;
