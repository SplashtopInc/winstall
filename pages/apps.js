import React, { useState, useEffect, useCallback, useRef } from "react";
import styles from "../styles/apps.module.scss";
import searchStyles from "../styles/search.module.scss";

import SingleApp from "../components/SingleApp";
import Footer from "../components/Footer";
import MetaTags from "../components/MetaTags";
import Search from "../components/Search";
import ShelfListSkeleton from "../components/shelfListSkeleton";

import Head from "next/head";
import { useRouter } from "next/router";
import fetchWinstallAPI from "../utils/fetchWinstallAPI";
import { getRevalidateTime } from "../utils/revalidateCache";
import { getIconBase } from "../utils/runtimeConfig";
import {
  parseAppsListQuery,
  isAppsQueryPage,
  appsListPath,
  listScopeKey,
} from "../utils/parsePublisherQuery";
import Error from "../components/Error";
import DonateCard from "../components/DonateCard";
import SearchEmptyState from "../components/SearchEmptyState";
import { useAppsTotal } from "../ctx/appsTotalContext";
import { consumeSearchRecord } from "../utils/searchQueryRecord";
import { trackSearch } from "../utils/gtm";

export const PAGE_SIZE = 60;
export const FIRST_PAGE_SIZE = PAGE_SIZE - 1;
export const SHELF_AD_INDEX = 0;

function normalizeAppsPayload(payload) {
  if (!payload) return { items: [], total: 0, totalKnown: false, offset: 0, limit: 0 };

  if (Array.isArray(payload)) {
    return {
      items: payload,
      total: payload.length,
      totalKnown: false,
      offset: 0,
      limit: payload.length,
    };
  }

  if (Array.isArray(payload.items)) {
    return {
      items: payload.items,
      total: typeof payload.total === "number" ? payload.total : payload.items.length,
      totalKnown: typeof payload.total === "number",
      offset: typeof payload.offset === "number" ? payload.offset : 0,
      limit: typeof payload.limit === "number" ? payload.limit : payload.items.length,
    };
  }

  if (Array.isArray(payload.apps)) {
    return {
      items: payload.apps,
      total: typeof payload.total === "number" ? payload.total : payload.apps.length,
      totalKnown: typeof payload.total === "number",
      offset: typeof payload.offset === "number" ? payload.offset : 0,
      limit: typeof payload.limit === "number" ? payload.limit : payload.apps.length,
    };
  }

  if (Array.isArray(payload.data)) {
    return {
      items: payload.data,
      total: typeof payload.total === "number" ? payload.total : payload.data.length,
      totalKnown: typeof payload.total === "number",
      offset: typeof payload.offset === "number" ? payload.offset : 0,
      limit: typeof payload.limit === "number" ? payload.limit : payload.data.length,
    };
  }

  return { items: [], total: 0, totalKnown: false, offset: 0, limit: 0 };
}

function withIconUrls(items) {
  items.forEach((app) => {
    if (app.icon && !app.icon.startsWith("http") && !app.iconUrl) {
      const iconName = app.icon.replace(".png", "");
      app.iconUrl = `${getIconBase()}/icons/next/${iconName}.webp`;
      app.iconPng = `${getIconBase()}/icons/${iconName}.png`;
    }
  });
  return items;
}

