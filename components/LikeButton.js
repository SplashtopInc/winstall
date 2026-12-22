import { FiHeart } from "react-icons/fi";
import IconTooltip from "./iconTooltip";

export default function LikeButton({
  liked = false,
  pending = false,
  onClick,
  className,
}) {
  const label = liked ? "Unfavorite" : "Favorite";
  return (
    <IconTooltip label={label}>
      <button
        type="button"
        className={className}
        aria-pressed={liked}
        aria-label={label}
        disabled={pending}
        onClick={onClick}
      >
        <FiHeart aria-hidden="true" />
      </button>
    </IconTooltip>
  );
}
