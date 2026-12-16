import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { PackageOpen, QrCode, ShieldAlert, ShieldX } from "lucide-react";
import SEO from "../component/SEO";
import { verifyProductCodeApi } from "../api/verify.api";
import { getProductImageUrl } from "../utils/productAdapter";
import "./Verify.css";

// Labels whose QR codes point at ragnutrition.in/<slug> (Routes/Route.jsx sends them here as ?from=<slug>)
const LABEL_NAMES = {
  biotin: "Biotin",
  calcium: "Calcium",
  "d3-k2": "D3 + K2",
  liver: "Liver",
  multivitamin: "Multivitamin",
  "omega-3": "Omega-3",
  pcos: "PCOS",
  "vitamin-c": "Vitamin C",
};

const LOADING_MS = 2000;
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

function ProductCard({ product }) {
  const image = getProductImageUrl({ displayImages: product?.image ? [product.image] : [] });
  return (
    <div className="flex flex-col sm:flex-row gap-5 items-center sm:items-start mt-6 p-4 rounded-2xl bg-[#faf7f3] border border-[#ebdcd2]">
      {image && (
        <img src={image} alt={product.name} className="w-32 h-32 object-contain rounded-xl bg-white border border-[#ebdcd2]" />
      )}
      <div className="text-center sm:text-left">
        <p className="site-eyebrow">Gomzi Nutrition</p>
        <h2 className="font-toma text-xl mt-1">{product.name}</h2>
        {product.variation && <p className="text-sm text-text-light mt-1">{product.variation}</p>}
        <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm mt-3">
          {product.batch_no && (
            <>
              <dt className="text-text-light">Batch no.</dt>
              <dd className="font-semibold">{product.batch_no}</dd>
            </>
          )}
          {product.mfg_date && (
            <>
              <dt className="text-text-light">Mfg. date</dt>
              <dd className="font-semibold">{formatDate(product.mfg_date)}</dd>
            </>
          )}
        </dl>
        {product.slug && (
          <Link to={`/product/${product.slug}`} className="inline-block text-sm font-bold text-primary mt-3 hover:underline">
            View product
          </Link>
        )}
      </div>
    </div>
  );
}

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

function VerificationStart({ labelName, invalid }) {
  return (
    <div className="verify-reveal flex flex-col items-center gap-4 text-center">
      {invalid ? (
        <ShieldX className="size-14 text-red-700" aria-hidden />
      ) : labelName ? (
        <div className="grid size-24 place-items-center rounded-full bg-bg-light text-primary">
          <PackageOpen className="size-12" strokeWidth={1.6} aria-hidden />
        </div>
      ) : <ScanIcon />}
      <div role={invalid ? "alert" : "status"}>
        <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
          {invalid ? "Invalid sticker code" : labelName ? `${labelName} label recognized` : "Ready to verify your pack"}
        </h2>
        <p className="mt-2 text-sm leading-6 text-text-light">
          {invalid
            ? "Please scan the unique QR code on your sticker again."
            : labelName
              ? "Scan the unique QR code on the sticker to verify this pack."
              : "Use your phone’s camera to scan the unique QR code on your pack."}
        </p>
      </div>
    </div>
  );
}

function Result({ result }) {
  if (result.status === "genuine" || result.status === "repeat") {
    const repeat = result.status === "repeat";
    return (
      <>
        <div className="flex flex-col items-center gap-4 text-center" role="status" aria-atomic="true">
          <VerifiedIcon />
          <div className="verify-reveal">
            <h2 className="text-xl font-bold tracking-tight text-green-700 sm:text-2xl">Your product is verified</h2>
            <p className="mt-2 text-sm text-text-light">Sticker code <b className="text-text">{result.code}</b></p>
          </div>
        </div>
        {repeat && (
          <div className="flex gap-3 mt-5 p-4 rounded-xl bg-[#fffbeb] border border-[#fde68a] text-sm leading-6" role="alert">
            <ShieldAlert className="w-5 h-5 text-[#b45309] shrink-0 mt-0.5" aria-hidden />
            <p>
              This code was first verified on <b>{formatDate(result.first_verified_at, true)}</b> and has been checked{" "}
              <b>{result.verify_count} times</b>. If you did not check it before, the code may have been copied. Please{" "}
              <Link to="/contact-us" className="font-bold underline">contact us</Link>.
            </p>
          </div>
        )}
        {result.product && <ProductCard product={result.product} />}
      </>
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
  const labelName = LABEL_NAMES[source];
  const checkCode = isComplete(code);
  const invalid = code !== null && !checkCode;
  const readLabel = code === null && Boolean(labelName);
  const [elapsed, setElapsed] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const autoChecked = useRef(false);

  useEffect(() => {
    if (!checkCode && !readLabel) return;
    const timer = window.setTimeout(() => setElapsed(true), LOADING_MS);
    // A verification increments the scan count. Only send it once, even in Strict Mode.
    if (checkCode && !autoChecked.current) {
      autoChecked.current = true;
      verifyProductCodeApi(code, source).then((response) => {
        const data = response?.data?.data;
        if (!data?.status || (data.code && data.code !== code)) {
          setError(CHECK_ERROR);
          return;
        }
        setResult({ ...data, code });
      }).catch((err) => setError(err?.response?.data?.message || CHECK_ERROR));
    }
    return () => window.clearTimeout(timer);
  }, [checkCode, readLabel, code, source]);

  if (!checkCode && (!readLabel || elapsed)) {
    return <VerificationStart labelName={labelName} invalid={invalid} />;
  }
  if (!elapsed || (!result && !error)) {
    return (
      <div className="flex flex-col items-center gap-4 text-center" role="status" aria-atomic="true">
        <ScanIcon />
        <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
          {checkCode ? "Verifying your product…" : "Reading product label…"}
        </h2>
        {checkCode && <p className="text-sm text-text-light">Sticker code <b className="text-text">{code}</b></p>}
      </div>
    );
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
  const from = (params.get("from") || "").toLowerCase();
  const source = Object.hasOwn(LABEL_NAMES, from) ? from : "";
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
          {source && <p>Gomzi Nutrition · {LABEL_NAMES[source]}</p>}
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
