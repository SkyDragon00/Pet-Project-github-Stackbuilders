import Fastify from "fastify";
import { listOrgRepos } from "./github";
import { normalize, filterByStars, sortByUpdatedDesc, take, sumStars } from "./core/transforms";

export function buildApp() {
  const app = Fastify();
  const token = process.env.GITHUB_TOKEN; // optional

  // Root endpoint to show available endpoints
  app.get("/", async (req, reply) => {
    return {
      message: "GitHub StackBuilders API",
      endpoints: {
        "GET /org/:org/repos?minStars=5": "Get repositories with more than minStars stars (default: 5)",
        "GET /org/:org/latest?limit=5": "Get latest updated repositories (default: 5)",
        "GET /org/:org/star-sum": "Get sum of all repository stars"
      },
      example: {
        repos: "/org/stackbuilders/repos",
        latest: "/org/stackbuilders/latest",
        starSum: "/org/stackbuilders/star-sum"
      }
    };
  });

  // Health check endpoint
  app.get("/health", async (req, reply) => {
    return { status: "ok", timestamp: new Date().toISOString() };
  });

  app.get("/org/:org/repos", async (req) => {
    const org = (req.params as any).org;
    const minStars = Number((req.query as any).minStars ?? 5);
    const raw = await listOrgRepos(org, token);
    const repos = raw.map(normalize);
    return filterByStars(minStars)(repos);
  });

  app.get("/org/:org/latest", async (req) => {
    const org = (req.params as any).org;
    const limit = Number((req.query as any).limit ?? 5);
    const raw = await listOrgRepos(org, token);
    const repos = raw.map(normalize);
    return take(limit)(sortByUpdatedDesc(repos));
  });

  app.get("/org/:org/star-sum", async (req) => {
    const org = (req.params as any).org;
    const raw = await listOrgRepos(org, token);
    const repos = raw.map(normalize);
    return { org, totalStars: sumStars(repos) };
  });

  return app;
}