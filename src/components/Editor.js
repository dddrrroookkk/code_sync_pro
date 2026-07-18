import React, { useEffect, useRef } from "react";
import Codemirror from "codemirror";

import "codemirror/lib/codemirror.css";
import "codemirror/theme/dracula.css";
import "codemirror/theme/material-darker.css";
import "codemirror/theme/nord.css";

import "codemirror/mode/javascript/javascript";
import "codemirror/mode/python/python";
import "codemirror/mode/xml/xml";
import "codemirror/mode/css/css";
import "codemirror/mode/htmlmixed/htmlmixed";
import "codemirror/mode/clike/clike";
import "codemirror/mode/markdown/markdown";

import "codemirror/addon/edit/closetag";
import "codemirror/addon/edit/closebrackets";
import "codemirror/addon/edit/matchbrackets";
import "codemirror/addon/selection/active-line";
import "codemirror/addon/display/placeholder";

import ACTIONS from "../Actions";
import { LANGUAGES } from "./LanguageSelector";

const Editor = ({ socketRef, roomId, onCodeChange, language, theme, fontSize }) => {
  const editorRef = useRef(null);
  const textAreaRef = useRef(null);

  // Initialize CodeMirror once
  useEffect(() => {
    if (!textAreaRef.current) return;

    editorRef.current = Codemirror.fromTextArea(textAreaRef.current, {
      mode: { name: "javascript", json: false },
      theme: "dracula",
      autoCloseTags: true,
      autoCloseBrackets: true,
      matchBrackets: true,
      styleActiveLine: true,
      lineNumbers: true,
      lineWrapping: true,
      tabSize: 2,
      placeholder: "// Start typing — everyone in the room sees this live",
    });

    editorRef.current.on("change", (instance, changes) => {
      const { origin } = changes;
      const code = instance.getValue();
      onCodeChange(code);
      if (origin !== "setValue") {
        socketRef.current?.emit(ACTIONS.CODE_CHANGE, { roomId, code });
      }
    });

    return () => {
      editorRef.current?.toTextArea();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Apply theme + font size when they change
  useEffect(() => {
    if (!editorRef.current) return;
    editorRef.current.setOption("theme", theme);
  }, [theme]);

  useEffect(() => {
    const wrapper = editorRef.current?.getWrapperElement();
    if (wrapper) wrapper.style.fontSize = `${fontSize}px`;
    editorRef.current?.refresh();
  }, [fontSize]);

  // Apply language mode when it changes
  useEffect(() => {
    if (!editorRef.current) return;
    const found = LANGUAGES.find((l) => l.id === language);
    editorRef.current.setOption("mode", found ? found.mode : { name: "javascript" });
  }, [language]);

  // Listen for remote code changes
  useEffect(() => {
    if (!socketRef.current) return;

    const handleCodeChange = ({ code }) => {
      if (code !== null && code !== undefined && code !== editorRef.current.getValue()) {
        const cursor = editorRef.current.getCursor();
        editorRef.current.setValue(code);
        editorRef.current.setCursor(cursor);
      }
    };

    socketRef.current.on(ACTIONS.CODE_CHANGE, handleCodeChange);

    return () => {
      socketRef.current?.off(ACTIONS.CODE_CHANGE, handleCodeChange);
    };
  }, [socketRef.current]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="cm-wrapper">
      <textarea ref={textAreaRef} id="realtimeEditor" />
    </div>
  );
};

export default Editor;
