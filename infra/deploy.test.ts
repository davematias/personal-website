import { describe, expect, it } from "vitest";

import { isLiveFunctionReady } from "./deploy.ts";
import {
  APP_NAME,
  APP_TAG_KEY,
  MANAGED_TAG_KEY,
  deploymentTagList,
  deploymentTags,
  websiteResourceNames,
} from "./resources.ts";

describe("isLiveFunctionReady", () => {
  it("accepts published LIVE-stage statuses, including the initial UNASSOCIATED state", () => {
    expect(isLiveFunctionReady("UNASSOCIATED")).toBe(true);
    expect(isLiveFunctionReady("ASSOCIATED")).toBe(true);
    expect(isLiveFunctionReady("DEPLOYED")).toBe(true);
  });

  it("rejects unpublished, transitional, invalid, and missing statuses", () => {
    expect(isLiveFunctionReady("UNPUBLISHED")).toBe(false);
    expect(isLiveFunctionReady("PUBLISHING")).toBe(false);
    expect(isLiveFunctionReady("INVALID")).toBe(false);
    expect(isLiveFunctionReady(undefined)).toBe(false);
  });
});

describe("websiteResourceNames", () => {
  it("names resources for the personal website deployment in one AWS account", () => {
    expect(websiteResourceNames("123456789012")).toEqual({
      assetsBucket: "personal-website-assets-123456789012",
      tagCacheTable: "personal-website-tag-cache",
      revalidationQueue: "personal-website-revalidation.fifo",
      revalidationDlq: "personal-website-revalidation-dlq.fifo",
      role: "personal-website-lambda-role",
      serverFunction: "personal-website-server",
      imageFunction: "personal-website-image",
      revalidationFunction: "personal-website-revalidation",
      distributionComment: "personal-website",
      s3Oac: "personal-website-s3",
      lambdaOac: "personal-website-lambda",
      redirectFunction: "personal-website-redirect",
    });
  });

  it("rejects invalid account ids", () => {
    expect(() => websiteResourceNames("123")).toThrow(/Invalid AWS account id/);
  });

  it("tags resources as managed by this deployment", () => {
    expect(APP_NAME).toBe("personal-website");
    expect(deploymentTags()).toEqual({
      [MANAGED_TAG_KEY]: "true",
      [APP_TAG_KEY]: "personal-website",
    });
    expect(deploymentTagList()).toEqual([
      { Key: "personal-website:managed", Value: "true" },
      { Key: "personal-website:app", Value: "personal-website" },
    ]);
  });
});
