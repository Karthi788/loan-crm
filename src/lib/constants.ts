export const APP_NAME = "LoanFlow CRM";
export const SESSION_COOKIE = "lf_session";
export const DEFAULT_TARGET = 100;
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
export const ALLOWED_DOC_MIME = new Set(["application/pdf", "image/jpeg", "image/png"]);
export const ALLOWED_DOC_EXT = [".pdf", ".jpg", ".jpeg", ".png"];

export const LEAD_STATUSES = ["NEW","ASSIGNED","CONTACTED","INTERESTED","NOT_INTERESTED","FOLLOW_UP","CONVERTED","CLOSED"] as const;
export const CALL_OUTCOMES = ["CONNECTED","NO_ANSWER","BUSY","SWITCHED_OFF","WRONG_NUMBER","CALLBACK"] as const;
export const DOC_STATUSES = ["PENDING","UPLOADED","VERIFIED","REJECTED"] as const;
export const APP_STATUSES = ["DOCUMENTS_PENDING","SUBMITTED_TO_BANK","UNDER_REVIEW","APPROVED","REJECTED","DISBURSED","CLOSED"] as const;
export const DOC_TYPES = ["PAN","AADHAAR","SALARY_SLIP","BANK_STATEMENT","PHOTO","ADDRESS_PROOF","ITR","OTHER"] as const;
