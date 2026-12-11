import { NextResponse } from "next/server";

import { categoryQueryRedirectPath } from "./utils/categoryShelfPath.js";
import { isAppsQueryPage } from "./utils/parsePublisherQuery.js";

export const APPS_QUERY_ROBOTS = "noindex, follow";

function categoryProxy(request) {
  const url = request.nextUrl;
  const category = url.searchParams.get("category");
  const destination = categoryQueryRedirectPath(category);
  if (!destination) return NextResponse.next();

  url.pathname = destination;
  url.searchParams.delete("category");
  return NextResponse.redirect(url, 308);
}

function appsProxy(request) {
  const response = NextResponse.next();
  // /apps is static, so noindex for search/filter results must ride on the response header.
  if (isAppsQueryPage(request.nextUrl.searchParams.get("q"))) {
    response.headers.set("X-Robots-Tag", APPS_QUERY_ROBOTS);
  }
  return response;
}

export function proxy(request) {
  const { pathname } = request.nextUrl;
  if (pathname === "/category") return categoryProxy(request);
  if (pathname === "/apps") return appsProxy(request);
  return NextResponse.next();
}

export const config = {
  matcher: ["/category", "/apps"],
};
