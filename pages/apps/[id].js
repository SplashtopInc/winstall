import styles from "../../styles/home.module.scss";

import AppDetailPacks from "../../components/appDetailPacks";
import AppDetailView from "../../components/AppDetailView";
import AppJsonLd from "../../components/appJsonLd";
import AppRemovedView from "../../components/appRemovedView";
import BreadcrumbJsonLd from "../../components/breadcrumbJsonLd";
import Footer from "../../components/Footer";
import MetaTags from "../../components/MetaTags";
import MoreByPublisher from "../../components/MoreByPublisher";
import RelatedApps from "../../components/RelatedApps";
import { loadAppDetail } from "../../utils/appDetailResult";
import fetchWinstallAPI from "../../utils/fetchWinstallAPI";
import { loadRelatedApps } from "../../utils/relatedApps";
import {
  isAppRemoved,
  removedAppDocumentDescription,
  removedAppDocumentTitle,
} from "../../utils/isAppRemoved";

function AppDetail({ app, relatedApps = null }) {
  const removed = isAppRemoved(app);

  return (
    <div>
      <div className={styles.introDetail}>
        {removed ? (
          <>
            <MetaTags
              title={removedAppDocumentTitle(app.name)}
              desc={removedAppDocumentDescription(app.name)}
              path={`/apps/${app._id}`}
              noindex
            />
            <BreadcrumbJsonLd app={app} />
            <AppRemovedView app={app} />
          </>
        ) : (
          <>
            <MetaTags
              title={`${app.name} Download | winstall`}
              desc={`Install ${app.name} via WinGet. Copy the winget install command instantly. ${app.fullDesc || app.desc}`}
              path={`/apps/${app._id}`}
            />
            <AppJsonLd app={app} />
            <BreadcrumbJsonLd app={app} />
            <AppDetailView app={app} />
          </>
        )}
      </div>

      <MoreByPublisher publisher={app.publisher} currentAppId={app._id} />

      {!removed && (
        <RelatedApps
          key={app._id}
          appId={app._id}
          initialApps={relatedApps}
        />
      )}

      <AppDetailPacks appId={app._id} />

      <Footer />
    </div>
  );
}

/**
 * Keep only fields the detail page needs.
 * Full API payloads (esp. installers[] per version) easily exceed Next.js's 128 kB page-data limit.
 */
function slimAppForDetailPage(app) {
  return {
    _id: app._id,
    name: app.name,
    desc: app.desc || "",
    fullDesc: app.fullDesc || "",
    homepage: app.homepage || "",
    icon: app.icon || "",
    latestVersion: app.latestVersion || "",
    license: app.license || "",
    licenseUrl: app.licenseUrl || "",
    minOS: app.minOS || "",
    publisher: app.publisher || "",
    copyright: app.copyright || "",
    tags: Array.isArray(app.tags) ? app.tags : [],
    categories: Array.isArray(app.categories) ? app.categories : [],
    updatedAt: app.updatedAt || null,
    deletedAt: app.deletedAt ?? null,
    versions: Array.isArray(app.versions)
      ? app.versions.map((v) => ({
          version: v.version,
        }))
      : [],
  };
}

// "blocking" so a first visit gets the real 404 or 500 status, not a 200 fallback shell.
export async function getStaticPaths() {
  return {
    paths: [],
    fallback: "blocking",
  };
}

export async function getStaticProps({ params }) {
  // Let API failures throw: ISR then keeps serving the last good page.
  const [app, relatedAppsResult] = await Promise.all([
    loadAppDetail(params.id, fetchWinstallAPI),
    loadRelatedApps(params.id, fetchWinstallAPI, { timeoutMs: 1500 }),
  ]);

  if (!app) {
    return { notFound: true, revalidate: 3600 };
  }

  const slimApp = slimAppForDetailPage(app);
  const relatedApps = isAppRemoved(slimApp) ? null : relatedAppsResult;

  return {
    props: { app: slimApp, relatedApps },
    revalidate: 3600,
  };
}

export default AppDetail;
