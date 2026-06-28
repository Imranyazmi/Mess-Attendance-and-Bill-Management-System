// Billing is handled by useAutoAttendance and markAttendance in useAttendance.
// This hook is kept as a no-op to avoid breaking existing imports.
export const useAutoBilling = () => {
  return { addDailyBills: async () => {} };
};
