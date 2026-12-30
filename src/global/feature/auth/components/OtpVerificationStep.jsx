import React, { useState, useEffect, useRef } from "react";
import { ArrowLeft, RefreshCw, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { authService } from "@/services/authService";
import { Swirling } from "@/components/swirling";
import Swal from "@/lib/alert";

const OTP_LENGTH = 6;

export const OtpVerificationStep = ({
  email,
  otpType = "LOGIN",
  initialResendSeconds = 60,
  onVerified,
  onBack,
  backLabel,
}) => {
  const { t } = useTranslation();
  const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(""));
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [countdown, setCountdown] = useState(Math.max(0, Number(initialResendSeconds) || 0));
  const inputRefs = useRef([]);

  const otpValue = digits.join("");

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (countdown <= 0) return undefined;
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const handleChange = (index, rawValue) => {
    const cleaned = rawValue.replace(/\D/g, "");
    if (!cleaned) {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      setErrorMessage("");
      return;
    }

    // Handle paste or autofill into a single input
    if (cleaned.length > 1) {
      const sliced = cleaned.slice(0, OTP_LENGTH).split("");
      setDigits((prev) => {
        const next = [...prev];
        for (let i = 0; i < OTP_LENGTH; i++) {
          next[i] = sliced[i] || "";
        }
        return next;
      });
      setErrorMessage("");
      const focusIdx = Math.min(sliced.length, OTP_LENGTH - 1);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    setDigits((prev) => {
      const next = [...prev];
      next[index] = cleaned;
      return next;
    });
    setErrorMessage("");

    if (index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    const pasted = (e.clipboardData?.getData("text") || "").replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (!pasted) return;
    e.preventDefault();
    const chars = pasted.split("");
    setDigits(Array.from({ length: OTP_LENGTH }, (_, i) => chars[i] || ""));
    setErrorMessage("");
    const focusIdx = Math.min(chars.length, OTP_LENGTH - 1);
    inputRefs.current[focusIdx]?.focus();
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    if (otpValue.length !== OTP_LENGTH) {
      setErrorMessage(t("auth.otp.invalidLength"));
      return;
    }

    setVerifying(true);
    setErrorMessage("");

    try {
      const response = await authService.verifyOtp({
        email,
        otp: otpValue,
        otpType,
      });

      if (onVerified) {
        onVerified(response);
      }
    } catch (error) {
      const msg = !error.response
        ? t("auth.networkError")
        : error.response.data?.error ||
          error.response.data?.message ||
          t("auth.otp.verifyFailed");
      setErrorMessage(msg);
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    if (countdown > 0 || resending) return;

    setResending(true);
    setErrorMessage("");

    try {
      const response = await authService.resendOtp({ email, otpType });
      const nextWait = response?.data?.resendAvailableInSeconds || 60;
      setCountdown(nextWait);
      setDigits(Array(OTP_LENGTH).fill(""));
      inputRefs.current[0]?.focus();

      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "success",
        text: t("auth.otp.resendSuccess"),
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    } catch (error) {
      const retryAfter = error.response?.data?.retryAfterSeconds;
      if (error.response?.status === 429 && retryAfter) {
        setCountdown(Number(retryAfter));
      }
      const msg = !error.response
        ? t("auth.networkError")
        : error.response.data?.error ||
          error.response.data?.message ||
          t("auth.otp.resendFailed");
      setErrorMessage(msg);
    } finally {
      setResending(false);
    }
  };

  return (
    <form onSubmit={handleVerify} className="space-y-3">
      <div className="text-center space-y-1">
        <h3 className="text-base font-bold text-pink-950">
          {t("auth.otp.title")}
        </h3>
        <p className="text-xs font-semibold text-pink-900 break-all">
          {t("auth.otp.sentTo")}: {email}
        </p>
      </div>

      <div>
        <div
          className="flex items-center justify-center gap-2"
          onPaste={handlePaste}
        >
          {digits.map((digit, index) => (
            <input
              key={index}
              ref={(el) => {
                inputRefs.current[index] = el;
              }}
              type="text"
              inputMode="numeric"
              autoComplete={index === 0 ? "one-time-code" : "off"}
              maxLength={OTP_LENGTH}
              value={digit}
              onChange={(e) => handleChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              disabled={verifying}
              aria-label={`OTP digit ${index + 1}`}
              className="w-11 h-12 text-center text-lg font-bold text-pink-950 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-pink-900/20 focus:border-pink-900 outline-none transition-all disabled:opacity-60"
            />
          ))}
        </div>

        {errorMessage && (
          <p className="text-xs text-red-500 mt-2 text-center font-medium">
            {errorMessage}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={verifying || otpValue.length !== OTP_LENGTH}
        className="w-full bg-[#88004d] hover:bg-[#66013f] text-white font-medium py-3 rounded-xl shadow-md shadow-[#c026d3]/20 transition-all flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed text-sm active:scale-[0.99]"
      >
        {verifying ? (
          <span className="flex items-center gap-2">
            <Swirling className="size-5 text-white animate-spin" />
            {t("auth.otp.verifying")}
          </span>
        ) : (
          <>
            <ShieldCheck size={16} />
            <span>{t("auth.otp.verifyButton")}</span>
          </>
        )}
      </button>

      <div className="space-y-1.5">
        <div className="flex items-center justify-end gap-2 text-xs">
          <button
            type="button"
            onClick={handleResend}
            disabled={countdown > 0 || resending || verifying}
            className="inline-flex items-center gap-1.5 font-semibold text-pink-900 hover:text-pink-950 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            <RefreshCw size={13} className={resending ? "animate-spin" : ""} />
            <span>
              {resending
                ? t("auth.otp.resending")
                : countdown > 0
                  ? t("auth.otp.resendIn", { seconds: countdown })
                  : t("auth.otp.resendCode")}
            </span>
          </button>
        </div>
      </div>
    </form>
  );
};
