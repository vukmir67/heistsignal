import 'server-only';

export const legalVersion = '2026-09-28.1';
// Public identity/contact and Serbian natural-person address/status were supplied by the operator.
export function operatorDetails() {
  return {
    name: process.env.LEGAL_OPERATOR_NAME?.trim() || 'Ognjen Vukmir',
    email: process.env.LEGAL_CONTACT_EMAIL?.trim() || 'vukoslav08@gmail.com',
    address: process.env.LEGAL_OPERATOR_ADDRESS?.trim() || 'Filipa Višnjića 20, 22240 Šid, Serbia',
    status: process.env.LEGAL_OPERATOR_STATUS?.trim() || 'Individual (fizičko lice), Serbia',
    registration: process.env.LEGAL_REGISTRATION_NUMBER?.trim(),
  };
}
