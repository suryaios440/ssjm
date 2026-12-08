import type { Timestamp } from 'firebase/firestore';

export type AuditTimestamps = {
  createdAt: Timestamp;
  updatedAt: Timestamp;
};
