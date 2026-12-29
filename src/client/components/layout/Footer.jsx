import {
  FaFacebookF,
  FaInstagram,
  FaTelegramPlane,
  FaTiktok,
  FaYoutube,
  FaLinkedinIn,
  FaTwitter,
} from "react-icons/fa";
import { MapPin, Phone, Clock, Globe, Store, ArrowUpRight } from "lucide-react";

import Container from "./Container";
import { useParams } from "react-router-dom";
import { usePublicSettingsQuery } from "../../../queries/settings/useSettingQueries";
import { useTranslation } from "react-i18next";

function parseSocialMediaLinks(raw) {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function parseTimeMinutes(value) {
  if (!value || typeof value !== "string") return null;
  const match = value.trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes) || hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    return null;
  }
  return hours * 60 + minutes;
}

function formatShopTime(value) {
  if (!value || typeof value !== "string") return "";
  const match = value.trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return value.trim();
  const hours24 = Number(match[1]);
  const minutes = match[2];
  if (!Number.isFinite(hours24) || hours24 < 0 || hours24 > 23) {
    return `${match[1]}:${minutes}`;
  }
  const period = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 || 12;
  return `${hours12}:${minutes} ${period}`;
}

function getIsShopOpenNow(openTime, closeTime) {
  const openMin = parseTimeMinutes(openTime);
  const closeMin = parseTimeMinutes(closeTime);
  if (openMin === null && closeMin === null) return true; // 24 hours
  if (openMin === null || closeMin === null) return null;
  if (openMin === closeMin) return true;
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  if (closeMin > openMin) {
    return nowMin >= openMin && nowMin < closeMin;
  }
  return nowMin >= openMin || nowMin < closeMin;
}

