import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Fastify from "fastify";
import fastifyStatic from "@fastify/static";

import { createRequire } from "node:module";
import { scramjetPath } from "@mercuryworkshop/scramjet/path";
import { server as wisp } from "@mercuryworkshop/wisp-js/server";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const staticRoot = path.join(__dirname, "dist");
const siteRoot = path.resolve(__dirname, "..");
const proxyPathPrefixes = [
	"/assets/",
	"/scram/",
	"/utils/",
	"/controller/",
	"/libcurl/",
	"/epoxy/",
	"/wisp/",
	"/~/"
];

const isProxyPath = (pathname: string): boolean =>
	pathname === "/proxy" ||
	pathname.startsWith("/proxy/") ||
	pathname === "/sw.js" ||
	proxyPathPrefixes.some(prefix => pathname.startsWith(prefix));

const isPublicSitePath = (pathname: string): boolean => {
	const segments = pathname.split("/").filter(Boolean);
	if (
		segments.some(segment => {
			const normalized = segment.toLowerCase();
			return (
				normalized === ".git" ||
				normalized === "node_modules" ||
				normalized === "geography" ||
				/^\.env(?:\.|$)/i.test(segment)
			);
		})
	) {
		return false;
	}

	const filename = path.posix.basename(pathname).toLowerCase();
	return (
		![
			"package.json",
			"package-lock.json",
			"pnpm-lock.yaml",
			"pnpm-workspace.yaml",
			"tsconfig.json",
			"vite.config.ts"
		].includes(filename) &&
		!/^(?:server|dev)\.(?:[cm]?js|[cm]?ts)$/i.test(filename) &&
		!/\.tsx?$/i.test(filename)
	);
};

const app = Fastify({
	logger: false,
	serverFactory(handler) {
		const server = http.createServer((req, res) => {
			handler(req, res);
		});

		server.on("upgrade", (req, socket, head) => {
			const wispPath = new URL(req.url ?? "/", "http://localhost")
				.pathname;
			if (wispPath === "/wisp/") {
				req.url = wispPath;
				wisp.routeRequest(req, socket, head);
				return;
			}
			socket.end();
		});

		return server;
	}
});

app.addHook("onSend", async (request, reply) => {
	const pathname = new URL(request.url, "http://localhost").pathname;
	if (!isProxyPath(pathname)) return;

	reply.header("Cross-Origin-Opener-Policy", "same-origin");
	reply.header("Cross-Origin-Embedder-Policy", "require-corp");
});

const require = createRequire(import.meta.url);
const dirOf = (specifier: string) => path.dirname(require.resolve(specifier));

await app.register(fastifyStatic, {
	root: staticRoot,
	wildcard: false,
	index: false,
	globIgnore: ["index.html"],
	setHeaders(reply, filePath) {
		if (path.basename(filePath).endsWith("sw.js")) {
			reply.header("Cache-Control", "no-cache");
		}
	}
});

await app.register(fastifyStatic, {
	root: scramjetPath,
	prefix: "/scram/",
	decorateReply: false
});
await app.register(fastifyStatic, {
	root: dirOf("@mercuryworkshop/scramjet-utils"),
	prefix: "/utils/",
	decorateReply: false
});
await app.register(fastifyStatic, {
	root: dirOf("@mercuryworkshop/scramjet-controller"),
	prefix: "/controller/",
	decorateReply: false
});
await app.register(fastifyStatic, {
	root: dirOf("@mercuryworkshop/libcurl-transport"),
	prefix: "/libcurl/",
	decorateReply: false
});
await app.register(fastifyStatic, {
	root: dirOf("@mercuryworkshop/epoxy-transport"),
	prefix: "/epoxy/",
	decorateReply: false
});

app.get("/", (_request, reply) => reply.sendFile("index.html", siteRoot));
app.get("/index.html", (_request, reply) => reply.sendFile("index.html", siteRoot));
app.get("/proxy", (_request, reply) => reply.redirect("/proxy/"));
app.get("/proxy/", (_request, reply) => reply.sendFile("index.html"));

await app.register(fastifyStatic, {
	root: siteRoot,
	prefix: "/",
	decorateReply: false,
	allowedPath: isPublicSitePath
});

const attempts = 20;
let port = Number(process.env.PORT) || 8080;

for (let attempt = 0; ; attempt++) {
	try {
		await app.listen({ port, host: "0.0.0.0" });
		break;
	} catch (error) {
		const code = (error as NodeJS.ErrnoException).code;
		if (code !== "EADDRINUSE" || attempt >= attempts) throw error;
		console.warn(`Port ${port} is in use, trying ${port + 1}...`);
		port += 1;
	}
}

process.send?.({ type: "listening", port });
console.log(
	process.env.BACKEND_ONLY
		? `Backend listening on http://localhost:${port}`
		: `Ale's Epik Education listening on http://localhost:${port}`
);

for (const signal of ["SIGINT", "SIGTERM"] as const) {
	process.on(signal, () => void app.close().then(() => process.exit(0)));
}
