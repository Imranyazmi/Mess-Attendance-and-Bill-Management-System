import { collection, getDocs, query, where, addDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export const useAutoAttendance = () => {
  const markAutoAttendance = async () => {
    try {
      const now = new Date();
      const todayStr = now.toISOString().split('T')[0];

      // Only process up to yesterday (today's attendance is marked at midnight only after day ends)
      const yesterday = new Date(now);
      yesterday.setDate(now.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];

      const lastRun = localStorage.getItem('lastAutoAttendance');

      // Nothing to process if already ran today
      if (lastRun === yesterdayStr) return;

      // Get all students
      const studentsSnapshot = await getDocs(collection(db, 'students'));
      const students = studentsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));

      // Get Thali price
      const messItemsSnapshot = await getDocs(collection(db, 'messItems'));
      const thaliItem = messItemsSnapshot.docs.find(doc => doc.data().name === 'Thali');
      const thaliPrice = thaliItem ? thaliItem.data().price : 50;

      for (const student of students) {
        // Start from the day student joined, not before
        const joinDate = student.createdAt
          ? new Date(student.createdAt).toISOString().split('T')[0]
          : todayStr;

        // Determine start of processing window
        const windowStart = lastRun && lastRun >= joinDate ? lastRun : joinDate;

        const startDate = new Date(windowStart);
        startDate.setDate(startDate.getDate() + (lastRun ? 1 : 0));

        const currentDate = new Date(startDate);

        while (currentDate <= yesterday) {
          const attendanceDate = currentDate.toISOString().split('T')[0];

          // Skip dates before student joined
          if (attendanceDate < joinDate) {
            currentDate.setDate(currentDate.getDate() + 1);
            continue;
          }

          for (const timeSlot of ['Afternoon', 'Night']) {
            // Check if attendance already exists
            const existingSnap = await getDocs(
              query(
                collection(db, 'attendance'),
                where('studentId', '==', student.studentId),
                where('date', '==', attendanceDate),
                where('timeSlot', '==', timeSlot)
              )
            );
            if (!existingSnap.empty) continue;

            // Check leave status
            if (student.onLeave) {
              await addDoc(collection(db, 'attendance'), {
                studentId: student.studentId,
                date: attendanceDate,
                timeSlot,
                status: 'Leave',
                time: timeSlot === 'Afternoon' ? '01:00 PM' : '08:00 PM'
              });
              continue;
            }

            // Check absence request
            const absenceSnap = await getDocs(
              query(
                collection(db, 'attendanceRequests'),
                where('studentId', '==', student.studentId),
                where('date', '==', attendanceDate),
                where('timeSlot', '==', timeSlot),
                where('status', '==', 'Pending')
              )
            );
            if (!absenceSnap.empty) continue;

            // Mark Present
            await addDoc(collection(db, 'attendance'), {
              studentId: student.studentId,
              date: attendanceDate,
              timeSlot,
              status: 'Present',
              time: timeSlot === 'Afternoon' ? '01:00 PM' : '08:00 PM'
            });

            // Add bill only if not already billed
            const existingBillSnap = await getDocs(
              query(
                collection(db, 'bills'),
                where('studentId', '==', student.studentId),
                where('date', '==', attendanceDate),
                where('timeSlot', '==', timeSlot),
                where('itemName', '==', 'Thali')
              )
            );
            if (existingBillSnap.empty) {
              await addDoc(collection(db, 'bills'), {
                studentId: student.studentId,
                itemName: 'Thali',
                price: thaliPrice,
                date: attendanceDate,
                timeSlot,
                createdAt: new Date().toISOString()
              });
            }
          }

          currentDate.setDate(currentDate.getDate() + 1);
        }
      }

      localStorage.setItem('lastAutoAttendance', yesterdayStr);
    } catch (error) {
      console.error('Error marking auto attendance:', error);
    }
  };

  return { markAutoAttendance };
};
