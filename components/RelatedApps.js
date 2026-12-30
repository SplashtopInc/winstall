import { useState, useEffect } from "react";
import styles from "../styles/appDetail.module.scss";
import RelatedAppCard from "./RelatedAppCard";
import fetchWinstallAPI from "../utils/fetchWinstallAPI";
import { relatedAppsPath, readRelatedApps } from "../utils/relatedApps";

const RelatedApps = ({ appId, initialApps = null }) => {
  const hasInitialApps = Array.isArray(initialApps);
  const [apps, setApps] = useState(hasInitialApps ? initialApps : []);
  const [loading, setLoading] = useState(!hasInitialApps);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (hasInitialApps || !appId) {
      return;
    }

    let cancelled = false;

    const fetchRelatedApps = async () => {
      try {
        setLoading(true);
        const { response, error: fetchError, status } = await fetchWinstallAPI(
          relatedAppsPath(appId)
        );

        if (cancelled) return;

        if (fetchError || (typeof status === "number" && status >= 400)) {
          setError(fetchError || "Failed to load related apps");
          return;
        }

        const items = readRelatedApps(response);
        if (!items) {
          setError("Invalid related apps response");
          return;
        }

        setApps(items);
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Failed to load related apps");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchRelatedApps();

    return () => {
      cancelled = true;
    };
  }, [appId, hasInitialApps]);

  if (loading) {
    return (
      <section className={styles.related} aria-label="Related apps">
        <div className={styles.relatedHead}>
          <h2 className={styles.relatedTitle}>Related apps</h2>
        </div>
        <p className={styles.relatedLoading}>Loading related apps...</p>
      </section>
    );
  }

  if (error || !apps || apps.length === 0) {
    return null;
  }

  return (
    <section className={styles.related} aria-label="Related apps">
      <div className={styles.relatedHead}>
        <h2 className={styles.relatedTitle}>Related apps</h2>
      </div>
      <div className={styles.relGrid}>
        {apps.map((app) => (
          <RelatedAppCard key={app._id} app={app} />
        ))}
      </div>
    </section>
  );
};

export default RelatedApps;
