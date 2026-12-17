import test from "node:test";
import assert from "node:assert/strict";
import { buildSiteManifest } from "./manifest.js";

test("buildSiteManifest builds Global manifest referencing /", () => {
  const manifest = buildSiteManifest({ site: "global", shopCode: "MKS", shopName: "My Shop" });

  assert.equal(manifest.id, "/");
  assert.equal(manifest.start_url, "/");
  assert.equal(manifest.scope, "/");
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.name, "Chomnenh Digital");
  assert.equal(manifest.icons[0].src, "/images/chomnenh.png");
});

test("buildSiteManifest builds Admin manifest referencing /admin with shop branding when available", () => {
  const withShop = buildSiteManifest({
    site: "admin",
    shopCode: "MKS",
    shopName: "Ratha Shop",
    logoUrl: "https://cdn.example.com/ratha.png",
  });

  assert.equal(withShop.id, "/admin/");
  assert.equal(withShop.start_url, "/admin");
  assert.equal(withShop.scope, "/admin");
  assert.equal(withShop.display, "standalone");
  assert.equal(withShop.name, "Ratha Shop Admin");
  assert.equal(withShop.icons[0].src, "https://cdn.example.com/ratha.png");

  const withoutShop = buildSiteManifest({ site: "admin" });
  assert.equal(withoutShop.start_url, "/admin");
  assert.equal(withoutShop.name, "Chomnenh Admin");
  assert.equal(withoutShop.icons[0].src, "/images/chomnenh.png");
});

test("buildSiteManifest builds Storefront Home manifest referencing /:shop_code/ and optional staff_reff", () => {
  const home = buildSiteManifest({
    site: "home",
    shopCode: "MKS",
    shopName: "Ratha Shop",
    logoUrl: "https://cdn.example.com/ratha.webp",
  });

  assert.equal(home.id, "/MKS/");
  assert.equal(home.start_url, "/MKS/");
  assert.equal(home.scope, "/MKS/");
  assert.equal(home.name, "Ratha Shop");
  assert.equal(home.icons[0].type, "image/webp");

  const withRef = buildSiteManifest({
    site: "home",
    shopCode: "MKS",
    shopName: "Ratha Shop",
    staffReff: "STAFF01",
  });
  assert.equal(withRef.start_url, "/MKS/?staff_reff=STAFF01");
});
