import { useContext } from "react";
import Link from "next/link";
import { FiCheck, FiChevronRight } from "react-icons/fi";

import AppIcon from "./AppIcon";
import SelectedContext from "../ctx/SelectedContext";
import { CATEGORY_ICONS, CATEGORY_LABELS } from "../utils/categoryMeta";
import { categoryPagePath } from "../utils/categoryShelfPath";
import { splitAiShowcase, toggleSelectedApp } from "../utils/homeAiSection";
import styles from "../styles/homeAiSection.module.scss";

const AI_SLUG = "ai";

function appPath(app) {
  return `/apps/${encodeURIComponent(app._id)}`;
}

function Icon({ app, className }) {
  return (
    <span className={className}>
      <AppIcon
        id={app._id}
        name={app.name}
        icon={app.icon}
        iconUrl={app.iconUrl}
        iconPng={app.iconPng}
      />
    </span>
  );
}

export default function HomeAiSection({ apps = [] }) {
  const { selectedApps, setSelectedApps } = useContext(SelectedContext);
  const { featured, others } = splitAiShowcase(apps);

  if (!featured) return null;

  const isSelected = (app) => selectedApps.some((item) => item._id === app._id);
  const toggle = (app) => setSelectedApps(toggleSelectedApp(selectedApps, app));

  const label = CATEGORY_LABELS[AI_SLUG];
  const CategoryIcon = CATEGORY_ICONS[AI_SLUG];
  const featuredSelected = isSelected(featured);

  return (
    <section className={styles.section} aria-labelledby="home-ai-title">
      <div className={styles.spotlight}>
        <span className={styles.pick}>
          <span className={styles.pickIcon} aria-hidden="true">
            {CategoryIcon ? <CategoryIcon /> : null}
          </span>
          AI pick
        </span>

        <Link href={appPath(featured)} prefetch={false} className={styles.featured}>
          <Icon app={featured} className={styles.featuredIcon} />
          <span className={styles.featuredCopy}>
            <strong>{featured.name}</strong>
            {featured.publisher ? <small>{featured.publisher}</small> : null}
          </span>
        </Link>

        {featured.desc ? <p className={styles.desc}>{featured.desc}</p> : null}

        <div className={styles.actions}>
          <button
            type="button"
            className={`${styles.selectButton} ${
              featuredSelected ? styles.selectButtonOn : ""
            }`}
            onClick={() => toggle(featured)}
            aria-pressed={featuredSelected}
          >
            {featuredSelected ? (
              <>
                <FiCheck aria-hidden="true" /> Selected
              </>
            ) : (
              "Select"
            )}
          </button>
          <Link href={appPath(featured)} prefetch={false} className={styles.detailsLink}>
            Details
          </Link>
        </div>
      </div>

      <div className={styles.listPane}>
        <div className={styles.listHead}>
          <h2 id="home-ai-title" className={styles.title}>
            <span className={styles.titleIcon} aria-hidden="true">
              {CategoryIcon ? <CategoryIcon /> : null}
            </span>
            {label}
          </h2>
          <Link href={categoryPagePath(AI_SLUG)} className={styles.browseAll}>
            Browse all
            <FiChevronRight aria-hidden="true" />
          </Link>
        </div>

        {others.length > 0 ? (
          <ul className={styles.list}>
            {others.map((app) => {
              const selected = isSelected(app);

              return (
                <li
                  key={app._id}
                  className={`${styles.item} ${selected ? styles.itemSelected : ""}`}
                >
                  <Link href={appPath(app)} prefetch={false} className={styles.identity}>
                    <Icon app={app} className={styles.itemIcon} />
                    <span className={styles.itemCopy}>
                      <strong>{app.name}</strong>
                      {app.publisher ? <small>{app.publisher}</small> : null}
                    </span>
                  </Link>
                  <button
                    type="button"
                    className={`${styles.checkbox} ${
                      selected ? styles.checkboxSelected : ""
                    }`}
                    onClick={() => toggle(app)}
                    aria-pressed={selected}
                    aria-label={selected ? `Deselect ${app.name}` : `Select ${app.name}`}
                  >
                    {selected ? <FiCheck aria-hidden="true" /> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
