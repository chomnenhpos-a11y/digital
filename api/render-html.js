import fs from 'fs';
import path from 'path';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export default async function handler(req, res) {
  const rawShopCode = typeof req.query?.shopCode === 'string' ? req.query.shopCode.trim() : '';
  const apiDomain = (process.env.API_URL || process.env.VITE_API_URL || '').replace(/\/$/, '');

  let shopName = rawShopCode || 'Chomnenh Digital';
  let logoUrl = '/images/chomnenh.png';
  let bioShop = 'Full-featured e-commerce storefront...';

  if (rawShopCode && apiDomain) {
    try {
      const apiUrl = `${apiDomain}/api/settings?shop_code=${encodeURIComponent(rawShopCode)}`;
      const apiResponse = await fetch(apiUrl);

      if (apiResponse.ok) {
        const result = await apiResponse.json();

        if (result.data) {
          const setting = (result.data.shop && typeof result.data.shop === 'object')
            ? result.data.shop
            : (result.data.setting || result.data);

          if (setting.shop_code === rawShopCode || !setting.shop_code) {
            if (setting.shop_name) {
              shopName = setting.shop_name;
            }

            if (setting.logo) {
              const logoPath = setting.logo;
              logoUrl = logoPath.startsWith('http')
                ? logoPath
                : `${apiDomain}${logoPath.startsWith('/') ? '' : '/'}${logoPath}`;
            }

            if (setting.bio_shop) {
              bioShop = setting.bio_shop;
            }
          }
        }
      }
    } catch (error) {
      console.error("មិនអាចទាញទិន្នន័យពី API:", error);
    }
  }

  const filePath = path.join(process.cwd(), 'dist', 'index.html');

  try {
    let html = fs.readFileSync(filePath, 'utf8');
    const manifestUrl = rawShopCode
      ? `/api/manifest?site=home&shop_code=${encodeURIComponent(rawShopCode)}`
      : '/api/manifest?site=global';

    const safeManifestUrl = escapeHtml(manifestUrl);
    const safeLogoUrl = escapeHtml(logoUrl);
    const safeShopName = escapeHtml(shopName);
    const safeBioShop = escapeHtml(bioShop);

    const pwaTags = `
      <link rel="manifest" href="${safeManifestUrl}" />
      <link rel="apple-touch-icon" href="${safeLogoUrl}" />
      <meta name="apple-mobile-web-app-title" content="${safeShopName}" />
      <title>${safeShopName} - Chomnenh</title>
      <meta name="description" content="${safeBioShop}" />
      <meta property="og:title" content="${safeShopName} - Chomnenh" />
      <meta property="og:image" content="${safeLogoUrl}" />
    `;

    html = html.replace('</head>', `${pwaTags}</head>`);
    html = html.replace('<title>Chomnenh Digital</title>', '');

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.status(200).send(html);
  } catch {
    res.status(500).send('Error loading page');
  }
}
