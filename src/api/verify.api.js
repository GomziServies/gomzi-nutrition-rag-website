import api from "./axios";

/** Checks a sticker code. `source` is the label the QR came from (e.g. "biotin"), if any. */
export const verifyProductCodeApi = (code, source) =>
  api.post("/public/v1/product-verify", { code, source: source || undefined });
