const MEDICAL_TERMS = [
  "hasta",
  "patient",
  "mr",
  "mri",
  "emar",
  "tomografi",
  "ct",
  "bt",
  "ultrason",
  "usg",
  "lab",
  "laboratuvar",
  "report",
  "rapor",
  "sonuc",
  "sonuç",
  "hemogram",
  "biyokimya",
  "creatinine",
  "glucose",
  "glukoz",
  "platelet",
  "wbc",
  "rbc",
  "hgb",
  "tsh",
  "ast",
  "alt",
  "bilirubin",
  "patoloji",
  "tanı",
  "tani",
  "teşhis",
  "teshis",
  "şikayet",
  "sikayet",
  "bulgu",
  "impression",
  "diagnosis"
];

const REPORT_TERMS = [
  "rapor",
  "report",
  "findings",
  "bulgular",
  "bulgu",
  "izlenmiştir",
  "impression",
  "sonuc",
  "sonuç",
  "inceleme",
  "tetkik",
  "protocol",
  "protokol",
  "hasta adı",
  "patient name"
];

const PRIVACY_WARNING =
  "Please do not enter patient-identifiable or private medical information. Try a general educational query such as 'tinnitus', 'vertigo', or 'otitis media'.";

function containsMedicalTerm(text: string): boolean {
  return MEDICAL_TERMS.some((term) => text.includes(term));
}

function containsReportTerm(text: string): boolean {
  return REPORT_TERMS.some((term) => text.includes(term));
}

function containsEmail(text: string): boolean {
  return /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(text);
}

function containsPhoneNumber(text: string): boolean {
  return /(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{3,4}\)?[\s-]?)\d{3}[\s-]?\d{2,4}\b/.test(text);
}

function containsTurkishIdLikeNumber(text: string): boolean {
  return /\b\d{11}\b/.test(text);
}

function containsLongNumberSequence(text: string): boolean {
  return /\b\d{8,}\b/.test(text) || /(?:\d[\s-]?){10,}/.test(text);
}

function containsBirthDate(text: string): boolean {
  return /\b\d{1,2}[./-]\d{1,2}[./-]\d{2,4}\b/.test(text);
}

function containsProtocolNumber(text: string): boolean {
  return /\b(?:protocol|protokol|protocol no|protokol no|dosya no|tc no)[:\s-]*[a-z0-9-]{5,}\b/i.test(
    text
  );
}

function containsPatientReportLikeText(text: string): boolean {
  const hasReportLanguage = containsReportTerm(text);
  const hasStructuredLine =
    /(?:adı|soyadı|name|age|yaş|sex|cinsiyet|date|tarih)[:\-]/i.test(text);
  const hasMeasurements =
    /(?:\b[a-z]{2,10}\b\s*[:=]\s*[\d.]+)|(?:\b\d+(?:\.\d+)?\s*(?:mm|cm|mg\/dl|u\/l|g\/dl|iu\/l)\b)/i.test(
      text
    );

  return hasReportLanguage && (hasStructuredLine || hasMeasurements || text.length > 120);
}

function containsImagingOrLabReportLikeText(text: string): boolean {
  const hasImagingTerm =
    /\b(ct|mri|mr|emar|tomografi|ultrason|ultrasound|x-ray|bt|usg|lab|laboratuvar)\b/i.test(
      text
    );
  const hasReportStyle =
    /\b(findings|impression|contrast|sequence|sagittal|axial|coronal|bulgular|sonuç|sonuc|referans aralığı|reference range)\b/i.test(
      text
    );

  return hasImagingTerm && hasReportStyle;
}

function containsFullNameWithMedicalTerm(text: string): boolean {
  const fullNamePattern = /\b(\p{Lu}[\p{L}']+)\s+(\p{Lu}[\p{L}']+)\b/u;
  return fullNamePattern.test(text) && containsMedicalTerm(text.toLowerCase());
}

export function getSensitiveQueryWarning(query: string): string | null {
  const loweredQuery = query.toLowerCase();

  const isSensitive =
    containsEmail(query) ||
    containsPhoneNumber(query) ||
    containsTurkishIdLikeNumber(query) ||
    containsLongNumberSequence(query) ||
    containsBirthDate(query) ||
    containsProtocolNumber(query) ||
    containsPatientReportLikeText(loweredQuery) ||
    containsImagingOrLabReportLikeText(loweredQuery) ||
    containsFullNameWithMedicalTerm(query);

  if (!isSensitive) {
    return null;
  }

  return PRIVACY_WARNING;
}
