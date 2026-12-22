import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/router";
import { getSession } from "next-auth/react";
import {
  FiDownload,
  FiPlus,
  FiMoreVertical,
  FiEdit,
  FiTrash2,
  FiShare2,
  FiGlobe,
  FiLock,
} from "react-icons/fi";

import PageWrapper from "../../components/PageWrapper";
import MetaTags from "../../components/MetaTags";
import BreadcrumbJsonLd from "../../components/breadcrumbJsonLd";
import Error from "../../components/Error";
import PackNotFound from "../../components/PackNotFound";
import PackDetailAppCard from "../../components/PackDetailAppCard";
import InstallDrawer from "../../components/InstallDrawer";
import CreatePackModal from "../../components/CreatePackModal";
import AppSettingsDrawer from "../../components/AppSettingsDrawer";
import AddAppsDialog from "../../components/AddAppsDialog";
import Toast from "../../components/Toast";
import PackShareCard from "../../components/PackShareCard";
import LikeButton from "../../components/LikeButton";
import IconTooltip from "../../components/iconTooltip";
import useRequireAuth from "../../hooks/useRequireAuth";
import useResourceEngagement from "../../hooks/useResourceEngagement";
import { formatCount } from "../../utils/engagementStats";
import { isStatsDisplayEnabled } from "../../utils/statsDisplay";
import { copyPack, deletePack, fetchPackById, updatePack } from "../../utils/fetchPackAPI";
import {
  formatAppsForPatch,
  invalidateOwnPacksCache,
  mergeAppsWithEnrichedData,
  normalizePackDetailApps,
  removeAppFromPack,
  syncOwnPacksCacheEntry,
} from "../../utils/packHelpers";
import {
  getCatalogLatestVersion,
  resolvePackAppVersion,
} from "../../utils/installVersion";
import { getIconBase } from "../../utils/runtimeConfig";
import { trackPackStats } from "../../utils/trackPackStats";
import {
  DEFAULT_INSTALL_FILTERS,
  fromDefaultInstallFilters,
  toDefaultInstallFilters,
} from "../../utils/defaultInstallOptions";
import { hasInstallOptions } from "../../utils/installOptions";

import styles from "../../styles/packDetail.module.scss";

function transformPackIcons(pack, apiBase) {
  const base = apiBase || getIconBase();
  if (!pack) return pack;

  return {
    ...pack,
    apps: (pack.apps || []).map((app) => {
      if (app.icon && !app.icon.startsWith("http") && !app.iconUrl) {
        const iconName = app.icon.replace(".png", "");
        return {
          ...app,
          iconUrl: `${base}/icons/next/${iconName}.webp`,
          iconPng: `${base}/icons/${iconName}.png`,
        };
      }
      return app;
    }),
  };
}

