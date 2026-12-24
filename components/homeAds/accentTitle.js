import { titleLines } from "./creativeContent";

/** Title whose lines come from "\n"; the last of several lines gets accentClassName. */
export default function AccentTitle({ title, className, lineClassName, accentClassName }) {
  const lines = titleLines(title);
  return (
    <h2 className={className}>
      {lines.map((line, index) => {
        const isAccent = lines.length > 1 && index === lines.length - 1;
        return (
          <span key={index} className={isAccent ? accentClassName : lineClassName}>
            {line}
            {index < lines.length - 1 ? " " : null}
          </span>
        );
      })}
    </h2>
  );
}
