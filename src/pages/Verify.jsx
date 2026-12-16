import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ShieldCheck, ShieldAlert, ShieldX, Loader2 } from "lucide-react";
import SEO from "../component/SEO";
import { verifyProductCodeApi } from "../api/verify.api";
import { getProductImageUrl } from "../utils/productAdapter";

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
      {image ? (
        <img src={image} alt={product.name} className="w-32 h-32 object-contain rounded-xl bg-white border border-[#ebdcd2]" />
      ) : (
        <div className="w-32 h-32 rounded-xl bg-white border border-[#ebdcd2]" />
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

function VerificationStatus({ loading = false, demo = false, code }) {
  return (
    <div className="flex flex-col items-center gap-3 text-center" role="status" aria-atomic="true">
      {demo && (
        <span className="rounded-full border border-amber-300 bg-amber-50 px-4 py-1 text-xs font-bold uppercase tracking-widest text-amber-900">
          Demo
        </span>
      )}
      {loading ? (
        <div className="rounded-full bg-bg-light p-4 text-primary">
          <Loader2 className="size-10 motion-safe:animate-spin" aria-hidden />
        </div>
      ) : (
        <div className="rounded-full bg-green-50 p-4 text-green-700">
          <ShieldCheck className="size-10" aria-hidden />
        </div>
      )}
      <h2 className={`text-xl font-bold tracking-tight sm:text-2xl ${loading ? "text-text" : "text-green-700"}`}>
        {loading ? "Verifying your product…" : "Your product is verified"}
      </h2>
      {demo ? (
        <p className="text-sm leading-6 text-text-light">
          This is a demo. No individual pack has been checked.
        </p>
      ) : (
        <p className="text-sm leading-6 text-text-light">
          Sticker code <span className="font-bold text-text">{code}</span>
        </p>
      )}
    </div>
  );
}

function Result({ result }) {
  if (result.status === "genuine" || result.status === "repeat") {
    const repeat = result.status === "repeat";
    return (
      <>
        <VerificationStatus code={result.code} />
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
    <div role="alert">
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

function Verification({ code, source }) {
  const demo = code === null;
  const [elapsed, setElapsed] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const autoChecked = useRef(false);

  const check = useCallback(async () => {
    setError("");
    try {
      const response = await verifyProductCodeApi(code, source);
      const data = response?.data?.data;
      if (!data?.status) {
        setError("We couldn’t verify this code right now. Please try again.");
        return;
      }
      setResult({ ...data, code });
    } catch (err) {
      setError(err?.response?.data?.message || "We couldn’t verify this code right now. Please try again.");
    }
  }, [code, source]);

  useEffect(() => {
    const timer = window.setTimeout(() => setElapsed(true), LOADING_MS);
    // A verification increments the scan count. Only send it once, even in Strict Mode.
    if (isComplete(code) && !autoChecked.current) {
      autoChecked.current = true;
      check();
    }
    return () => window.clearTimeout(timer);
  }, [code, check]);

  if (!demo && !isComplete(code)) {
    return (
      <p role="alert" className="text-center">
        This verification link has an invalid sticker code. Please scan the sticker again or{" "}
        <Link to="/contact-us" className="font-bold text-primary underline">contact us</Link>.
      </p>
    );
  }

  if (!elapsed || (!demo && !result && !error)) {
    return <VerificationStatus loading demo={demo} code={code} />;
  }
  if (demo) return <VerificationStatus demo />;
  if (error) {
    return (
      <div className="text-center">
        <p role="alert" className="text-red-700">{error}</p>
        <button type="button" className="site-button mt-4" onClick={check}>Try again</button>
      </div>
    );
  }
  return <Result result={result} />;
}

export default function Verify() {
  const [params] = useSearchParams();
  const source = (params.get("from") || "").toLowerCase();
  const labelName = Object.hasOwn(LABEL_NAMES, source) ? LABEL_NAMES[source] : null;
  // Only links without a code are demos. Never truncate a malformed code into a valid one.
  const code = params.get("code")?.toUpperCase().replace(/[\s-]/g, "") ?? null;

  return (
    <>
      <SEO
        title="Gomzi Nutrition product verification"
        description="View a product verification demo or scan a unique Gomzi Nutrition sticker link to check your pack."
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
          {labelName && <p>Gomzi Nutrition · {labelName}</p>}
        </div>
      </section>

      <section className="site-container py-10 md:py-14">
        <div className="site-surface max-w-xl mx-auto p-6 sm:p-8">
          <Verification key={JSON.stringify([source, code])} code={code} source={source} />
        </div>
      </section>
    </>
  );
}
