export type VoteChoice = "SI" | "NO" | "ABSTENCION" | "PAREO" | "AUSENTE";

export interface Senator {
  id: number;
  parlId: number;
  slug: string;
  firstName: string;
  lastNamePaternal: string;
  lastNameMaternal: string;
  fullName: string;
  party: string;
  region: string;
  constituency: number;
  email: string | null;
  phone: string | null;
  curriculumUrl: string | null;
  photoUrl: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Bill {
  bulletinNumber: string; // ej: "14838-03"
  bulletinRaw: number;    // ej: 14838
  title: string;
  entryDate: string | null;
  initiativeType: "Mocion" | "Mensaje" | "Otro";
  originChamber: string | null;
  currentUrgency: string | null;
  currentStage: string | null;
  currentStatus: string | null;
  documentUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface BillAuthor {
  id: string;
  bulletinNumber: string;
  senatorId: number;
}

export interface Voting {
  id: string;
  bulletinNumber: string;
  votingDate: string;
  sessionNumber: string;
  subject: string;
  votesYes: number;
  votesNo: number;
  votesAbstain: number;
  votesPair: number;
  quorum: string | null;
  votingType: string | null;
  stage: string | null;
  result: string | null;
}

export interface Ballot {
  id: string;
  votingId: string;
  senatorId: number;
  voteChoice: VoteChoice;
}

export interface Attendance {
  id: string;
  senatorId: number;
  year: number;
  totalSessions: number;
  attendedSessions: number;
  justifiedAbsences: number;
  unjustifiedAbsences: number;
  attendanceRate: number; // 0.0 a 100.0
}

export interface SenatorMetrics {
  senatorId: number;
  attendanceRateAvg: number;
  totalBillsAuthored: number;
  totalBillsPassed: number;
  legislativeEffectiveness: number; // Porcentaje de leyes logradas respecto a mociones presentadas
  totalVotesCast: number;
  votesYesCount: number;
  votesNoCount: number;
  votesAbstainCount: number;
  votesPairCount: number;
  votesAbsentCount: number;
  updatedAt: Date;
}

export interface SenatorWithMetrics extends Senator {
  metrics: SenatorMetrics | null;
}
