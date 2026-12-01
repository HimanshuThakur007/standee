export type LicenseStatus = 'ACTIVE' | 'EXPIRED' | 'REVOKED';

export interface License {
  id: string;
  licenseKey: string;
  clientName: string;
  maxDevices: number;
  status: LicenseStatus;
  hardwareId?: string | null;
  issuedAt: string;
  expiresAt?: string | null;
  notes?: string | null;
  createdAt?: string;
  updatedAt?: string;
}
