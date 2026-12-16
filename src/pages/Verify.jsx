import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ShieldCheck, ShieldAlert, ShieldX, Loader2, Search } from "lucide-react";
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

/** Upper-cases what the customer types and drops spaces, dashes and symbols. The customer types the full code. */
const cleanCode = (value) =>
  String(value || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);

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

function Result({ result }) {
  if (result.status === "genuine" || result.status === "repeat") {
    const repeat = result.status === "repeat";
    return (
      <div className="site-surface p-6 sm:p-8 mt-6" role="status">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-10 h-10 text-[#15803d] shrink-0" aria-hidden />
          <div>
            <h2 className="font-toma text-2xl text-[#15803d]">Genuine product</h2>
            <p className="text-sm text-text-light">
              Code <span className="font-bold text-text">{result.code}</span> is an original Gomzi Nutrition code.
            </p>
          </div>
        </div>
        {repeat && (
          <div className="flex gap-3 mt-5 p-4 rounded-xl bg-[#fffbeb] border border-[#fde68a] text-sm leading-6">
            <ShieldAlert className="w-5 h-5 text-[#b45309] shrink-0 mt-0.5" aria-hidden />
            <p>
              This code was first verified on <b>{formatDate(result.first_verified_at, true)}</b> and has been checked{" "}
              <b>{result.verify_count} times</b>. If you did not check it before, the code may have been copied. Please{" "}
              <Link to="/contact-us" className="font-bold underline">contact us</Link>.
            </p>
          </div>
        )}
        {result.product && <ProductCard product={result.product} />}
      </div>
    );
  }

  const blocked = result.status === "blocked";
  return (
    <div className="site-surface p-6 sm:p-8 mt-6" role="alert">
      <div className="flex items-center gap-3">
        <ShieldX className="w-10 h-10 text-[#dc2626] shrink-0" aria-hidden />
        <div>
          <h2 className="font-toma text-2xl text-[#dc2626]">{blocked ? "Code withdrawn" : "Code not found"}</h2>
          <p className="text-sm text-text-light">
            {blocked
              ? `Code ${result.code} has been withdrawn by Gomzi Nutrition.`
              : `We could not find code ${result.code}. Please check you typed it exactly as printed.`}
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

export default function Verify() {
  const [params] = useSearchParams();
  const source = (params.get("from") || "").toLowerCase();
  const labelName = LABEL_NAMES[source];
  const [code, setCode] = useState(() => cleanCode(params.get("code") || ""));
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const autoChecked = useRef(false);

  const check = async (value) => {
    if (!isComplete(value)) {
      setError("Enter the full 6-character code printed on the sticker, starting with CP (e.g. CP7K3M).");
      return;
    }
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = await verifyProductCodeApi(value, source);
      setResult(res?.data?.data || null);
    } catch (err) {
      setError(err?.response?.data?.message || "Could not check the code right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // A sticker link (?code=CP7K3M) checks straight away
  useEffect(() => {
    if (autoChecked.current) return;
    autoChecked.current = true;
    const fromLink = cleanCode(params.get("code") || "");
    if (isComplete(fromLink)) check(fromLink);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <SEO
        title="Verify your Gomzi Nutrition product"
        description="Check that your Gomzi Nutrition supplement is genuine. Enter the unique code printed on the sticker on your pack."
        url="/verify"
      />
      <section className="site-page-heading">
        <div className="site-container">
          <nav aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <span>Verify product</span>
          </nav>
          <h1>Verify your product</h1>
          <p>
            {labelName ? `You scanned the ${labelName} pack. ` : ""}
            Every genuine Gomzi Nutrition pack has a sticker with a unique 6-character code starting with CP. Enter it
            below to check your product is original.
          </p>
        </div>
      </section>

      <section className="site-container py-10 md:py-14">
        <div className="max-w-xl mx-auto">
          <form
            className="site-form site-surface p-6 sm:p-8"
            onSubmit={(e) => {
              e.preventDefault();
              check(code);
            }}
          >
            <label htmlFor="verify-code" className="block text-sm font-bold mb-2">
              Code on the sticker
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                id="verify-code"
                value={code}
                onChange={(e) => {
                  setCode(cleanCode(e.target.value));
                  setError("");
                }}
                inputMode="text"
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                maxLength={10}
                placeholder="e.g. CP7K3M"
                aria-describedby="verify-help"
                className="flex-1 rounded-xl border border-[#ebdcd2] px-4 text-2xl font-bold tracking-[0.35em] uppercase text-center sm:text-left"
              />
              <button type="submit" className="site-button" disabled={loading || code.length < 6}>
                {loading ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : <Search className="w-4 h-4" aria-hidden />}
                {loading ? "Checking…" : "Verify"}
              </button>
            </div>
            <p id="verify-help" className="text-xs text-text-light mt-3">
              Type the full code from the sticker, including CP. Codes never use the letters O, I or L, or the digits 0 and 1.
            </p>
            {error && (
              <p className="text-sm text-[#dc2626] mt-3" role="alert">
                {error}
              </p>
            )}
          </form>

          {result && <Result result={result} />}
        </div>
      </section>
    </>
  );
}
