export type AccountSummary = {
  student: {
    fullName: string;
    initials: string;
    program: string;
    campus: string;
    rollNo: string;
  };
  /** next unpaid fee, null when nothing is due */
  feeDue: { amountLabel: string; dueLabel: string } | null;
  duesCount: number;
  /** "Last changed 3 months ago" */
  passwordLabel: string;
  openTickets: number;
};
