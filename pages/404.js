import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import AppNotFound from "../components/AppNotFound";
import Error from "../components/Error";
import Footer from "../components/Footer";
import MetaTags from "../components/MetaTags";
import { appIdFromPath } from "../utils/appDetailResult";
import { getDocumentShellStaticProps } from "../utils/documentShellStaticProps";

export default function Custom404() {
  const { asPath } = useRouter();
  const [appId, setAppId] = useState("");

  // This page is prerendered without the requested path, so read it after mount.
  useEffect(() => {
    setAppId(appIdFromPath(asPath));
  }, [asPath]);

  if (appId) {
    return (
      <div>
        <MetaTags title="App not found | winstall" path={`/apps/${appId}`} />
        <AppNotFound packageId={appId} />
        <Footer />
      </div>
    );
  }

  return (
    <>
      <MetaTags title="Not found | winstall" />
      <Error notFound showRetry={false} />
    </>
  )
}

export async function getStaticProps() {
  return getDocumentShellStaticProps();
}
