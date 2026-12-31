import { useState, useContext, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { FiPlus, FiShare2, FiExternalLink, FiCode, FiDownload, FiGrid, FiInfo } from "react-icons/fi";
import { FaFacebook, FaLinkedin } from "react-icons/fa";
import IconTooltip from "./iconTooltip";
import { FaXTwitter } from "react-icons/fa6";
import { IoIosLink } from "react-icons/io";

import styles from "../styles/appDetail.module.scss";
import SelectedContext from "../ctx/SelectedContext";
import AppIcon from "./AppIcon";
import VersionSelect from "./versionSelect";
import SiteAdSlot from "./siteAdSlot";
import Toast from "./Toast";
import { buildSiteUrl, compareVersion, timeAgo } from "../utils/helpers";
import { buildPackBadgeMarkdown } from "../utils/packBadgeMarkdown";
import LikeButton from "./LikeButton";
import useResourceEngagement from "../hooks/useResourceEngagement";
import useSiteAd from "../hooks/useSiteAd";
import { AD_SLOTS } from "../utils/homeBannerAd";
import { formatCount } from "../utils/engagementStats";
import { isStatsDisplayEnabled } from "../utils/statsDisplay";
import { trackAppStats } from "../utils/trackAppStats";
import {
  GTM_VALUE,
  trackAppInstall,
  trackInstallerBuild,
  trackShare,
} from "../utils/gtm";
import { DEFAULT_INSTALL_FILTERS } from "../utils/defaultInstallOptions";
import { downloadInstantInstaller } from "../utils/downloadInstantInstaller";
import { publisherAppsPagePath } from "../utils/parsePublisherQuery";
import {
  categoryBrowseLinkLabel,
  categoryPagePath,
  detailShelfSlugs,
} from "../utils/categoryShelfPath";
import { buildDetailCommand } from "../utils/wingetCommand";

export default function AppDetailView({ app }) {
  const { selectedApps, setSelectedApps } = useContext(SelectedContext);
  // Each app visit (also app to app inside the site) chooses the ad again.
  const adState = useSiteAd("appDetail", app._id);

  const versions = useMemo(() => {
    if (!app.versions?.length) return [];
    return app.versions.toSorted((a, b) =>
      compareVersion(b.version, a.version)
    );
  }, [app.versions]);

  const latestVersion = versions[0]?.version || app.latestVersion;
  const [pinnedVersion, setPinnedVersion] = useState("");
  const [commandTab, setCommandTab] = useState("install");
  const [selected, setSelected] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyResetTimerRef = useRef(null);
  const [toast, setToast] = useState("");
  const [shareOpen, setShareOpen] = useState(false);
  const [copyStatus, setCopyStatus] = useState("idle");
  const [tagsExpanded, setTagsExpanded] = useState(false);
  const shareRef = useRef(null);
  const viewTrackedRef = useRef(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadCountdown, setDownloadCountdown] = useState(10);
  const downloadTimerRef = useRef(null);
  const { stats, pending: likePending, onLikeClick } = useResourceEngagement({
    targetType: "app",
    targetId: app._id,
    callbackUrl: `/apps/${app._id}`,
  });

  useEffect(() => {
    setCommandTab("install");
    setCopied(false);
    if (copyResetTimerRef.current) {
      clearTimeout(copyResetTimerRef.current);
      copyResetTimerRef.current = null;
    }
  }, [app._id]);

  const TAG_PREVIEW_COUNT = 8;
  const allTags = Array.isArray(app.tags) ? app.tags : [];
  const tagsOverflow = allTags.length > TAG_PREVIEW_COUNT;
  const visibleTags =
    tagsExpanded || !tagsOverflow
      ? allTags
      : allTags.slice(0, TAG_PREVIEW_COUNT);
  const hiddenTagCount = allTags.length - TAG_PREVIEW_COUNT;

  const shareUrl = buildSiteUrl(`/apps/${app._id}`);
  const shareText = `Install ${app.name} instantly with winget.\nGet it on Winstall:\n${shareUrl}\n#winget #winstall`;

  useEffect(() => {
    setTagsExpanded(false);
  }, [app._id]);

  useEffect(() => {
    viewTrackedRef.current = false;
  }, [app._id]);

  useEffect(() => {
    if (!app?._id || viewTrackedRef.current) return;

    const trackView = () => {
      if (viewTrackedRef.current) return;
      if (typeof document !== "undefined" && document.visibilityState !== "visible") {
        return;
      }
      viewTrackedRef.current = true;
      trackAppStats(app._id, "view");
    };

    trackView();

    if (typeof document === "undefined") return undefined;

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        trackView();
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [app._id]);

  useEffect(() => {
    setPinnedVersion("");
  }, [app._id]);

  useEffect(() => {
    const found = selectedApps.find((a) => a._id === app._id);
    setSelected(!!found);
    if (found?.appVersion) {
      setPinnedVersion(found.appVersion);
    }
  }, [selectedApps, app._id]);

  useEffect(() => {
    if (!shareOpen) return;

    const onClick = (e) => {
      if (shareRef.current && !shareRef.current.contains(e.target)) {
        setShareOpen(false);
      }
    };

    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [shareOpen]);

  useEffect(() => {
    return () => {
      if (downloadTimerRef.current) {
        clearInterval(downloadTimerRef.current);
      }
    };
  }, []);

  const handleVersionChange = (next) => {
    setPinnedVersion(next);

    if (selected) {
      setSelectedApps(
        selectedApps.map((a) => {
          if (a._id !== app._id) return a;
          if (!next) {
            return { ...a, appVersion: "", selectedVersion: latestVersion };
          }
          return { ...a, selectedVersion: next, appVersion: next };
        })
      );
    }
  };

  const handleSelect = () => {
    const found = selectedApps.findIndex((a) => a._id === app._id);

    if (found !== -1) {
      setSelectedApps(selectedApps.filter((_, i) => i !== found));
      setSelected(false);
      setToast(`Removed ${app.name}`);
    } else {
      const nextApp = {
        ...app,
        selectedVersion: pinnedVersion || latestVersion,
        latestVersion,
      };
      if (pinnedVersion) {
        nextApp.appVersion = pinnedVersion;
      } else {
        delete nextApp.appVersion;
      }
      setSelectedApps([...selectedApps, nextApp]);
      setSelected(true);
      setToast(`Added ${app.name}`);
    }
  };

  const handleDownloadInstaller = async () => {
    if (isDownloading) return;

    setIsDownloading(true);
    setDownloadCountdown(10);
    downloadTimerRef.current = setInterval(() => {
      setDownloadCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    try {
      await downloadInstantInstaller(
        [
          {
            ...app,
            selectedVersion: pinnedVersion || latestVersion,
            latestVersion,
            ...(pinnedVersion ? { appVersion: pinnedVersion } : {}),
          },
        ],
        DEFAULT_INSTALL_FILTERS,
        commandTab,
        ({ cached }) =>
          trackInstallerBuild({
            installerCached: cached,
            appCount: 1,
            appId: app._id,
          })
      );
      trackAppStats(app._id, "download");
      trackAppInstall({
        installAction: GTM_VALUE.installAction.download,
        installFormat: GTM_VALUE.installFormat.installer,
        commandType: GTM_VALUE.commandType.install,
        appId: app._id,
      });
    } catch (error) {
      if (error.message === "timeout") {
        setToast("Download timeout");
      } else {
        setToast(error.message || "Download failed");
      }
    } finally {
      if (downloadTimerRef.current) {
        clearInterval(downloadTimerRef.current);
        downloadTimerRef.current = null;
      }
      setIsDownloading(false);
      setDownloadCountdown(10);
    }
  };

  const selectCommandTab = (next) => {
    if (next === commandTab) return;
    if (copyResetTimerRef.current) {
      clearTimeout(copyResetTimerRef.current);
      copyResetTimerRef.current = null;
    }
    setCommandTab(next);
    setCopied(false);
  };

  const detailCommand = buildDetailCommand({
    id: app._id,
    pinnedVersion,
    upgrade: commandTab === "upgrade",
  });

  const detailMatch = detailCommand.match(
    /^(winget (?:install|upgrade) -e --id )("[^"]+")(?: (-v )("[^"]+"))?$/
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(detailCommand);
      setCopied(true);
      setToast("Command copied");
      trackAppStats(app._id, "download");
      trackAppInstall({
        installAction: GTM_VALUE.installAction.copy,
        installFormat: GTM_VALUE.installFormat.command,
        commandType:
          commandTab === "upgrade"
            ? GTM_VALUE.commandType.upgrade
            : GTM_VALUE.commandType.install,
        appId: app._id,
        hasVersion: commandTab !== "upgrade" && Boolean(pinnedVersion),
      });
      if (copyResetTimerRef.current) clearTimeout(copyResetTimerRef.current);
      copyResetTimerRef.current = setTimeout(() => {
        setCopied(false);
        copyResetTimerRef.current = null;
      }, 1800);
    } catch {
      setToast("Copy failed");
    }
  };

  const openShareWindow = (url) => {
    window.open(
      url,
      "_blank",
      "width=640,height=480,resizable=yes,scrollbars=yes,status=yes"
    );
  };

  const trackAppShare = (shareChannel) => {
    trackShare({
      shareType: GTM_VALUE.shareType.app,
      targetId: app._id,
      shareChannel,
    });
  };

  const shareToTwitter = () => {
    setShareOpen(false);
    openShareWindow(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`
    );
    trackAppShare(GTM_VALUE.shareChannel.x);
  };

  const shareToFacebook = () => {
    setShareOpen(false);
    openShareWindow(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
        shareUrl
      )}&quote=${encodeURIComponent(shareText)}`
    );
    trackAppShare(GTM_VALUE.shareChannel.facebook);
  };

  const shareToLinkedIn = () => {
    setShareOpen(false);
    openShareWindow(
      `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
        shareUrl
      )}&mini=true`
    );
    trackAppShare(GTM_VALUE.shareChannel.linkedin);
  };

  const handleCopyLink = async () => {
    setShareOpen(false);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopyStatus("copied");
      setToast("Link copied");
      trackAppShare(GTM_VALUE.shareChannel.link);
    } catch {
      setCopyStatus("failed");
      setToast("Copy failed");
    }
    setTimeout(() => setCopyStatus("idle"), 2000);
  };

  const handleCopyBadge = async () => {
    setShareOpen(false);
    try {
      await navigator.clipboard.writeText(buildPackBadgeMarkdown(shareUrl));
      setToast("Markdown copied");
      trackAppShare(GTM_VALUE.shareChannel.badge);
    } catch {
      setToast("Copy failed");
    }
  };

  const copyright = app.copyright || "";
  const shelfSlugs = detailShelfSlugs(app.categories);

  return (
    <div className={styles.page}>
      <section className={styles.identity}>
        <div className={styles.icon}>
          <AppIcon
            id={app._id}
            name={app.name}
            icon={app.icon}
          />
        </div>
        <div className={styles.identityText}>
          <h1 className={styles.title}>{app.name}</h1>
          {app.publisher && (
            <p className={styles.publisher}>
              by{" "}
              <Link href={publisherAppsPagePath(app.publisher)}>
                {app.publisher}
              </Link>
            </p>
          )}
        </div>
      </section>

      {isStatsDisplayEnabled() && stats && (
        <p className={styles.counts}>
          {formatCount(stats.views)} views · {formatCount(stats.downloads)}{" "}
          installs
        </p>
      )}

      <div className={styles.inst}>
        <div className={styles.instHead}>
          <p className={styles.instLabel}>
            Install or upgrade {app.name} with winget
          </p>
        </div>

        <div className={styles.cmdRow}>
          <div className={styles.cmdTabs} role="tablist" aria-label="Winget command">
            <button
              type="button"
              role="tab"
              id="winget-install-tab"
              className={commandTab === "install" ? styles.cmdTabActive : styles.cmdTab}
              aria-selected={commandTab === "install"}
              aria-controls="winget-command-panel"
              onClick={() => selectCommandTab("install")}
            >
              Install
            </button>
            <button
              type="button"
              role="tab"
              id="winget-upgrade-tab"
              className={commandTab === "upgrade" ? styles.cmdTabActive : styles.cmdTab}
              aria-selected={commandTab === "upgrade"}
              aria-controls="winget-command-panel"
              onClick={() => selectCommandTab("upgrade")}
            >
              Upgrade
            </button>
          </div>
          {versions.length > 0 && (
            <div
              className={`${styles.verWrap} ${
                commandTab === "install" ? "" : styles.verWrapHidden
              }`}
              aria-hidden={commandTab !== "install"}
            >
              <label className={styles.verLabel} id="app-version-label" htmlFor="app-version-select">
                Version
              </label>
              <VersionSelect
                key={app._id}
                labelId="app-version-label"
                value={pinnedVersion}
                latestVersion={latestVersion}
                versions={versions}
                disabled={commandTab !== "install"}
                onChange={handleVersionChange}
              />
            </div>
          )}
        </div>

        <div
          className={styles.cmd}
          id="winget-command-panel"
          role="tabpanel"
          aria-labelledby={
            commandTab === "upgrade" ? "winget-upgrade-tab" : "winget-install-tab"
          }
        >
          <div className={styles.cmdText}>
            {detailMatch ? (
              <span>
                {detailMatch[1]}
                <span className={styles.cmdId}>{detailMatch[2]}</span>
                {detailMatch[3] && (
                  <>
                    {" "}
                    {detailMatch[3]}
                    <span className={styles.cmdId}>{detailMatch[4]}</span>
                  </>
                )}
              </span>
            ) : (
              <span>{detailCommand}</span>
            )}
          </div>
          <button
            type="button"
            className={`${styles.cmdCopy} ${copied ? styles.cmdCopyOk : ""}`}
            onClick={handleCopy}
          >
            {copied ? "Copied!" : "Copy"}
          </button>
        </div>
      </div>

      <p className={styles.installerTip}>
        <FiInfo aria-hidden="true" />
        Download the instant installer and run!
      </p>

      <div className={styles.actions}>
        <button
          type="button"
          className={`${styles.btn} ${styles.btnPrimary}`}
          onClick={handleDownloadInstaller}
          disabled={isDownloading}
        >
          <FiDownload className={styles.btnIcon} />
          {isDownloading
            ? `Processing (${downloadCountdown})...`
            : "Download installer"}
        </button>

        <button
          type="button"
          className={`${styles.btn} ${styles.btnSecondary} ${
            selected ? styles.btnSecondaryOn : ""
          }`}
          onClick={handleSelect}
        >
          <FiPlus className={styles.btnIcon} />
          {selected ? "Remove" : "Add to list"}
        </button>

        <LikeButton
          liked={Boolean(stats?.liked)}
          pending={likePending}
          onClick={onLikeClick}
          className={`${styles.likeBtn} ${stats?.liked ? styles.likeBtnOn : ""}`}
        />

        <div className={styles.shareWrap} ref={shareRef}>
          <IconTooltip label="Share" suppressed={shareOpen}>
            <button
              type="button"
              className={styles.btnGhost}
              onClick={() => setShareOpen((v) => !v)}
              aria-label="Share"
              aria-expanded={shareOpen}
              aria-haspopup="true"
            >
              <FiShare2 />
            </button>
          </IconTooltip>

          {shareOpen && (
            <div className={styles.shareMenu} role="menu">
              <button
                type="button"
                className={styles.shareItem}
                onClick={shareToTwitter}
                role="menuitem"
              >
                <FaXTwitter size={20} />
                <span>X (Twitter)</span>
              </button>
              <button
                type="button"
                className={styles.shareItem}
                onClick={shareToFacebook}
                role="menuitem"
              >
                <FaFacebook size={20} color="#1877F2" />
                <span>Facebook</span>
              </button>
              <button
                type="button"
                className={styles.shareItem}
                onClick={shareToLinkedIn}
                role="menuitem"
              >
                <FaLinkedin size={20} color="#0A66C2" />
                <span>LinkedIn</span>
              </button>
              <div className={styles.shareSep} />
              <button
                type="button"
                className={styles.shareItem}
                onClick={handleCopyLink}
                role="menuitem"
              >
                <IoIosLink size={20} />
                <span>
                  {copyStatus === "copied"
                    ? "Link copied"
                    : copyStatus === "failed"
                      ? "Copy failed"
                      : "Copy link"}
                </span>
              </button>
              <button
                type="button"
                className={styles.shareItem}
                onClick={handleCopyBadge}
                role="menuitem"
              >
                <FiCode size={20} />
                <span>Copy Markdown Badge</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <section className={styles.about}>
        <p className={styles.aboutText}>
          {app.fullDesc || app.desc || "No description available for this app."}
        </p>
        {allTags.length > 0 && (
          <div className={styles.tags}>
            {visibleTags.map((tag) => (
              <Link
                key={tag}
                href={{ pathname: "/apps", query: { q: `tags: ${tag}` } }}
                className={styles.tag}
              >
                {tag}
              </Link>
            ))}
            {tagsOverflow && (
              <button
                type="button"
                className={styles.tagMore}
                onClick={() => setTagsExpanded((v) => !v)}
                aria-expanded={tagsExpanded}
              >
                {tagsExpanded ? "Show less" : `+${hiddenTagCount} more`}
              </button>
            )}
          </div>
        )}
      </section>

      <section className={styles.info} aria-label="Information">
        <h2 className={styles.infoTitle}>Information</h2>
        <div className={styles.infoGrid}>
          {app.publisher && (
            <div className={styles.infoItem}>
              <span className={styles.infoKey}>Publisher</span>
              <Link
                href={publisherAppsPagePath(app.publisher)}
                className={styles.infoValueLink}
              >
                {app.publisher}
              </Link>
            </div>
          )}

          {(pinnedVersion || latestVersion) && (
            <div className={styles.infoItem}>
              <span className={styles.infoKey}>Version</span>
              <span className={styles.infoValue}>
                {pinnedVersion || `${latestVersion}(latest)`}
              </span>
            </div>
          )}

          {app.updatedAt && (
            <div className={styles.infoItem}>
              <span className={styles.infoKey}>Updated</span>
              <span className={styles.infoValue}>{timeAgo(app.updatedAt)}</span>
            </div>
          )}

          {app.license && (
            <div className={styles.infoItem}>
              <span className={styles.infoKey}>License</span>
              {app.licenseUrl ? (
                <a
                  href={app.licenseUrl}
                  target="_blank"
                  rel="noopener noreferrer ugc"
                  className={styles.infoValueLink}
                >
                  {app.license}
                </a>
              ) : (
                <span className={styles.infoValue}>{app.license}</span>
              )}
            </div>
          )}

          <div className={styles.infoItem}>
            <span className={styles.infoKey}>Package ID</span>
            <span className={`${styles.infoValue} ${styles.mono}`}>
              {app._id}
            </span>
          </div>

          {app.minOS && (
            <div className={styles.infoItem}>
              <span className={styles.infoKey}>Min. OS</span>
              <span className={styles.infoValue}>{app.minOS}</span>
            </div>
          )}

          {copyright && (
            <div className={styles.infoItem}>
              <span className={styles.infoKey}>Copyright</span>
              <span className={styles.infoValue}>{copyright}</span>
            </div>
          )}
        </div>

        <ul className={styles.infoLinks}>
          {app.homepage && (
            <li>
              <a
                href={`${app.homepage}?ref=winstall`}
                target="_blank"
                rel="noopener noreferrer ugc"
              >
                <FiExternalLink />
                View Site
              </a>
            </li>
          )}
          {shelfSlugs.map((slug) => (
            <li key={slug}>
              <Link href={categoryPagePath(slug)}>
                <FiGrid aria-hidden="true" />
                {categoryBrowseLinkLabel(slug)}
              </Link>
            </li>
          ))}
          <li>
            <a
              href={`https://github.com/microsoft/winget-pkgs/tree/master/manifests/${app._id
                .substring(0, 1)
                .toLowerCase()}/${app._id.replaceAll(".", "/")}/`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <FiCode />
              Source code for winget package
            </a>
          </li>
        </ul>

        <p className={styles.sourceNote}>
          <FiInfo aria-hidden="true" className={styles.sourceNoteIcon} />
          <span>
            App details come from the community{" "}
            <a
              href="https://github.com/microsoft/winget-pkgs"
              target="_blank"
              rel="noopener noreferrer"
            >
              winget repository
            </a>
            , and Winstall doesn&apos;t host installers. Something not right?{" "}
            <a
              href="https://github.com/microsoft/winget-pkgs/blob/master/CONTRIBUTING.md"
              target="_blank"
              rel="noopener noreferrer"
            >
              Update it on winget
            </a>
            .
          </span>
        </p>
      </section>

      <div className={styles.donateWrap}>
        <SiteAdSlot slot={AD_SLOTS.appDetail} state={adState} />
      </div>

      <Toast message={toast} onDismiss={() => setToast("")} duration={2000} />
    </div>
  );
}
