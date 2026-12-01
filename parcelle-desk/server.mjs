import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(__dirname, "public");
const SAMPLE = path.join(__dirname, "sample", "lookup.json");
const PORT = Number(process.env.PORT || 8787);
const PLUIA_KEY = (process.env.PLUIA_API_KEY || "").trim();
const PLUIA = "https://pluia.fr/api/v1";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

function json(res, status, body) {
  const raw = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(raw);
}

async function readBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  if (!chunks.length) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return {};
  }
}

async function fetchJson(url, opts = {}, timeoutMs = 12000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(url, { ...opts, signal: ctrl.signal });
    const text = await r.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = { raw: text.slice(0, 500) };
    }
    return { ok: r.ok, status: r.status, data, headers: r.headers };
  } finally {
    clearTimeout(t);
  }
}

function haversineM(lon1, lat1, lon2, lat2) {
  const R = 6371000;
  const toR = (d) => (d * Math.PI) / 180;
  const dLat = toR(lat2 - lat1);
  const dLon = toR(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toR(lat1)) * Math.cos(toR(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

async function geocode(address) {
  const url = new URL("https://data.geopf.fr/geocodage/search");
  url.searchParams.set("q", address);
  url.searchParams.set("limit", "1");
  url.searchParams.set("index", "address");
  const r = await fetchJson(url);
  const f = r.data?.features?.[0];
  if (!r.ok || !f) {
    return { error: "Adresse introuvable", detail: r.data };
  }
  const [lon, lat] = f.geometry.coordinates;
  const p = f.properties || {};
  return {
    label: p.label || address,
    score: p.score ?? null,
    lon,
    lat,
    citycode: p.citycode || p.municipalitycode || null,
    ban_id: p.id || null,
    postcode: p.postcode || null,
    city: p.city || null,
    source: "geopf_geocodage",
  };
}

async function findParcel(lon, lat) {
  const geom = JSON.stringify({ type: "Point", coordinates: [lon, lat] });
  const url = new URL("https://apicarto.ign.fr/api/cadastre/parcelle");
  url.searchParams.set("geom", geom);
  url.searchParams.set("_limit", "5");
  const r = await fetchJson(url);
  const feats = r.data?.features || [];
  if (!feats.length) {
    return { error: "Parcelle introuvable à ce point", warning: "nearest_miss" };
  }
  // Prefer containing polygon; else first
  let best = feats[0];
  const p = best.properties || {};
  const idu =
    p.idu ||
    `${p.code_insee || ""}${p.prefixe || "000"}${p.section || ""}${String(p.numero || "").padStart(4, "0")}`;
  return {
    idu,
    commune: p.nom_com || p.commune || null,
    code_insee: p.code_insee || null,
    section: p.section || null,
    number: p.numero || null,
    area_m2: p.contenance ?? null,
    lon,
    lat,
    source: "apicarto_cadastre",
  };
}

async function getZoning(lon, lat) {
  const geom = JSON.stringify({ type: "Point", coordinates: [lon, lat] });
  const zoneUrl = new URL("https://apicarto.ign.fr/api/gpu/zone-urba");
  zoneUrl.searchParams.set("geom", geom);
  const docUrl = new URL("https://apicarto.ign.fr/api/gpu/document");
  docUrl.searchParams.set("geom", geom);
  const [z, d] = await Promise.all([fetchJson(zoneUrl), fetchJson(docUrl)]);
  const zf = z.data?.features?.[0]?.properties || null;
  const df = d.data?.features?.[0]?.properties || null;
  if (!zf && !df) return { error: "Pas de zonage GPU à ce point", source: "apicarto_gpu" };
  return {
    libelle: zf?.libelle || zf?.libellenat || null,
    typezone: zf?.typezone || null,
    libelong: zf?.libelong || null,
    document: df?.du_type || df?.name || df?.partition || null,
    urlfic: zf?.urlfic || df?.urlfic || null,
    datvalid: zf?.datvalid || df?.datvalid || null,
    source: "apicarto_gpu",
  };
}

async function getRisks(insee, lon, lat) {
  const out = { source: "georisques", commune: [], point: {} };
  if (insee) {
    const [risq, sis, radon] = await Promise.all([
      fetchJson(`https://georisques.gouv.fr/api/v1/gaspar/risques?code_insee=${insee}`),
      fetchJson(`https://georisques.gouv.fr/api/v1/zonage_sismique?code_insee=${insee}`),
      fetchJson(`https://georisques.gouv.fr/api/v1/radon?code_insee=${insee}`),
    ]);
    const list = risq.data?.data || risq.data || [];
    if (Array.isArray(list)) {
      out.commune = list
        .map((x) => x.libelle_risque_long || x.libelle_risque || x.risk || null)
        .filter(Boolean)
        .slice(0, 12);
    }
    const s = sis.data?.data?.[0] || sis.data?.[0];
    if (s) out.seisme = s.libelle_zone_sismicite || s.zone_sismicite || JSON.stringify(s).slice(0, 120);
    const rd = radon.data?.data?.[0] || radon.data?.[0];
    if (rd) out.radon = rd.classe_potentiel || rd.libelle || `classe ${rd.classe || "?"}`;
  }
  if (lon != null && lat != null) {
    const rga = await fetchJson(
      `https://georisques.gouv.fr/api/v1/rga?latlon=${lon},${lat}`
    );
    const g = rga.data?.data?.[0] || rga.data?.[0];
    if (g) out.point.argiles = g.exposition || g.niveau || g.libelle || null;
  }
  return out;
}

async function getDpe(banId) {
  if (!banId) return { error: "Pas d'identifiant BAN", source: "ademe" };
  const url = new URL(
    "https://data.ademe.fr/data-fair/api/v1/datasets/dpe03existant/lines"
  );
  url.searchParams.set("size", "5");
  url.searchParams.set("qs", `identifiant_ban:"${banId}"`);
  url.searchParams.set(
    "select",
    "etiquette_dpe,etiquette_ges,surface_habitable_logement,date_etablissement_dpe,type_batiment"
  );
  const r = await fetchJson(url);
  const rows = r.data?.results || [];
  if (!rows.length) return { count: 0, latest: null, source: "ademe" };
  const sorted = [...rows].sort((a, b) =>
    String(b.date_etablissement_dpe || "").localeCompare(String(a.date_etablissement_dpe || ""))
  );
  return { count: rows.length, latest: sorted[0], source: "ademe" };
}

function dvfCommuneCandidates(...codes) {
  const list = [];
  for (const raw of codes) {
    if (!raw) continue;
    const c = String(raw);
    list.push(c);
    // Parente → arrondissements connus (fichiers geo-dvf indexés par arr.)
    if (c === "75056") for (let i = 101; i <= 120; i++) list.push(`75${i}`);
    if (c === "69123") for (let i = 81; i <= 89; i++) list.push(`693${i}`);
    if (c === "13055") for (let i = 201; i <= 216; i++) list.push(`13${i}`);
  }
  return [...new Set(list)];
}

async function getSales(codeInsee, lon, lat, radiusM = 400, altInsee = null) {
  if ((!codeInsee && !altInsee) || lon == null || lat == null) {
    return { count: 0, items: [], source: "geo-dvf", reason: "params_manquants" };
  }
  const years = [2025, 2024, 2023];
  // Prefer arrondissement BAN code first when present
  const candidates = dvfCommuneCandidates(altInsee, codeInsee);
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 25000);
  try {
    let text = null;
    let used = null;
    let yearUsed = null;
    let lastStatus = null;
    outer: for (const year of years) {
      for (const code of candidates) {
        const dep = code.slice(0, 2) === "97" ? code.slice(0, 3) : code.slice(0, 2);
        const fileUrl = `https://files.data.gouv.fr/geo-dvf/latest/csv/${year}/communes/${dep}/${code}.csv`;
        const r = await fetch(fileUrl, { signal: ctrl.signal, redirect: "follow" });
        lastStatus = r.status;
        if (r.ok) {
          text = await r.text();
          used = code;
          yearUsed = year;
          break outer;
        }
      }
    }
    if (!text) {
      return { count: 0, items: [], source: "geo-dvf", reason: `http_${lastStatus}` };
    }
    const lines = text.split(/\r?\n/);
    if (lines.length < 2) return { count: 0, items: [], source: "geo-dvf" };
    const header = lines[0].split(",");
    const idx = Object.fromEntries(header.map((h, i) => [h.trim(), i]));
    const items = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(",");
      if (cols.length < 5) continue;
      const slon = parseFloat(cols[idx.longitude]);
      const slat = parseFloat(cols[idx.latitude]);
      if (!Number.isFinite(slon) || !Number.isFinite(slat)) continue;
      const dist = haversineM(lon, lat, slon, slat);
      if (dist > radiusM) continue;
      const valeur = parseFloat(cols[idx.valeur_fonciere]);
      const surface = parseFloat(cols[idx.surface_reelle_bati]);
      items.push({
        date: cols[idx.date_mutation] || null,
        valeur: Number.isFinite(valeur) ? valeur : null,
        type: cols[idx.type_local] || null,
        surface: Number.isFinite(surface) ? surface : null,
        distance_m: Math.round(dist),
      });
    }
    items.sort((a, b) => a.distance_m - b.distance_m);
    return {
      count: items.length,
      items: items.slice(0, 12),
      source: "geo-dvf",
      year: yearUsed,
      commune_file: used,
    };
  } catch (e) {
    return { count: 0, items: [], source: "geo-dvf", reason: String(e.message || e) };
  } finally {
    clearTimeout(t);
  }
}

async function pluiaHeaders() {
  return {
    Authorization: `Bearer ${PLUIA_KEY}`,
    Accept: "application/json",
    "Content-Type": "application/json",
  };
}

async function pluiaLookup(address, { analyze = false } = {}) {
  if (!PLUIA_KEY) {
    return {
      available: false,
      reason: "Ajoutez le secret PLUIA_API_KEY pour lire le règlement cité page par page.",
    };
  }
  const search = await fetchJson(
    `${PLUIA}/parcels/search?address=${encodeURIComponent(address)}&limit=3`,
    { headers: await pluiaHeaders() },
    20000
  );
  if (!search.ok) {
    return {
      available: false,
      reason: `Pluia search HTTP ${search.status}`,
      detail: search.data,
    };
  }
  const cand = search.data?.candidates?.[0];
  if (!cand?.idu) {
    return { available: false, reason: "Aucune parcelle Pluia pour cette adresse" };
  }
  const idu = cand.idu;
  const [zoning, constraints] = await Promise.all([
    fetchJson(`${PLUIA}/parcels/${encodeURIComponent(idu)}/zoning`, {
      headers: await pluiaHeaders(),
    }),
    fetchJson(`${PLUIA}/parcels/${encodeURIComponent(idu)}/constraints`, {
      headers: await pluiaHeaders(),
    }),
  ]);

  let rules = null;
  let dossier = null;
  if (analyze) {
    const existing = await fetchJson(
      `${PLUIA}/dossiers?idu=${encodeURIComponent(idu)}&limit=1`,
      { headers: await pluiaHeaders() }
    );
    const listed = existing.data?.items || existing.data?.dossiers || existing.data || [];
    const first = Array.isArray(listed) ? listed[0] : null;
    if (first?.id) {
      dossier = first;
    } else {
      const created = await fetchJson(
        `${PLUIA}/dossiers`,
        {
          method: "POST",
          headers: {
            ...(await pluiaHeaders()),
            "Idempotency-Key": `parcelle-desk-${idu}-${new Date().toISOString().slice(0, 10)}`,
            Prefer: "wait=45",
          },
          body: JSON.stringify({ idu }),
        },
        50000
      );
      if (created.status === 202) {
        return {
          available: true,
          idu,
          candidate: cand,
          zoning: zoning.data || null,
          constraints: constraints.data || null,
          processing: true,
          retry_after: 15,
          message: "Indexation / analyse en cours — relancez dans quelques secondes.",
        };
      }
      if (!created.ok) {
        return {
          available: true,
          idu,
          candidate: cand,
          zoning: zoning.data || null,
          constraints: constraints.data || null,
          analyze_error: created.data,
        };
      }
      dossier = created.data;
    }
    const dossierId = dossier.id || dossier.dossier_id;
    if (dossierId) {
      const rulesRes = await fetchJson(
        `${PLUIA}/dossiers/${encodeURIComponent(dossierId)}/rules?include=topics`,
        { headers: await pluiaHeaders() },
        20000
      );
      if (rulesRes.ok) rules = rulesRes.data;
    }
  }

  return {
    available: true,
    idu,
    candidate: cand,
    zoning: zoning.data || null,
    constraints: constraints.data || null,
    dossier: dossier
      ? { id: dossier.id || dossier.dossier_id, zone: dossier.zone || rules?.zone }
      : null,
    key_rules: (rules?.key_rules || []).map((r) => ({
      label: r.label,
      value: r.value || r.to_read || r.state,
      assertion_label: r.assertion_label || r.assertion,
      is_verified: !!r.is_verified,
      condition: r.condition || "",
      proof: {
        page: r.proof?.page || null,
        excerpt: r.proof?.excerpt || "",
        href: r.proof?.href || r.reference?.href || null,
      },
    })),
    notice: rules?.notice || null,
  };
}

async function buildLookup({ address, analyze = false, sample = false }) {
  if (sample || !address) {
    const raw = await fs.readFile(SAMPLE, "utf8");
    return JSON.parse(raw);
  }

  const geocodeRes = await geocode(address);
  if (geocodeRes.error) {
    return { ok: false, error: geocodeRes.error, geocode: geocodeRes };
  }

  const parcel = await findParcel(geocodeRes.lon, geocodeRes.lat);
  const insee = parcel.code_insee || geocodeRes.citycode;
  const lon = parcel.lon ?? geocodeRes.lon;
  const lat = parcel.lat ?? geocodeRes.lat;

  const [zoning, risks, dpe, sales, pluia] = await Promise.all([
    getZoning(lon, lat),
    getRisks(insee, lon, lat),
    getDpe(geocodeRes.ban_id),
    getSales(insee, lon, lat, 400, geocodeRes.citycode),
    pluiaLookup(address, { analyze }),
  ]);

  return {
    ok: true,
    sample: false,
    queried_at: new Date().toISOString(),
    query: { address, analyze: !!analyze },
    geocode: geocodeRes,
    parcel,
    zoning,
    risks,
    dpe,
    sales,
    pluia,
    links: {
      geoportail: "https://www.geoportail-urbanisme.gouv.fr/",
      urbasim: "https://maxpyroli.github.io/urbasim/",
      pluia: "https://pluia.fr",
      cadastre: parcel.idu
        ? `https://cadastre.data.gouv.fr/map?parcel=${encodeURIComponent(parcel.idu)}`
        : "https://cadastre.data.gouv.fr/map",
    },
    pluia_key_configured: Boolean(PLUIA_KEY),
  };
}

async function serveStatic(req, res, urlPath) {
  let rel = urlPath === "/" ? "/index.html" : urlPath;
  rel = path.normalize(rel).replace(/^(\.\.[/\\])+/, "");
  const file = path.join(PUBLIC, rel);
  if (!file.startsWith(PUBLIC)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }
  try {
    const data = await fs.readFile(file);
    const ext = path.extname(file);
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end("Not found");
  }
}

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url || "/", `http://${req.headers.host}`);

  try {
    if (req.method === "GET" && u.pathname === "/api/health") {
      return json(res, 200, {
        ok: true,
        pluia_key: Boolean(PLUIA_KEY),
        time: new Date().toISOString(),
      });
    }

    if (req.method === "GET" && u.pathname === "/api/sample") {
      const data = await buildLookup({ sample: true });
      return json(res, 200, data);
    }

    if (req.method === "POST" && u.pathname === "/api/lookup") {
      const body = await readBody(req);
      const address = String(body.address || "").trim();
      const analyze = Boolean(body.analyze);
      if (!address) return json(res, 400, { ok: false, error: "address required" });
      const data = await buildLookup({ address, analyze });
      return json(res, data.ok === false ? 404 : 200, data);
    }

    if (req.method === "GET" || req.method === "HEAD") {
      return serveStatic(req, res, u.pathname);
    }

    res.writeHead(405);
    res.end("Method not allowed");
  } catch (e) {
    console.error(e);
    json(res, 500, { ok: false, error: String(e.message || e) });
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`parcelle-desk on http://127.0.0.1:${PORT} (pluia=${Boolean(PLUIA_KEY)})`);
});
