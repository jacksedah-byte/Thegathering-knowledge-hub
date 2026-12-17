import { httpRouter } from "convex/server";
import { auth } from "./auth";
import { helloHttp, inboxHttp, queryHttp } from "./tgc";
import { feedHttp } from "./calendar";

const http = httpRouter();

auth.addHttpRoutes(http);

// The connection with GatherOS and the website (see tgc.ts).
http.route({ path: "/tgc/hello", method: "POST", handler: helloHttp });
http.route({ path: "/tgc/inbox", method: "POST", handler: inboxHttp });
http.route({ path: "/tgc/query", method: "POST", handler: queryHttp });

// A person's calendar subscription link (Google Calendar, Outlook, Apple Calendar).
http.route({ path: "/calendar.ics", method: "GET", handler: feedHttp });

export default http;
