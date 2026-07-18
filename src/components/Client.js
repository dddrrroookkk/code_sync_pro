import React, { useMemo } from "react";

const PALETTE = [
  "#f87171", "#fb923c", "#fbbf24", "#a3e635",
  "#34d399", "#22d3ee", "#60a5fa", "#a78bfa",
  "#f472b6", "#facc15",
];

function hashString(str = "") {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash);
}

function initialsOf(name = "?") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

const Client = ({ username, isYou }) => {
  const color = useMemo(() => PALETTE[hashString(username) % PALETTE.length], [username]);

  return (
    <div className="client">
      <div className="client__avatar" style={{ background: color }}>
        {initialsOf(username)}
      </div>
      <span className="client__name">
        {username || "Anonymous"}
        {isYou && <span className="client__you"> (you)</span>}
      </span>
    </div>
  );
};

export default Client;
