import React, { useEffect, useContext } from "react";
import styles from "../styles/footer.module.scss";
import Link from "next/link";
import { FiChevronUp } from "react-icons/fi";
import SelectedContext from "../ctx/SelectedContext";
import IconTooltip from "./iconTooltip";

export default function Footer({ className = "" }) {
  const { selectedApps, setSelectedApps } = useContext(SelectedContext);

  useEffect(() => {
    window.onscroll = function () {
      scrollFunction();
    };
  }, []);

  const scrollFunction = () => {
    const btnTop = document.getElementById("btnTop");

    if (
      (document.body.scrollTop > 20 ||
        document.documentElement.scrollTop > 20) &&
      btnTop
    ) {
      btnTop.style.display = "flex";
    } else if (btnTop) {
      btnTop.style.display = "none";
    }
  };

  const topFunction = () => {
    document.body.scrollTop = 0;
    document.documentElement.scrollTop = 0;
  };

  return (
    <div
      className={`${styles.footer} ${className} ${
        selectedApps.length !== 0 ? styles.selectionOpen : ""
      }`}
    >
      <a
        href="https://www.splashtop.com/"
        target="_blank"
        className={styles.brand}
      >
        <img
          src={"/assets/splashtop_small.png"}
          alt="splashtop logo"
          draggable={false}
        />
        <div>
          <p>A service by Splashtop Inc.</p>
        </div>
      </a>

      <ul>
        <li>
          <Link href="/compare">Compare</Link>
        </li>
        <li>
          <Link href="/about">About</Link>
        </li>
        <li>
          <a
            href="https://github.com/SplashtopInc/winstall"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
        </li>
        <li>
          <a href="/privacy">Privacy Policy</a>
          {/* <a
            href="https://www.splashtop.com/legal/privacy-policy"
            target="_blank"
            rel="noopener noreferrer"
          >
            Privacy Policy
          </a> */}
        </li>
        <li>
          <a href="/terms">Terms of Use</a>
        </li>
        <li>
          <Link href="/eli5">Help</Link>
        </li>
        <li>
          <Link href="/feedback">Feedback</Link>
        </li>
      </ul>

      <IconTooltip
        label="Go to top"
        placement="top"
        className={styles.backToTopAnchor}
      >
        <button
          type="button"
          id="btnTop"
          aria-label="Go to top"
          onClick={topFunction}
          className={`${styles.backToTop} ${selectedApps.length !== 0 ? styles.selectionOpen : ""
            }`}
        >
          <FiChevronUp />
        </button>
      </IconTooltip>
    </div>
  );
}