function formatCreatedDate(isoDate) {
  if (!isoDate) return "—";
  return new Date(isoDate).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function normalizeDetailPack(pack, apiBase) {
  const transformed = transformPackIcons(pack, apiBase);
  if (!transformed) return transformed;

  return {
    ...transformed,
    apps: normalizePackDetailApps(transformed.apps || []),
  };
}


export default function PackDetailPage() {
  const router = useRouter();
  const { id } = router.query;

  const [pack, setPack] = useState(null);
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [user, setUser] = useState(null);
  const [installDrawerOpen, setInstallDrawerOpen] = useState(false);
  const [copying, setCopying] = useState(false);
  const [toast, setToast] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showShareCard, setShowShareCard] = useState(false);
  const [editingPack, setEditingPack] = useState(null);
  const [deletingPack, setDeletingPack] = useState(false);
  const [deletingAppId, setDeletingAppId] = useState(null);
  const [settingsDrawerOpen, setSettingsDrawerOpen] = useState(false);
  const [selectedAppForSettings, setSelectedAppForSettings] = useState(null);
  const [addAppsDialogOpen, setAddAppsDialogOpen] = useState(false);
  const [defaultFilters, setDefaultFilters] = useState(DEFAULT_INSTALL_FILTERS);
  const menuRef = useRef(null);
  const shareWrapRef = useRef(null);
  const shareCardRef = useRef(null);
  const persistAppsTimerRef = useRef(null);
  const persistDefaultsTimerRef = useRef(null);
  const packId = typeof id === "string" ? id : "";
  const { stats, pending: likePending, onLikeClick, reloadStats } = useResourceEngagement({
    targetType: "pack",
    targetId: packId,
    callbackUrl: router.asPath,
  });

  const isOwner = Boolean(user && pack && user.id === pack.userId);
  const canShare = isOwner || pack?.visibility === "public";

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
      if (shareWrapRef.current && !shareWrapRef.current.contains(event.target)) {
        setShowShareCard(false);
      }
    };

    if (menuOpen || showShareCard) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [menuOpen, showShareCard]);

  useEffect(() => {
    return () => {
      if (persistAppsTimerRef.current) {
        clearTimeout(persistAppsTimerRef.current);
      }
      if (persistDefaultsTimerRef.current) {
        clearTimeout(persistDefaultsTimerRef.current);
      }
    };
  }, []);

  const loadPack = useCallback(async (packId) => {
    setLoading(true);
    setError(null);
    setNotFound(false);

    let transformed = null;

    try {
      const {
        response,
        error: fetchError,
        status: fetchStatus,
      } = await fetchPackById(packId);

      if (fetchError || !response) {
        const isMissing =
          fetchStatus === 404 ||
          /could not find pack|pack not found/i.test(String(fetchError));

        setNotFound(isMissing);
        setError(isMissing ? null : fetchError || "This pack couldn't be loaded");
        setPack(null);
        setApps([]);
        setDefaultFilters(DEFAULT_INSTALL_FILTERS);
        return;
      }

      const apiBase = getIconBase();
      transformed = normalizeDetailPack(response, apiBase);
      setPack(transformed);
      setApps(transformed.apps || []);
      setDefaultFilters(toDefaultInstallFilters(transformed.defaultInstallOptions));
    } catch (err) {
      setNotFound(false);
      setError(err?.message || "This pack couldn't be loaded");
      setPack(null);
      setApps([]);
      setDefaultFilters(DEFAULT_INSTALL_FILTERS);
      return;
    } finally {
      setLoading(false);
    }

    if (!transformed) return;

    // Track view for public/unlisted packs
    if (transformed.visibility === "public" || transformed.visibility === "unlisted") {
      trackPackStats(packId, "view");
    }
  }, []);

  const refreshSeqRef = useRef(0);

  const refreshPackAfterWrite = useCallback(async (packId, writebackPack) => {
    if (!packId) return;

    const seq = ++refreshSeqRef.current;
    const { response, error: refreshError } = await fetchPackById(packId);

    if (seq !== refreshSeqRef.current) return;

    if (response) {
      const normalized = normalizeDetailPack(response, getIconBase());
      setPack(normalized);
      setApps(normalized.apps || []);
      setDefaultFilters(toDefaultInstallFilters(normalized.defaultInstallOptions));
      syncOwnPacksCacheEntry(normalized);
      return;
    }

    if (writebackPack) {
      const transformed = transformPackIcons(writebackPack, getIconBase());
      const thinApps = normalizePackDetailApps(transformed.apps || []);
      setPack((current) => ({
        ...current,
        ...transformed,
        apps: mergeAppsWithEnrichedData(current?.apps, thinApps),
      }));
      setApps((current) => mergeAppsWithEnrichedData(current || [], thinApps));
      syncOwnPacksCacheEntry(transformed);
    }

    setToast({
      type: "error",
      message: refreshError || "Saved, but failed to refresh pack details.",
    });
  }, []);

  useEffect(() => {
    if (!id || typeof id !== "string") return;

    let cancelled = false;

    async function init() {
      const session = await getSession();
      if (!cancelled && session?.user) {
        setUser(session.user);
      }

      await loadPack(id);
    }

    init();

    return () => {
      cancelled = true;
    };
  }, [id, loadPack]);

  const handleCopySuccess = useCallback(async () => {
    if (!id || copying) return;

    setCopying(true);

    const { response, error: copyError } = await copyPack(id);

    setCopying(false);

    if (copyError) {
      setToast({ type: "error", message: copyError });
      return;
    }

    invalidateOwnPacksCache();
    setToast({
      type: "success",
      message: `Added "${response?.name || pack?.name}" to your packs.`,
    });
  }, [id, copying, pack?.name]);

  const { requireAuth: requireAuthForCopy } = useRequireAuth({
    resumeKey: "copyPack",
    onSuccess: handleCopySuccess,
    callbackUrl: router.asPath,
  });

  const handleEditClick = () => {
    setMenuOpen(false);
    setEditingPack(pack);
  };

  const handleDeleteClick = async () => {
    setMenuOpen(false);

    if (deletingPack) return;

    if ("confirm" in window && typeof window.confirm === "function") {
      if (!window.confirm("Are you sure you want to delete this pack?")) {
        return;
      }
    }

    setDeletingPack(true);

    const { response, error: deleteError } = await deletePack(pack._id);

    setDeletingPack(false);

    if (deleteError) {
      setToast({ type: "error", message: deleteError });
      return;
    }

    if (response) {
      invalidateOwnPacksCache();
      setToast({ type: "success", message: "Pack deleted." });
      router.push("/packs?tab=mine");
    }
  };

  const handleShareClick = () => {
    setMenuOpen(false);
    setShowShareCard((open) => !open);
  };

  const handlePackMadePublic = (updatedPack) => {
    const apiBase = getIconBase();
    const transformed = transformPackIcons(updatedPack, apiBase);
    setPack((current) => ({
      ...current,
      ...transformed,
    }));
    syncOwnPacksCacheEntry(transformed);
    setToast({ type: "success", message: "Pack is now public." });
  };

  const handlePackUpdated = async (updatedPack) => {
    setEditingPack(null);
    if (pack?._id) {
      await refreshPackAfterWrite(pack._id, updatedPack);
    }
    setToast({ type: "success", message: "Pack updated." });
  };

  const persistPackApps = useCallback(async (nextApps) => {
    if (!pack?._id) return;

    const { response, error: persistError } = await updatePack(pack._id, {
      apps: formatAppsForPatch(nextApps),
    });

    if (persistError) {
      setToast({ type: "error", message: persistError });
      return;
    }

    if (response) {
      await refreshPackAfterWrite(pack._id, response);
    }
  }, [pack?._id, refreshPackAfterWrite]);

  const persistPackDefaultOptions = useCallback(
    async (filters) => {
      if (!pack?._id || !isOwner) return;

      const storedOptions = fromDefaultInstallFilters(filters);
      const { response, error: persistError } = await updatePack(pack._id, {
        defaultInstallOptions: storedOptions,
      });

      if (persistError) {
        setToast({ type: "error", message: persistError });
        return;
      }

      if (response) {
        const apiBase = getIconBase();
        const transformed = transformPackIcons(response, apiBase);
        // Keep optimistic UI filters and hydrated apps — don't refetch or replace apps.
        setPack((current) => ({
          ...current,
          ...transformed,
          apps: current?.apps ?? transformed.apps,
          defaultInstallOptions: hasInstallOptions(storedOptions)
            ? storedOptions
            : undefined,
        }));
        syncOwnPacksCacheEntry({
          ...transformed,
          apps: pack?.apps ?? transformed.apps,
          defaultInstallOptions: hasInstallOptions(storedOptions)
            ? storedOptions
            : undefined,
        });
      }
    },
    [pack?._id, isOwner]
  );

  const handleDefaultFiltersChange = useCallback(
    (filters) => {
      setDefaultFilters(filters);

      if (!isOwner) return;

      if (persistDefaultsTimerRef.current) {
        clearTimeout(persistDefaultsTimerRef.current);
      }

      persistDefaultsTimerRef.current = setTimeout(() => {
        persistPackDefaultOptions(filters);
      }, 500);
    },
    [isOwner, persistPackDefaultOptions]
  );

  const handleAppSettings = (app) => {
    const appFromPack = apps.find((item) => item._id === app._id) || app;
    setSelectedAppForSettings(appFromPack);
    setSettingsDrawerOpen(true);
  };

  const handleCloseSettingsDrawer = () => {
    setSettingsDrawerOpen(false);
    setSelectedAppForSettings(null);
  };

  const handleVersionChange = (app, nextVersion) => {
    if (!isOwner || nextVersion == null) return;

    let nextApps = [];

    setApps((current) => {
      nextApps = current.map((item) => {
        if (item._id !== app._id) return item;

        const appVersion = nextVersion;
        const resolved = resolvePackAppVersion({ ...item, appVersion });

        return {
          ...item,
          appVersion,
          selectedVersion: resolved.displayVersion,
          latestVersion: getCatalogLatestVersion(item),
        };
      });
      return nextApps;
    });

    setPack((current) => {
      if (!current) return current;
      return { ...current, apps: nextApps };
    });

    if (persistAppsTimerRef.current) {
      clearTimeout(persistAppsTimerRef.current);
    }

    persistAppsTimerRef.current = setTimeout(() => {
      persistPackApps(nextApps);
    }, 500);
  };

  const handleAppConfigChange = (app, installOptions) => {
    let nextApps = [];

    setApps((current) => {
      nextApps = current.map((item) => {
        if (item._id !== app._id) return item;

        const nextApp = { ...item };
        if (installOptions && Object.keys(installOptions).length > 0) {
          nextApp.installOptions = installOptions;
        } else {
          delete nextApp.installOptions;
        }
        return nextApp;
      });
      return nextApps;
    });

    setPack((current) => {
      if (!current) return current;
      return { ...current, apps: nextApps };
    });

    setSelectedAppForSettings((prevApp) => {
      if (!prevApp || prevApp._id !== app._id) return prevApp;

      const nextApp = { ...prevApp };
      if (installOptions && Object.keys(installOptions).length > 0) {
        nextApp.installOptions = installOptions;
      } else {
        delete nextApp.installOptions;
      }
      return nextApp;
    });

    if (persistAppsTimerRef.current) {
      clearTimeout(persistAppsTimerRef.current);
    }

    persistAppsTimerRef.current = setTimeout(() => {
      persistPackApps(nextApps);
    }, 500);
  };

  const handleAppsAdded = async (updatedPack) => {
    if (!updatedPack || !pack?._id) return;

    await refreshPackAfterWrite(pack._id, updatedPack);
    setToast({ type: "success", message: "Apps added to pack." });
  };

  const handleDeleteApp = async (appId) => {
    if (deletingAppId || !pack?._id) return;

    if ("confirm" in window && typeof window.confirm === "function") {
      if (!window.confirm("Remove this app from the pack?")) {
        return;
      }
    }

    setDeletingAppId(appId);

    const { response, error: deleteError } = await removeAppFromPack(
      pack._id,
      apps,
      appId
    );

    setDeletingAppId(null);

    if (deleteError) {
      setToast({ type: "error", message: deleteError });
      return;
    }

    if (response) {
      await refreshPackAfterWrite(pack._id, response);
      setToast({ type: "success", message: "App removed from pack." });
    }
  };

  if (!router.isReady || loading) {
    return (
      <PageWrapper>
        <div className={styles.page}>
          <p className={styles.loading}>Loading...</p>
        </div>
      </PageWrapper>
    );
  }

  if (notFound) {
    return (
      <PageWrapper>
        <MetaTags
          title="Pack not found | winstall"
          path={typeof id === "string" ? `/packs/${id}` : "/packs"}
        />
        <PackNotFound />
      </PageWrapper>
    );
  }

  if (error || !pack) {
    return (
      <PageWrapper>
        <Error
          title="This pack couldn't be loaded"
          detail={error || undefined}
          description="Something went wrong while loading this pack. It may be temporarily unavailable — try again, or browse other packs."
          primaryHref="/packs"
          primaryLabel="Browse App Packs"
          primaryIcon="grid"
        />
      </PageWrapper>
    );
  }

  const appCount = apps.length;
  const installableApps = apps.filter((app) => !app.unavailable && !app.removed);
  const metaDesc =
    appCount > 0
      ? `${pack.description} Includes ${apps
          .slice(0, 3)
          .map((app) => app.name)
          .join(", ")}${appCount > 3 ? ", and more" : ""}.`
      : pack.description;

  return (
    <PageWrapper>
      <MetaTags
        title={`${pack.name} - winstall`}
        desc={metaDesc}
        path={`/packs/${pack._id}`}
      />
      <BreadcrumbJsonLd pack={pack} />

      <div className={styles.page}>
        <header className={styles.header}>
          <div className={styles.headerMain}>
            <h1 className={styles.title}>{pack.name}</h1>
            <p className={styles.description}>{pack.description}</p>
            <div className={styles.badges}>
              <span className={styles.badge}>
                {pack.visibility === "public" ? (
                  <FiGlobe aria-hidden="true" />
                ) : (
                  <FiLock aria-hidden="true" />
                )}
                {pack.visibility === "public" ? "Public" : "Private"}
              </span>
              <span className={styles.badge}>
                {appCount} {appCount === 1 ? "app" : "apps"}
              </span>
              <span className={styles.badge}>
                Created {formatCreatedDate(pack.createdAt)}
              </span>
            </div>
            {isStatsDisplayEnabled() && stats && (
              <p className={styles.counts}>
                {formatCount(stats.views)} views · {formatCount(stats.downloads)}{" "}
                installs
              </p>
            )}
          </div>

          <div className={styles.actions}>
            <button
              type="button"
              className={styles.installButton}
              disabled={installableApps.length === 0}
              onClick={() => setInstallDrawerOpen(true)}
            >
              <FiDownload aria-hidden="true" />
              Install
            </button>

            {isOwner ? (
              <button
                type="button"
                className={styles.actionButton}
                onClick={() => setAddAppsDialogOpen(true)}
              >
                <FiPlus aria-hidden="true" />
                Add App
              </button>
            ) : (
              <button
                type="button"
                className={styles.actionButton}
                disabled={copying}
                onClick={() => requireAuthForCopy()}
              >
                <FiPlus aria-hidden="true" />
                {copying ? "Adding..." : "Add to my packs"}
              </button>
            )}

            <LikeButton
              liked={Boolean(stats?.liked)}
              pending={likePending}
              onClick={onLikeClick}
              className={`${styles.likeBtn} ${stats?.liked ? styles.likeBtnOn : ""}`}
            />

            {canShare && (
              <div
                className={`${styles.packMenuWrapper} ${styles.shareWrap}`}
                ref={shareWrapRef}
              >
                <IconTooltip label="Share" suppressed={showShareCard}>
                  <button
                    type="button"
                    className={styles.shareTrigger}
                    aria-label="Share"
                    aria-expanded={showShareCard}
                    onClick={handleShareClick}
                  >
                    <FiShare2 aria-hidden="true" />
                  </button>
                </IconTooltip>
                {showShareCard && (
                  <PackShareCard
                    pack={pack}
                    shareCardRef={shareCardRef}
                    user={user}
                    isOwner={isOwner}
                    onMadePublic={handlePackMadePublic}
                  />
                )}
              </div>
            )}

            {isOwner && (
              <div className={styles.packMenuWrapper} ref={menuRef}>
                <IconTooltip label="Pack options" suppressed={menuOpen}>
                  <button
                    type="button"
                    className={styles.packMenu}
                    aria-label="Pack options"
                    aria-expanded={menuOpen}
                    onClick={() => {
                      setShowShareCard(false);
                      setMenuOpen((open) => !open);
                    }}
                  >
                    <FiMoreVertical aria-hidden="true" />
                  </button>
                </IconTooltip>
                {menuOpen && (
                  <div className={styles.packMenuDropdown}>
                    <button
                      type="button"
                      className={styles.packMenuItem}
                      onClick={handleEditClick}
                    >
                      <FiEdit aria-hidden="true" /> Edit
                    </button>
                    <button
                      type="button"
                      className={styles.packMenuItem}
                      disabled={deletingPack}
                      onClick={handleDeleteClick}
                    >
                      <FiTrash2 aria-hidden="true" />{" "}
                      {deletingPack ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        {appCount === 0 ? (
          <p className={styles.emptyApps}>This pack has no apps yet.</p>
        ) : (
          <ul className={styles.appGrid}>
            {apps.map((app) => (
              <li key={app._id}>
                <PackDetailAppCard
                  app={app}
                  isOwner={isOwner}
                  deleting={deletingAppId === app._id}
                  onConfig={handleAppSettings}
                  onDelete={handleDeleteApp}
                  onVersionChange={isOwner ? handleVersionChange : undefined}
                  allowUnpinnedVersion={isOwner}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      <InstallDrawer
        apps={installableApps}
        isOpen={installDrawerOpen}
        onClose={() => setInstallDrawerOpen(false)}
        initialFilters={defaultFilters}
        onDefaultFiltersChange={
          isOwner ? handleDefaultFiltersChange : undefined
        }
        persistHint={
          isOwner ? "These options are saved with this pack." : undefined
        }
        allowDefaultOptions={isOwner}
        packId={pack._id}
        onPackDownload={reloadStats}
      />

      {user && (
        <CreatePackModal
          isOpen={!!editingPack}
          pack={editingPack}
          onClose={() => setEditingPack(null)}
          user={user}
          onCreated={handlePackUpdated}
        />
      )}

      <AppSettingsDrawer
        app={selectedAppForSettings}
        isOpen={settingsDrawerOpen}
        onClose={handleCloseSettingsDrawer}
        onConfigChange={handleAppConfigChange}
        defaultFilters={defaultFilters}
      />

      <AddAppsDialog
        isOpen={addAppsDialogOpen}
        onClose={() => setAddAppsDialogOpen(false)}
        pack={pack}
        packApps={apps}
        onAppsAdded={handleAppsAdded}
      />

      <Toast
        message={toast?.message}
        type={toast?.type}
        onDismiss={() => setToast(null)}
      />
    </PageWrapper>
  );
}

// On-demand SSR so `_document` injects runtime WINSTALL_API_BASE into meta.
export async function getServerSideProps() {
  return { props: {} };
}
