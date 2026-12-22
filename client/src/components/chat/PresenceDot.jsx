// Online indicator dot with a screen-reader text label (never relies on colour alone).
function PresenceDot({ online = false, className = "" }) {
  return (
    <span
      className={`inline-block w-2.5 h-2.5 rounded-full border-2 border-velvet-card ${
        online ? "bg-velvet-lavender" : "bg-velvet-faint/50"
      } ${className}`}
      role="status"
      aria-label={online ? "Online" : "Offline"}
      title={online ? "Online" : "Offline"}
    >
      <span className="sr-only">{online ? "Online" : "Offline"}</span>
    </span>
  );
}

export default PresenceDot;
