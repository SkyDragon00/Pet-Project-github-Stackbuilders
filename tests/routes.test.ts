import { describe, it, expect, vi, beforeEach } from "vitest";
import { buildApp } from "../src/app";
import fs from "node:fs/promises";

// Mock the github module to use fixtures instead of real API calls
vi.mock("../src/github", () => ({
  listOrgRepos: vi.fn()
}));

import { listOrgRepos } from "../src/github";

describe("API Routes", () => {
  let app: ReturnType<typeof buildApp>;
  let mockRepos: any[];

  beforeEach(async () => {
    app = buildApp();
    // Load fixture data
    mockRepos = JSON.parse(
      await fs.readFile("fixtures/stackbuilders-repos.json", "utf8")
    );
    
    // Mock the listOrgRepos function to return fixture data
    vi.mocked(listOrgRepos).mockResolvedValue(mockRepos);
  });

  describe("GET /org/:org/repos", () => {
    it("returns repositories with more than default 5 stars", async () => {
      const response = await app.inject({
        method: "GET",
        url: "/org/stackbuilders/repos"
      });

      expect(response.statusCode).toBe(200);
      const repos = JSON.parse(response.body);
      
      // Should only return repos with > 5 stars
      expect(repos.length).toBe(6); // tutorialspoint, hapistrano, stache, dotenv-hs, cassava-conduit, inflections-hs
      expect(repos.every((r: any) => r.stars > 5)).toBe(true);
      
      // Check structure
      expect(repos[0]).toMatchObject({
        name: expect.any(String),
        stars: expect.any(Number),
        updatedAt: expect.any(String),
        url: expect.any(String)
      });
    });

    it("returns repositories with more than custom minimum stars", async () => {
      const response = await app.inject({
        method: "GET", 
        url: "/org/stackbuilders/repos?minStars=50"
      });

      expect(response.statusCode).toBe(200);
      const repos = JSON.parse(response.body);
      
      // Should only return repos with > 50 stars
      expect(repos.length).toBe(2); // tutorialspoint, hapistrano
      expect(repos.every((r: any) => r.stars > 50)).toBe(true);
    });

    it("calls listOrgRepos with correct organization", async () => {
      await app.inject({
        method: "GET",
        url: "/org/stackbuilders/repos"
      });

      expect(listOrgRepos).toHaveBeenCalledWith("stackbuilders", undefined);
    });
  });

  describe("GET /org/:org/latest", () => {
    it("returns last 5 updated repositories by default", async () => {
      const response = await app.inject({
        method: "GET",
        url: "/org/stackbuilders/latest"
      });

      expect(response.statusCode).toBe(200);
      const repos = JSON.parse(response.body);
      
      expect(repos.length).toBe(5);
      
      // Should be sorted by updatedAt in descending order
      for (let i = 1; i < repos.length; i++) {
        expect(new Date(repos[i-1].updatedAt) >= new Date(repos[i].updatedAt)).toBe(true);
      }
      
      // First repo should be the most recently updated
      expect(repos[0].name).toBe("tutorialspoint");
    });

    it("returns custom number of latest repositories", async () => {
      const response = await app.inject({
        method: "GET",
        url: "/org/stackbuilders/latest?limit=3"
      });

      expect(response.statusCode).toBe(200);
      const repos = JSON.parse(response.body);
      
      expect(repos.length).toBe(3);
      
      // Should still be sorted by updatedAt
      for (let i = 1; i < repos.length; i++) {
        expect(new Date(repos[i-1].updatedAt) >= new Date(repos[i].updatedAt)).toBe(true);
      }
    });
  });

  describe("GET /", () => {
    it("returns API documentation", async () => {
      const response = await app.inject({
        method: "GET",
        url: "/"
      });

      expect(response.statusCode).toBe(200);
      const result = JSON.parse(response.body);
      
      expect(result).toMatchObject({
        message: expect.any(String),
        endpoints: expect.any(Object),
        example: expect.any(Object)
      });
      
      expect(result.message).toBe("GitHub StackBuilders API");
    });
  });

  describe("GET /health", () => {
    it("returns health status", async () => {
      const response = await app.inject({
        method: "GET",
        url: "/health"
      });

      expect(response.statusCode).toBe(200);
      const result = JSON.parse(response.body);
      
      expect(result).toMatchObject({
        status: "ok",
        timestamp: expect.any(String)
      });
    });
  });

  describe("GET /org/:org/star-sum", () => {
    it("returns sum of all repository stars", async () => {
      const response = await app.inject({
        method: "GET",
        url: "/org/stackbuilders/star-sum"
      });

      expect(response.statusCode).toBe(200);
      const result = JSON.parse(response.body);
      
      expect(result).toMatchObject({
        org: "stackbuilders",
        totalStars: expect.any(Number)
      });
      
      // Calculate expected sum: 123+89+45+34+12+8+3+1 = 315
      expect(result.totalStars).toBe(315);
    });

    it("returns correct organization name in response", async () => {
      const response = await app.inject({
        method: "GET", 
        url: "/org/someorg/star-sum"
      });

      expect(response.statusCode).toBe(200);
      const result = JSON.parse(response.body);
      expect(result.org).toBe("someorg");
    });
  });
});