export default function Footer() {
  const { t } = useTranslation();
  const { shop_code } = useParams();
  const { data: settingData, isLoading } = usePublicSettingsQuery(shop_code);
  const shopName = settingData?.shop_name || "Shop";
  const bioShop = settingData?.bio_shop || "Welcome to our shop!";
  const socialMediaLinks = parseSocialMediaLinks(settingData?.social_media);
  const openTime = settingData?.open_time || "";
  const closeTime = settingData?.close_time || "";
  const is24Hours = !openTime && !closeTime;
  const isShopOpenNow = getIsShopOpenNow(openTime, closeTime);

  const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/$/, "") || "";
  const supportURL = baseUrl + settingData?.support || "#";

  // Shop logo for the bottom-bar identity block (same logic as Header)
  const rawShopLogo = settingData?.logo;
  const shopLogoUrl = rawShopLogo
    ? rawShopLogo.startsWith("http")
      ? rawShopLogo
      : `${baseUrl}${rawShopLogo.startsWith("/") ? "" : "/"}${rawShopLogo}`
    : "";

  // Maps icon value strings (saved from GeneralSettings) to React icon components
  const socialIconMap = {
    telegram: <FaTelegramPlane size={16} className="text-white" />,
    facebook: <FaFacebookF size={16} className="text-white" />,
    tiktok: <FaTiktok size={16} className="text-white" />,
    instagram: <FaInstagram size={16} className="text-white" />,
    twitter: <FaTwitter size={16} className="text-white" />,
    youtube: <FaYoutube size={16} className="text-white" />,
    linkedin: <FaLinkedinIn size={16} className="text-white" />,
    website: <Globe size={16} className="text-white" />,
    "fa-telegram": <FaTelegramPlane size={16} className="text-white" />,
    "fa-facebook": <FaFacebookF size={16} className="text-white" />,
    "fa-tiktok": <FaTiktok size={16} className="text-white" />,
    "fa-instagram": <FaInstagram size={16} className="text-white" />,
    "fa-twitter": <FaTwitter size={16} className="text-white" />,
    "fa-youtube": <FaYoutube size={16} className="text-white" />,
    "fa-linkedin": <FaLinkedinIn size={16} className="text-white" />,
    "fa-globe": <Globe size={16} className="text-white" />,
  };

  return (
    <footer className="bg-white text-slate-300 pt-8 pb-4 mt-8 border-t flex-col">
      <Container>
        <div className="flex flex-wrap justify-between gap-x-8 gap-y-10 mb-5">
          {/* ================= DEVELOPED BY (moved from bottom bar) ================= */}
          <div className="space-y-1 w-full sm:w-[calc(50%-1rem)] lg:w-[260px]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
              {t("footer.developedBy", "Developed by")}
            </p>

            <a
              href="https://www.facebook.com/share/1CcNFUiYWy/?mibextid=wwXIfr"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Chomnenh Digital"
              title="Chomnenh Digital"
              className="group inline-flex items-center gap-2.5 rounded border border-slate-200 bg-white p-2.5 pr-3 shadow-sm transition-all duration-200 hover:border-blue-200 hover:shadow-md hover:-translate-y-0.5"
            >
              <img
                src="/images/chomnenh.png"
                alt="Chomnenh Digital logo"
                loading="lazy"
                className="w-10 h-10 rounded object-cover shadow-sm ring-1 ring-slate-200"
              />

              <span className="leading-tight">
                <span className="flex items-center gap-1 text-sm font-extrabold tracking-tight text-blue-700 transition-colors group-hover:text-blue-800">
                  Chomnenh <span className="text-[#eab308]">Digital</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 opacity-0 -translate-x-0.5 translate-y-0.5 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 group-hover:translate-y-0 group-hover:text-blue-500" />
                </span>

                <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400 mt-0.5">
                  Menu System
                </span>
              </span>
            </a>

             <div className="flex gap-4 text-xs text-slate-500">
              <a
                href="https://www.facebook.com/share/1CcNFUiYWy/?mibextid=wwXIfr"
                className="hover:text-black transition-colors"
              >
                {t("footer.privacy")}
              </a>
              <a
                href="https://www.facebook.com/share/1CcNFUiYWy/?mibextid=wwXIfr"
                className="hover:text-black transition-colors"
              >
                {t("footer.terms")}
              </a>
            </div> 
          </div>

          <div className="w-full sm:w-[calc(50%-1rem)] lg:w-auto">
            <h4 className="font-semibold text-red-900 mb-3 text-sm uppercase tracking-wider">
              {t("footer.contact")}
            </h4>
            <ul className="text-sm space-y-2 text-black">
              <li className="flex items-start gap-2.5">
                <MapPin size={18} className="text-red-500 dark:text-[#5092D5] shrink-0 mt-0.5" />
                <span>{settingData?.address || t("footer.phnomPenh")}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone size={18} className="text-red-500 dark:text-[#5092D5] shrink-0" />
                <a
                  href={settingData?.phone ? `tel:${settingData.phone}` : "tel:+855886677456"}
                  className="hover:text-red-900 dark:hover:text-[#5092D5] transition-colors"
                >
                  {settingData?.phone || "+855 88 667 7456"}
                </a>
              </li>
              <li className="flex items-center gap-2 pt-0.5">
                <Clock size={16} className="text-red-500 dark:text-[#5092D5] shrink-0" />
                <span className="inline-flex flex-wrap items-center gap-2">
                  <span>
                    {is24Hours
                      ? t("footer.open24Hours", "Open 24 Hours")
                      : `Opening ${formatShopTime(openTime) || "--:--"} - ${formatShopTime(closeTime) || "--:--"}`}
                  </span>
                </span>
              </li>
            </ul>
          </div>
          
          <div className="w-full sm:w-[calc(50%-1rem)] lg:w-auto">
            <h4 className="font-semibold text-red-900 mb-3 text-sm uppercase tracking-wider">
              {t("footer.additionalInfo")}
            </h4>
            <ul className="text-sm space-y-2 text-black">
              <li>
                <a
                  href={supportURL || "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  download={false}
                  className="text-black hover:text-red-900 transition-colors duration-150 block"
                >
                  {t("footer.howToOrder")}
                </a>
              </li>
              <li>
                <a
                  href={supportURL || "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  download={false}
                  className="text-black hover:text-red-900 transition-colors duration-150 block"
                >
                  {t("footer.shippingPolicy")}
                </a>
              </li>
                 {socialMediaLinks.length > 0 && (
                <li className="flex flex-wrap items-center gap-2.5 pt-1">
                  {socialMediaLinks.map((social, index) => (
                    <a
                      key={index}
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={social.title}
                      title={social.title}
                      className="w-7 h-7 rounded bg-red-600 dark:bg-[#5092D5] flex items-center justify-center text-white transition-all duration-200 hover:bg-red-700 dark:hover:bg-[#3d7fc2] hover:shadow-md hover:shadow-red-900/20 active:scale-95"
                    >
                      {socialIconMap[social.icon] ?? (
                        <Globe size={16} className="text-white" />
                      )}
                    </a>
                  ))}
                </li>
              )}
              
            </ul>
          </div>
        </div>
      </Container>

      {/* ================= SHOP NAME + BIO + COPYRIGHT ================= */}
      <div className="border-t border-slate-200 pt-2 pb-1">
        <Container className="flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            {/* Shop identity */}
            <div className="flex flex-col items-center gap-2 sm:items-start">
              <div className="flex items-center gap-2.5">
                <span className="font-bold text-base text-red-900 leading-khmer">
                  {isLoading ? "..." : shopName}
                </span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed max-w-md text-center sm:text-left line-clamp-2">
                {bioShop}
              </p>
            </div>

            <p className="text-[11px] text-slate-400 text-center sm:text-right">
              {t("footer.copyright", { year: new Date().getFullYear() })}
            </p>
          </div>
        </Container>
      </div>
    </footer>
  );
}
