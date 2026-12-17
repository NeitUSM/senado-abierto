export type Chamber = "SENADO" | "CAMARA";

export type VoteChoice = "SI" | "NO" | "ABSTENCION" | "PAREO" | "AUSENTE";

export interface Legislator {
  id: number;
  chamber: Chamber;
  parlId: number;
  slug: string;
  firstName: string;
  lastNamePaternal: string;
  lastNameMaternal: string;
  fullName: string;
  party: string;
  region: string;
  constituency: number; // Circunscripcion (Senado) o Distrito (Camara)
  communes: string | null;
  email: string | null;
  phone: string | null;
  curriculumUrl: string | null;
  photoUrl: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type Senator = Legislator;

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
  id: number;
  bulletinNumber: string;
  legislatorId: number;
}

export interface Voting {
  id: string;
  chamber: Chamber;
  externalId: string | null;
  bulletinNumber: string | null;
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
  legislatorId: number;
  voteChoice: VoteChoice;
}

export interface Attendance {
  id: string;
  legislatorId: number;
  year: number;
  totalSessions: number;
  attendedSessions: number;
  justifiedAbsences: number;
  unjustifiedAbsences: number;
  attendanceRate: number; // 0.0 a 100.0
}

export interface LegislatorMetrics {
  legislatorId: number;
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

export type SenatorMetrics = LegislatorMetrics;

export interface LegislatorWithMetrics extends Legislator {
  metrics: LegislatorMetrics | null;
}

export type SenatorWithMetrics = LegislatorWithMetrics;
