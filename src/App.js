import "./App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Home from "./pages/Home";
import EditorPage from "./pages/EditorPage";
import NotFound from "./pages/NotFound";

function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 4000,
          style: {
            background: "#1c2130",
            color: "#eef1f8",
            border: "1px solid #262c3d",
            borderRadius: "10px",
            fontFamily: "'Space Grotesk', sans-serif",
            fontSize: "14px",
          },
          success: { iconTheme: { primary: "#34d399", secondary: "#12151f" } },
          error: { iconTheme: { primary: "#f87171", secondary: "#12151f" } },
        }}
      />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/editor/:roomId" element={<EditorPage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
