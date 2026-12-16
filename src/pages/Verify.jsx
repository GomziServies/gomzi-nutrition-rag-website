import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { QrCode, ShieldAlert, ShieldX } from "lucide-react";
import SEO from "../component/SEO";
import { verifyProductCodeApi } from "../api/verify.api";
import { LABEL_QR_SLUGS } from "../config/productLabels";
import "./Verify.css";

const LOADING_MS = 2500;
const CHECK_ERROR = "We couldn’t verify this code right now. Please try again.";
const normalizeCode = (value) => value.toUpperCase().replace(/[\s-]/g, "");

// Full code as printed: CP + 4 characters (our codes never contain 0/O or 1/I/L)
const isComplete = (value) => /^CP[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{4}$/.test(value);

const formatDate = (value, withTime = false) => {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
};

function ScanIcon() {
  return (
    <div className="verify-scanner relative grid size-24 place-items-center rounded-full bg-bg-light text-primary" aria-hidden>
      <QrCode className="size-11" strokeWidth={1.7} />
    </div>
  );
}

function VerifiedIcon() {
  return (
    <div className="verify-shield relative grid size-24 place-items-center rounded-full bg-green-50 text-green-700" aria-hidden>
      <svg viewBox="0 0 48 48" className="size-14" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
        <path pathLength="1" d="M24 4C29 8 34 10 40 11V23C40 33 34 40 24 44C14 40 8 33 8 23V11C14 10 19 8 24 4Z" />
        <path pathLength="1" d="m17 24 5 5 10-11" />
      </svg>
    </div>
  );
}

export function Confirmation({ pack = false, children }) {
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <div className="flex flex-col items-center gap-4 text-center" role="status" aria-atomic="true">
        <VerifiedIcon />
        <h2 className="verify-reveal text-xl font-bold tracking-tight text-green-700 sm:text-2xl">
          {pack ? "Your product is verified" : "Your product link is verified"}
        </h2>
      </div>
      {children}
      <Link to="/" className="site-button verify-reveal mt-2" style={{ animationDelay: "350ms" }}>
        Back to Home
      </Link>
    </div>
  );
}

function InvalidLink({ invalidCode }) {
  return (
    <div className="verify-reveal flex flex-col items-center gap-4 text-center" role="alert">
      <ShieldX className="size-14 text-red-700" aria-hidden />
      <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
        {invalidCode ? "Invalid sticker code" : "Unrecognized verification link"}
      </h2>
      <p className="text-sm leading-6 text-text-light">Please scan the QR code on your pack again.</p>
    </div>
  );
}

function Result({ result }) {
  if (result.status === "genuine" || result.status === "repeat") {
    const repeat = result.status === "repeat";
    return (
      <Confirmation pack>
        {repeat && (
          <div className="flex gap-3 mt-1 p-4 rounded-xl bg-[#fffbeb] border border-[#fde68a] text-left text-sm leading-6" role="alert">
            <ShieldAlert className="w-5 h-5 text-[#b45309] shrink-0 mt-0.5" aria-hidden />
            <p>
              This code was first verified on <b>{formatDate(result.first_verified_at, true)}</b> and has been checked{" "}
              <b>{result.verify_count} times</b>. If you did not check it before, the code may have been copied. Please{" "}
              <Link to="/contact-us" className="font-bold underline">contact us</Link>.
            </p>
          </div>
        )}
      </Confirmation>
    );
  }

  const blocked = result.status === "blocked";
  return (
    <div role="alert" className="verify-reveal">
      <div className="flex items-center gap-3">
        <ShieldX className="w-10 h-10 text-[#dc2626] shrink-0" aria-hidden />
        <div>
          <h2 className="font-toma text-2xl text-[#dc2626]">{blocked ? "Code withdrawn" : "Code not found"}</h2>
          <p className="text-sm text-text-light">
            {blocked
              ? `Code ${result.code} has been withdrawn by Gomzi Nutrition.`
              : `We could not find code ${result.code}. Please check the code on your pack.`}
          </p>
        </div>
      </div>
      <p className="text-sm leading-6 mt-5">
        If the code is correct, this may not be a genuine Gomzi Nutrition product. Please do not consume it and{" "}
        <Link to="/contact-us" className="font-bold text-primary underline">contact us</Link> with a photo of the pack.
      </p>
    </div>
  );
}

function Verification({ code, source, onRetry }) {
  const checkCode = isComplete(code);
  const invalid = code !== null && !checkCode;
  const [elapsed, setElapsed] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const autoChecked = useRef(false);

  useEffect(() => {
    if (invalid) return;
    const timer = window.setTimeout(() => setElapsed(true), LOADING_MS);
    // A verification increments the scan count. Only send it once, even in Strict Mode.
    if (checkCode && !autoChecked.current) {
      autoChecked.current = true;
      verifyProductCodeApi(code, LABEL_QR_SLUGS.includes(source) ? source : "").then((response) => {
        const data = response?.data?.data;
        if (!data?.status || (data.code && data.code !== code)) {
          setError(CHECK_ERROR);
          return;
        }
        setResult({ ...data, code });
      }).catch((err) => setError(err?.response?.data?.message || CHECK_ERROR));
    }
    return () => window.clearTimeout(timer);
  }, [checkCode, invalid, code, source]);

  if (invalid) return <InvalidLink invalidCode />;
  if (!elapsed || (checkCode && !result && !error)) {
    return (
      <div className="flex flex-col items-center gap-4 text-center" role="status" aria-atomic="true">
        <ScanIcon />
        <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
          {checkCode ? "Verifying your product…" : "Checking QR code link…"}
        </h2>
      </div>
    );
  }
  if (!checkCode) {
    // Shared QR destinations identify a storefront link. Only a sticker code identifies a pack.
    const official = ["https://ragnutrition.in", "https://www.ragnutrition.in"].includes(window.location.origin);
    const knownLabel = !source || LABEL_QR_SLUGS.includes(source);
    return (official || import.meta.env.DEV) && knownLabel ? <Confirmation /> : <InvalidLink />;
  }
  if (error) {
    return (
      <div className="text-center">
        <p role="alert" className="text-red-700">{error}</p>
        <button type="button" className="site-button mt-4" onClick={onRetry}>Try again</button>
      </div>
    );
  }
  return <Result result={result} />;
}

export default function Verify() {
  const [params] = useSearchParams();
  const [attempt, setAttempt] = useState(0);
  const source = (params.get("from") || "").toLowerCase();
  const code = params.has("code") ? normalizeCode(params.get("code")) : null;

  return (
    <>
      <SEO
        title="Gomzi Nutrition product verification"
        description="Scan your Gomzi Nutrition pack’s unique QR code to verify your product."
        url="/verify"
      />
      <section className="site-page-heading">
        <div className="site-container">
          <nav aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <span>Verify product</span>
          </nav>
          <h1>Product verification</h1>
        </div>
      </section>

      <section className="site-container py-10 md:py-14">
        <div className="site-surface max-w-xl mx-auto p-6 sm:p-8">
          <Verification
            key={JSON.stringify([source, code, attempt])}
            code={code}
            source={source}
            onRetry={() => setAttempt((value) => value + 1)}
          />
        </div>
      </section>
    </>
  );
}
