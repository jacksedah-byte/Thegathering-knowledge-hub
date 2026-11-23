import { httpRouter } from "convex/server";
import { auth } from "./auth";
import { helloHttp, inboxHttp, queryHttp } from "./tgc";

const http = httpRouter();

auth.addHttpRoutes(http);

// The connection with GatherOS and the website (see tgc.ts).
http.route({ path: "/tgc/hello", method: "POST", handler: helloHttp });
http.route({ path: "/tgc/inbox", method: "POST", handler: inboxHttp });
http.route({ path: "/tgc/query", method: "POST", handler: queryHttp });

export default http;
