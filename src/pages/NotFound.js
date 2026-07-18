import React, { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";

// Handles URLs that don't match any real route — most commonly someone
// pasting a full invite link into a place that already prefixes it with
// the origin, producing something like
// /editor/http://host/editor/<roomId>. Instead of a blank page, pull the
// last sane-looking segment out of the path and send them to the right room.
const NotFound = () => {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const segments = location.pathname.split("/").filter(Boolean);
    const roomId = segments[segments.length - 1];

    if (roomId && roomId !== "editor") {
      navigate(`/editor/${roomId}`, { replace: true });
    } else {
      navigate("/", { replace: true });
    }
  }, [location.pathname, navigate]);

  return null;
};

export default NotFound;
