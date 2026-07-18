import React, { useEffect, useRef, useState } from "react";

let runnerSeq = 0;

const OutputPanel = ({ code, runToken, onClose }) => {
  const iframeRef = useRef(null);
  const [logs, setLogs] = useState([]);
  const [running, setRunning] = useState(false);
  const runIdRef = useRef(null);

  useEffect(() => {
    if (runToken === 0) return; // nothing run yet
    const runId = `run-${++runnerSeq}`;
    runIdRef.current = runId;
    setRunning(true);
    setLogs([]);

    const srcdoc = `<!doctype html><html><body><script>
      const send = (type, args) => {
        try {
          parent.postMessage({ source: "codesync-runner", runId: ${JSON.stringify(runId)}, type, args }, "*");
        } catch (e) {}
      };
      const serialize = (v) => {
        try {
          if (v instanceof Error) return v.message;
          if (typeof v === "object") return JSON.stringify(v, null, 2);
          return String(v);
        } catch (e) { return String(v); }
      };
      ["log", "info", "warn", "error"].forEach((method) => {
        console[method] = (...args) => send(method, args.map(serialize));
      });
      window.onerror = (message) => { send("error", [String(message)]); };
      try {
        ${code || ""}
      } catch (err) {
        send("error", [err && err.message ? err.message : String(err)]);
      }
      send("__done__", []);
    <\/script></body></html>`;

    if (iframeRef.current) {
      iframeRef.current.srcdoc = srcdoc;
    }

    const timeout = setTimeout(() => {
      if (runIdRef.current === runId) setRunning(false);
    }, 4000);

    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runToken]);

  useEffect(() => {
    const handler = (event) => {
      const data = event.data;
      if (!data || data.source !== "codesync-runner" || data.runId !== runIdRef.current) return;
      if (data.type === "__done__") {
        setRunning(false);
        return;
      }
      setLogs((prev) => [...prev, { type: data.type, text: data.args.join(" ") }]);
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, []);

  return (
    <div className="outputPanel">
      <div className="outputPanel__header">
        <span>Output {running && <span className="outputPanel__running">running…</span>}</span>
        <button className="outputPanel__close" onClick={onClose} aria-label="Close output panel">
          ✕
        </button>
      </div>
      <div className="outputPanel__body">
        {logs.length === 0 && !running && (
          <div className="outputPanel__empty">Hit “Run” to execute this code.</div>
        )}
        {logs.map((log, i) => (
          <div key={i} className={`outputPanel__line outputPanel__line--${log.type}`}>
            {log.text}
          </div>
        ))}
      </div>
      <iframe
        ref={iframeRef}
        title="codesync-code-runner"
        sandbox="allow-scripts"
        style={{ display: "none" }}
      />
    </div>
  );
};

export default OutputPanel;
