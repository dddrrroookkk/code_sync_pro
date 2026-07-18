import React, { useState } from "react";
import { v4 as uuidV4 } from "uuid";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";

// If someone pastes a full invite link (e.g. http://host/editor/abc123)
// into the Room ID field instead of opening it directly, pull out just
// the room ID so we don't build a broken nested URL like
// /editor/http://host/editor/abc123.
const extractRoomId = (raw) => {
  const trimmed = (raw || "").trim();
  if (!trimmed) return trimmed;
  if (trimmed.includes("/")) {
    const segments = trimmed.split("/").filter(Boolean);
    return segments[segments.length - 1];
  }
  return trimmed;
};

const Home = () => {
  const navigate = useNavigate();

  const [roomId, setRoomId] = useState("");
  const [username, setUsername] = useState("");

  const createNewRoom = (e) => {
    e.preventDefault();
    const id = uuidV4();
    setRoomId(id);
    toast.success("New room created");
  };

  const handleRoomIdChange = (e) => {
    setRoomId(e.target.value);
  };

  const handleRoomIdPaste = (e) => {
    const pasted = e.clipboardData.getData("text");
    const cleaned = extractRoomId(pasted);
    if (cleaned !== pasted.trim()) {
      e.preventDefault();
      setRoomId(cleaned);
      toast.success("Detected an invite link — grabbed the room ID from it");
    }
  };

  const joinRoom = (e) => {
    e?.preventDefault();
    const cleanRoomId = extractRoomId(roomId);
    if (!cleanRoomId || !username) {
      toast.error("Room ID and username are both required");
      return;
    }
    navigate(`/editor/${cleanRoomId}`, { state: { username } });
  };

  const handleInputEnter = (e) => {
    if (e.code === "Enter") joinRoom();
  };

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
          Real-time collaborative code editing. One room, zero setup, everyone in sync.
        </p>

        <form className="home__form" onSubmit={joinRoom}>
          <label className="home__label" htmlFor="roomId">
            Room ID
          </label>
          <input
            id="roomId"
            type="text"
            className="home__input"
            placeholder="Paste an invite ID or create a new one"
            value={roomId}
            onChange={handleRoomIdChange}
            onPaste={handleRoomIdPaste}
            onKeyUp={handleInputEnter}
          />

          <label className="home__label" htmlFor="username">
            Your name
          </label>
          <input
            id="username"
            type="text"
            className="home__input"
            placeholder="How should others see you?"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            onKeyUp={handleInputEnter}
          />

          <button type="submit" className="home__join-btn">
            Join Room →
          </button>
        </form>

        <p className="home__create-info">
          Don't have an invite?{" "}
          <button className="home__create-link" onClick={createNewRoom} type="button">
            Create a new room
          </button>
        </p>
      </div>

      <footer className="home__footer">
        Built with <span className="home__heart">♥</span> — a CodeSync Pro rebuild
      </footer>
    </div>
  );
};

export default Home;
