/**
 * Malta & Gozo localities with their primary post code.
 * Used purely as a typing helper on checkout — the customer can always
 * type a free-form area and edit the post code.
 */
export type Locality = { name: string; postcode: string };

export const MALTA_LOCALITIES: Locality[] = [
  { name: "Attard", postcode: "ATD 1000" },
  { name: "Balzan", postcode: "BZN 1000" },
  { name: "Birgu (Vittoriosa)", postcode: "BRG 1000" },
  { name: "Birkirkara", postcode: "BKR 1000" },
  { name: "Birżebbuġa", postcode: "BBG 1000" },
  { name: "Bugibba", postcode: "SPB 2500" },
  { name: "Burmarrad", postcode: "SPB 9060" },
  { name: "Cospicua (Bormla)", postcode: "BML 1000" },
  { name: "Dingli", postcode: "DGL 1000" },
  { name: "Fgura", postcode: "FGR 1000" },
  { name: "Floriana", postcode: "FRN 1000" },
  { name: "Fontana (Gozo)", postcode: "FTN 1000" },
  { name: "Għajnsielem (Gozo)", postcode: "GSM 1000" },
  { name: "Għarb (Gozo)", postcode: "GRB 1000" },
  { name: "Għargħur", postcode: "GHR 1000" },
  { name: "Għasri (Gozo)", postcode: "GSR 1000" },
  { name: "Għaxaq", postcode: "GXQ 1000" },
  { name: "Gudja", postcode: "GDJ 1000" },
  { name: "Gżira", postcode: "GZR 1000" },
  { name: "Ħamrun", postcode: "HMR 1000" },
  { name: "Iklin", postcode: "IKL 1000" },
  { name: "Kalkara", postcode: "KKR 1000" },
  { name: "Kerċem (Gozo)", postcode: "KCM 1000" },
  { name: "Kirkop", postcode: "KKP 1000" },
  { name: "Lija", postcode: "LJA 1000" },
  { name: "Luqa", postcode: "LQA 1000" },
  { name: "Marsa", postcode: "MRS 1000" },
  { name: "Marsalforn (Gozo)", postcode: "ZBB 3000" },
  { name: "Marsaskala", postcode: "MSK 1000" },
  { name: "Marsaxlokk", postcode: "MXK 1000" },
  { name: "Mdina", postcode: "MDN 1000" },
  { name: "Mellieħa", postcode: "MLH 1000" },
  { name: "Mġarr", postcode: "MGR 1000" },
  { name: "Mġarr (Gozo)", postcode: "GSM 9020" },
  { name: "Mosta", postcode: "MST 1000" },
  { name: "Mqabba", postcode: "MQB 1000" },
  { name: "Msida", postcode: "MSD 1000" },
  { name: "Mtarfa", postcode: "MTF 1000" },
  { name: "Munxar (Gozo)", postcode: "MXR 1000" },
  { name: "Nadur (Gozo)", postcode: "NDR 1000" },
  { name: "Naxxar", postcode: "NXR 1000" },
  { name: "Paola", postcode: "PLA 1000" },
  { name: "Pembroke", postcode: "PBK 1000" },
  { name: "Pietà", postcode: "PTA 1000" },
  { name: "Qala (Gozo)", postcode: "QLA 1000" },
  { name: "Qawra", postcode: "SPB 1900" },
  { name: "Qormi", postcode: "QRM 1000" },
  { name: "Qrendi", postcode: "QRD 1000" },
  { name: "Rabat", postcode: "RBT 1000" },
  { name: "Safi", postcode: "SFI 1000" },
  { name: "Saint Julian's", postcode: "STJ 1000" },
  { name: "Saint Lawrence (Gozo)", postcode: "SLZ 1000" },
  { name: "Saint Paul's Bay", postcode: "SPB 1000" },
  { name: "Saint Venera", postcode: "SVR 1000" },
  { name: "Sannat (Gozo)", postcode: "SNT 1000" },
  { name: "Senglea (Isla)", postcode: "ISL 1000" },
  { name: "Siġġiewi", postcode: "SGW 1000" },
  { name: "Sliema", postcode: "SLM 1000" },
  { name: "Swieqi", postcode: "SWQ 1000" },
  { name: "Ta' Xbiex", postcode: "XBX 1000" },
  { name: "Tarxien", postcode: "TXN 1000" },
  { name: "Valletta", postcode: "VLT 1000" },
  { name: "Victoria (Gozo)", postcode: "VCT 1000" },
  { name: "Xagħra (Gozo)", postcode: "XRA 1000" },
  { name: "Xewkija (Gozo)", postcode: "XWK 1000" },
  { name: "Xgħajra", postcode: "XGR 1000" },
  { name: "Xlendi (Gozo)", postcode: "MXR 9000" },
  { name: "Żabbar", postcode: "ZBR 1000" },
  { name: "Żebbuġ", postcode: "ZBG 1000" },
  { name: "Żebbuġ (Gozo)", postcode: "ZBB 1000" },
  { name: "Żejtun", postcode: "ZTN 1000" },
  { name: "Żurrieq", postcode: "ZRQ 1000" },
];

function fold(v: string) {
  return v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/gi, "")
    .toLowerCase();
}

export function searchLocalities(query: string, limit = 8): Locality[] {
  const q = fold(query);
  if (!q) return MALTA_LOCALITIES.slice(0, limit);
  const starts: Locality[] = [];
  const contains: Locality[] = [];
  for (const l of MALTA_LOCALITIES) {
    const n = fold(l.name);
    if (n.startsWith(q)) starts.push(l);
    else if (n.includes(q)) contains.push(l);
  }
  return [...starts, ...contains].slice(0, limit);
}

export function postcodeFor(area: string): string | undefined {
  const q = fold(area);
  return MALTA_LOCALITIES.find((l) => fold(l.name) === q)?.postcode;
}
