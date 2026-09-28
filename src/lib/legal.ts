import 'server-only';

export const legalVersion = '2026-09-28';
// Identity and public contact were supplied by the operator (docs/YOUTUBE-REVIEW.md).
export function operatorDetails() {
  return {
    name: process.env.LEGAL_OPERATOR_NAME?.trim() || 'Ognjen Vukmir',
    email: process.env.LEGAL_CONTACT_EMAIL?.trim() || 'vukoslav08@gmail.com',
    address: process.env.LEGAL_OPERATOR_ADDRESS?.trim(),
    registration: process.env.LEGAL_REGISTRATION_NUMBER?.trim(),
  };
}
