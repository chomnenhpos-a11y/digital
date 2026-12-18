const DEFAULT_APP_NAME = "Chomnenh Digital";
const DEFAULT_SHORT_NAME = "Chomnenh";
const DEFAULT_ICON = "/images/chomnenh.png";

function getMimeType(url) {
  if (/\.jpe?g$/i.test(url)) return "image/jpeg";
  if (/\.webp$/i.test(url)) return "image/webp";
  if (/\.svg$/i.test(url)) return "image/svg+xml";
  return "image/png";
}

function normalizeSite(site, shopCode) {
  const value = String(site || "").trim().toLowerCase();
  if (value === "admin" || value === "global" || value === "home") {
    return value;
  }
  return shopCode ? "home" : "global";
}

export function buildSiteManifest({
  site,
  shopCode = "",
  shopName = "",
  logoUrl = DEFAULT_ICON,
  staffReff = "",
} = {}) {
  const resolvedSite = normalizeSite(site, shopCode);
  const safeShopCode = String(shopCode || "").trim();
  const safeShopName = String(shopName || "").trim();
  const resolvedLogo = logoUrl || DEFAULT_ICON;
  const iconType = getMimeType(resolvedLogo);

  const icons = [
    {
      src: resolvedLogo,
      sizes: "192x192",
      type: iconType,
      purpose: "any maskable",
    },
    {
      src: resolvedLogo,
      sizes: "512x512",
      type: iconType,
      purpose: "any maskable",
    },
  ];

  if (resolvedSite === "global") {
    return {
      id: "/",
      name: DEFAULT_APP_NAME,
      short_name: DEFAULT_SHORT_NAME,
      start_url: "/",
      scope: "/",
      display: "standalone",
      background_color: "#ffffff",
      theme_color: "#ffffff",
      icons: [
        {
          src: DEFAULT_ICON,
          sizes: "192x192",
          type: "image/png",
          purpose: "any maskable",
        },
        {
          src: DEFAULT_ICON,
          sizes: "512x512",
          type: "image/png",
          purpose: "any maskable",
        },
      ],
    };
  }

  if (resolvedSite === "admin") {
    const adminName = safeShopName
      ? `${safeShopName} Admin`
      : `${DEFAULT_SHORT_NAME} Admin`;
    const adminShortName = safeShopName || "Admin";
    return {
      id: "/admin/",
      name: adminName,
      short_name: adminShortName,
      start_url: "/admin",
      scope: "/",
      display: "standalone",
      background_color: "#ffffff",
      theme_color: "#44092e",
      icons,
    };
  }

  // Default: Storefront Home (/:shop_code/)
  const homeBasePath = safeShopCode ? `/${encodeURIComponent(safeShopCode)}/` : "/";
  const startUrl =
    safeShopCode && staffReff
      ? `${homeBasePath}?staff_reff=${encodeURIComponent(staffReff)}`
      : homeBasePath;
  const homeName = safeShopName || safeShopCode || DEFAULT_APP_NAME;

  return {
    id: homeBasePath,
    name: homeName,
    short_name: homeName,
    start_url: startUrl,
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons,
  };
}

export default async function handler(req, res) {
  const rawSite = typeof req.query?.site === "string" ? req.query.site : "";
  const rawShopCode =
    typeof req.query?.shop_code === "string" ? req.query.shop_code.trim() : "";
  const rawStaffReff =
    typeof req.query?.staff_reff === "string" ? req.query.staff_reff.trim() : "";

  const resolvedSite = normalizeSite(rawSite, rawShopCode);

  if (resolvedSite === "home" && !rawShopCode) {
    return res.status(400).json({ error: "Missing shop_code" });
  }

  const apiDomain = (
    process.env.API_URL ||
    process.env.VITE_API_URL ||
    ""
  ).replace(/\/$/, "");
  let shopName = rawShopCode;
  let logoUrl = DEFAULT_ICON;

  if (rawShopCode && resolvedSite !== "global" && apiDomain) {
    try {
      const apiUrl = `${apiDomain}/api/settings?shop_code=${encodeURIComponent(rawShopCode)}`;
      const apiResponse = await fetch(apiUrl);

      if (apiResponse.ok) {
        const result = await apiResponse.json();
        if (result.success && result.data) {
          const setting =
            result.data.shop && typeof result.data.shop === "object"
              ? result.data.shop
              : result.data.setting || result.data;

          if (setting.shop_name) {
            shopName = setting.shop_name;
          }
          if (setting.logo) {
            const logoPath = setting.logo;
            logoUrl = logoPath.startsWith("http")
              ? logoPath
              : `${apiDomain}${logoPath.startsWith("/") ? "" : "/"}${logoPath}`;
          }
        }
      }
    } catch (error) {
      console.error("Manifest: មិនអាចទាញទិន្នន័យពី API:", error);
    }
  }

  const manifest = buildSiteManifest({
    site: resolvedSite,
    shopCode: rawShopCode,
    shopName,
    logoUrl,
    staffReff: rawStaffReff,
  });

  res.setHeader("Content-Type", "application/manifest+json; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=300, s-maxage=300");
  return res.status(200).json(manifest);
}
