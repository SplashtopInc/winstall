import styles from "../../styles/homeAds/miniDesktop.module.scss";

const CODE_LINES = [
  ["38%", "#c678dd", "0cqw"],
  ["52%", "#61afef", "4cqw"],
  ["30%", "#98c379", "4cqw"],
  ["46%", "#e5c07b", "8cqw"],
  ["24%", "#61afef", "4cqw"],
];
const BARS = ["20%", "34%", "26%", "44%"];
const DOCK = ["#3397fa", null, "#ffc83d", null, "#7fba00"];

/** A tiny Windows desktop (editor, chart, taskbar); fills its parent. */
export function MiniDesktop() {
  return (
    <div className={styles.desk}>
      <div className={`${styles.win} ${styles.code}`}>
        {CODE_LINES.map(([w, c, indent], i) => (
          <i key={i} style={{ "--w": w, "--c": c, "--in": indent }} />
        ))}
      </div>
      <div className={`${styles.win} ${styles.side}`}>
        {BARS.map((h, i) => (
          <b key={i} style={{ left: `${12 + i * 20}%`, height: h }} />
        ))}
      </div>
      <div className={styles.bar}>
        {DOCK.map((c, i) => (
          <b key={i} style={c ? { "--c": c } : undefined} />
        ))}
      </div>
    </div>
  );
}

export function Laptop({ className }) {
  return (
    <div className={`${styles.laptop} ${className || ""}`}>
      <div className={styles.laptopScreen}>
        <MiniDesktop />
      </div>
      <div className={styles.laptopBase} />
    </div>
  );
}

/** compact: fixed px frame for the list card, whose art is not drawn in art() units. */
export function Monitor({ className, compact = false }) {
  return (
    <div className={`${styles.monitor} ${compact ? styles.compact : ""} ${className || ""}`}>
      <div className={styles.monitorScreen}>
        <MiniDesktop />
      </div>
      <div className={styles.monitorNeck} />
      <div className={styles.monitorFoot} />
    </div>
  );
}
