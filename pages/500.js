import Error from "../components/Error";
import MetaTags from "../components/MetaTags";
import { getDocumentShellStaticProps } from "../utils/documentShellStaticProps";

export default function Custom500() {
  return (
    <>
      <MetaTags title="Something went wrong | winstall" />
      <Error />
    </>
  );
}

export async function getStaticProps() {
  return getDocumentShellStaticProps();
}