function Store({ data, error, buildTime }) {
  const router = useRouter();
  const { setAppsTotal } = useAppsTotal();
  const initialNormalized = normalizeAppsPayload(data);
  const hasInitialItems = initialNormalized.items.length > 0;

  const [apps, setApps] = useState(() =>
    hasInitialItems ? withIconUrls(initialNormalized.items) : []
  );
  const [searchInput, setSearchInput] = useState();
  const [total, setTotal] = useState(() =>
    hasInitialItems ? initialNormalized.total : 0
  );
  const [totalKnown, setTotalKnown] = useState(() =>
    hasInitialItems ? initialNormalized.totalKnown : false
  );
  const [nextOffset, setNextOffset] = useState(() =>
    hasInitialItems
      ? initialNormalized.offset + initialNormalized.items.length
      : 0
  );
  const [clientError, setClientError] = useState("");
  const [loadedScope, setLoadedScope] = useState(() =>
    hasInitialItems ? "list" : null
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const listSessionRef = useRef(hasInitialItems);

  const queryFromRouter = Array.isArray(router.query?.q)
    ? router.query.q[0]
    : router.query?.q;
  const queryText =
    searchInput !== undefined && searchInput !== null
      ? searchInput
      : queryFromRouter || "";
  const listQuery = parseAppsListQuery(queryText);
  // Static HTML has no q; decide from the URL only after hydration to avoid mismatches.
  const robotsDirective =
    router.isReady && isAppsQueryPage(queryFromRouter) ? "noindex, follow" : undefined;
  const hasActiveQuery = listQuery.kind !== "list";
  const currentScope = listScopeKey(listQuery);
  const listReady = loadedScope === currentScope;
  const showLoadMore =
    listReady &&
    !isLoading &&
    !clientError &&
    totalKnown &&
    total > 0 &&
    apps.length < total;

  const loadApps = useCallback(async ({ parsed, offset, append, recordSearch = false }) => {
    const listQueryArg =
      parsed && parsed.kind ? parsed : parseAppsListQuery(parsed);
    setClientError("");

    const { response, error: fetchError } = await fetchWinstallAPI(
      appsListPath(listQueryArg, {
        offset,
        limit: offset === 0 && listQueryArg.kind === "list"
          ? FIRST_PAGE_SIZE
          : PAGE_SIZE,
      }),
      recordSearch ? { recordSearch: true } : undefined
    );

    if (fetchError) {
      if (!append) {
        setApps([]);
        setTotal(0);
        setTotalKnown(false);
        setNextOffset(0);
        setLoadedScope(listScopeKey(listQueryArg));
      }
      setClientError(fetchError);
      return { ok: false };
    }

    const normalized = normalizeAppsPayload(response);
    if (normalized.items.length) {
      withIconUrls(normalized.items);
    }

    setApps((prev) =>
      append ? [...prev, ...normalized.items] : normalized.items
    );
    setTotal(normalized.total);
    setTotalKnown(normalized.totalKnown);
    setNextOffset(normalized.offset + normalized.items.length);
    setLoadedScope(listScopeKey(listQueryArg));
    return { ok: true, total: normalized.total };
  }, []);

  useEffect(() => {
    if (!router.isReady) return;
    if (router.query.page == null && router.query.offset == null) return;

    const nextQuery = {};
    if (router.query.q) nextQuery.q = router.query.q;
    router.replace(
      { pathname: "/apps", query: nextQuery },
      undefined,
      { shallow: true }
    );
  }, [
    router,
    router.isReady,
    router.query.offset,
    router.query.page,
    router.query.q,
  ]);

  // Bare catalog total feeds the global nav search hint (same Context as home).
  useEffect(() => {
    if (listQuery.kind !== "list") return;
    if (!totalKnown || !(total > 0)) return;
    setAppsTotal(total);
  }, [listQuery.kind, totalKnown, total, setAppsTotal]);

  useEffect(() => {
    if (!router.isReady) return;

    let cancelled = false;
    const qRaw =
      searchInput !== undefined && searchInput !== null
        ? searchInput
        : router.query?.q;
    const q = Array.isArray(qRaw) ? qRaw[0] : qRaw || "";
    const scopeQuery = parseAppsListQuery(q);
    // Drop the one-shot mark before any await so a second effect run stays unmarked.
    const matchesPendingSearch = consumeSearchRecord({ pageQuery: q });
    const recordSearch = scopeQuery.kind === "search" && matchesPendingSearch;

    async function loadFirstBatch() {
      if (scopeQuery.kind === "list") {
        if (listSessionRef.current) {
          setIsLoading(false);
          return;
        }

        const normalized = normalizeAppsPayload(data);
        if (normalized.items.length && !buildTime) {
          withIconUrls(normalized.items);
          if (cancelled) return;
          listSessionRef.current = true;
          setApps(normalized.items);
          setTotal(normalized.total);
          setTotalKnown(normalized.totalKnown);
          setNextOffset(normalized.offset + normalized.items.length);
          setLoadedScope("list");
          setIsLoading(false);
          setIsLoadingMore(false);
          setClientError("");
          return;
        }
      } else {
        listSessionRef.current = false;
      }

      setIsLoading(true);
      setIsLoadingMore(false);
      setClientError("");
      setApps([]);
      setTotal(0);
      setTotalKnown(false);
      setNextOffset(0);

      const result = await loadApps({
        parsed: scopeQuery,
        offset: 0,
        append: false,
        recordSearch,
      });

      if (recordSearch) {
        if (result.ok) {
          trackSearch({ searchTerm: scopeQuery.q, resultCount: result.total });
        } else {
          trackSearch({ searchTerm: scopeQuery.q });
        }
      }

      if (cancelled) return;
      if (result.ok && scopeQuery.kind === "list") {
        listSessionRef.current = true;
      }
      setIsLoading(false);
    }

    loadFirstBatch();

    return () => {
      cancelled = true;
    };
    // currentScope drives reloads; q is read from the same render as scope
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router.isReady, currentScope, loadApps]);

  const handleSearch = (q) => {
    setSearchInput(q);
  };

  const handleLoadMore = async () => {
    if (isLoading || isLoadingMore || !showLoadMore) return;

    setIsLoadingMore(true);
    consumeSearchRecord({ pageQuery: queryText });
    await loadApps({
      parsed: listQuery,
      offset: nextOffset,
      append: true,
    });
    setIsLoadingMore(false);
  };

  const Title = () => (
    <>
      {!queryText && (
        <h1>
          All apps
          {totalKnown ? ` (${total.toLocaleString()})` : ""}
        </h1>
      )}
      {queryText && <h1>Search results for &quot;{queryText}&quot;</h1>}
    </>
  );

  // Query pages must keep noindex even when the API fails (e.g. crawlers blocked from the API).
  const errorRobotsMeta = robotsDirective ? (
    <Head>
      <meta key="robots" name="robots" content={robotsDirective} />
    </Head>
  ) : null;

  if (error) return <>{errorRobotsMeta}<Error detail={error} /></>;
  if (clientError) return <>{errorRobotsMeta}<Error detail={clientError} /></>;

  const gridClassName = `${styles.all} ${styles.storeList}`;
  const showSkeleton = isLoading && apps.length === 0;
  const showEmptySearch =
    listReady && !isLoading && hasActiveQuery && apps.length === 0;
  const showEmptyList =
    listReady && !isLoading && !hasActiveQuery && apps.length === 0;

  return (
    <div className={styles.page}>
      <MetaTags title="Apps - winstall" path="/apps" robots={robotsDirective} />

      <div className={styles.controls}>
        <Title />
      </div>

      <Search
        onSearch={handleSearch}
        label={"Search for apps"}
        placeholder={"Search apps..."}
        hideInput={Boolean(queryFromRouter)}
        asGlobalTrigger={!queryFromRouter}
      />

      {showSkeleton ? (
        <ShelfListSkeleton
          variant="app"
          gridClassName={gridClassName}
          label="Loading apps"
        />
      ) : showEmptySearch ? (
        <div className={searchStyles.emptyWrap}>
          <SearchEmptyState query={queryText} />
        </div>
      ) : showEmptyList ? (
        <p className={styles.status}>No apps to show</p>
      ) : apps.length > 0 ? (
        <>
          <ul className={gridClassName}>
            {apps.map((app, index) => (
              <React.Fragment
                key={app._id || app.id || app.packageId || app.name}
              >
                <SingleApp app={app} showSelectCheckbox />

                {!hasActiveQuery && index === SHELF_AD_INDEX && (
                  <DonateCard addMargin="" placement="apps-list" />
                )}
              </React.Fragment>
            ))}
          </ul>

          {showLoadMore && (
            <div className={styles.loadMoreWrap}>
              <button
                type="button"
                className={styles.loadMore}
                onClick={handleLoadMore}
                disabled={isLoadingMore}
              >
                {isLoadingMore ? "Loading…" : "Load more"}
              </button>
            </div>
          )}
        </>
      ) : null}

      <Footer />
    </div>
  );
}

export async function getStaticProps() {
  const { getPublicApiBase } = require("../utils/runtimeConfig");

  if (!getPublicApiBase()) {
    console.warn(
      "[getStaticProps /apps] Build-time: no API configured, will trigger ISR on first request"
    );
    return {
      props: {
        data: null,
        error: null,
        buildTime: true,
      },
      revalidate: 1,
    };
  }

  let { response, error } = await fetchWinstallAPI(
    `/apps?offset=0&limit=${FIRST_PAGE_SIZE}`
  );

  const items = normalizeAppsPayload(response).items;
  const hasData = items.length > 0;

  if (!hasData) {
    const revalidate = getRevalidateTime("apps", false);
    console.warn(
      `[getStaticProps /apps] Runtime: no data, will retry in ${revalidate}s`
    );
    return {
      props: {
        data: null,
        error: error || "Failed to load apps from API server",
      },
      revalidate,
    };
  }

  const revalidate = getRevalidateTime("apps", true);
  console.log(
    `[getStaticProps /apps] Success: ${items.length} apps, revalidate in ${revalidate}s`
  );

  return {
    props: {
      data: response ?? null,
    },
    revalidate,
  };
}

export default Store;
