import React from "react";

export const LANGUAGES = [
  { id: "javascript", label: "JavaScript", mode: { name: "javascript", json: false } },
  { id: "jsx", label: "JSX / React", mode: { name: "javascript", jsx: true } },
  { id: "python", label: "Python", mode: { name: "python" } },
  { id: "htmlmixed", label: "HTML", mode: { name: "htmlmixed" } },
  { id: "css", label: "CSS", mode: { name: "css" } },
  { id: "clike-cpp", label: "C++", mode: { name: "text/x-c++src" } },
  { id: "clike-java", label: "Java", mode: { name: "text/x-java" } },
  { id: "markdown", label: "Markdown", mode: { name: "markdown" } },
];

const LanguageSelector = ({ value, onChange }) => {
  return (
    <select
      className="lang-select"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      title="Language"
    >
      {LANGUAGES.map((lang) => (
        <option key={lang.id} value={lang.id}>
          {lang.label}
        </option>
      ))}
    </select>
  );
};

export default LanguageSelector;
