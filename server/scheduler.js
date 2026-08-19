/**
 * Timetable Scheduler Logic using Backtracking
 */

class Scheduler {
  constructor(data) {
    this.department = data.department;
    this.years = [1, 2, 3];
    this.sectionsPerYear = data.sectionsPerYear || { 1: ['A', 'B'], 2: ['A', 'B'], 3: ['A', 'B'] };
    this.subjects = data.subjects; // { year: [ { id, name, load } ] }
    this.teachers = data.teachers; // [ { id, name, subjects: [subId] } ]
    this.classrooms = data.classrooms; // [ { id, name } ]
    this.slots = data.slots; // [ '9-10', '10-11', ... ]
    this.days = data.days; // [ 'Monday', 'Tuesday', ... ]
    this.manualFixes = data.manualFixes || [];

    // Initialize schedule structure
    // timetable[year][section][day][slot] = { subject, teacher, classroom }
    this.timetable = {};
    for (let yr of this.years) {
      this.timetable[yr] = {};
      const sections = this.sectionsPerYear[yr] || [];
      for (let sec of sections) {
        this.timetable[yr][sec] = {};
        for (let day of this.days) {
          this.timetable[yr][sec][day] = {};
          for (let slot of this.slots) {
            this.timetable[yr][sec][day][slot] = null;
          }
        }
      }
    }

    // Tracking usage to prevent clashes
    this.teacherUsage = {}; // teacherUsage[day][slot] = teacherId
    this.roomUsage = {};    // roomUsage[day][slot] = roomId
    
    for (let day of this.days) {
      this.teacherUsage[day] = {};
      this.roomUsage[day] = {};
      for (let slot of this.slots) {
        this.teacherUsage[day][slot] = new Set();
        this.roomUsage[day][slot] = new Set();
      }
    }

    // Weekly load tracking
    this.subjectLoadLeft = {}; // { [year-section-subjectId]: remainingLoad }
    for (let yr of this.years) {
      const sections = this.sectionsPerYear[yr] || [];
      for (let sec of sections) {
        for (let sub of this.subjects[yr] || []) {
          if (!sub.applicableSections || sub.applicableSections.length === 0 || sub.applicableSections.includes(sec)) {
            this.subjectLoadLeft[`${yr}-${sec}-${sub.id}`] = sub.load;
          } else {
            this.subjectLoadLeft[`${yr}-${sec}-${sub.id}`] = 0; // Explicitly zero for unused sections
          }
        }
      }
    }

    // Global load tracking to balance teachers
    this.teacherTotalLoad = {};
    for (let t of this.teachers) {
      this.teacherTotalLoad[t.id] = 0;
    }
  }

  generate() {
    // 1. Apply manual fixes first
    for (let fix of this.manualFixes) {
      const { year, section, day, slot, subjectId, teacherId, roomId } = fix;
      this.assign(year, section, day, slot, subjectId, teacherId, roomId);
      this.subjectLoadLeft[`${year}-${section}-${subjectId}`]--;
    }

    // 2. Start backtracking
    if (this.backtrack(0, 0, 0, 0)) {
      return this.timetable;
    }
    return null; // No solution found
  }

  backtrack(yIdx, sIdx, dIdx, tIdx) {
    // Termination check
    if (yIdx >= this.years.length) return true;

    const year = this.years[yIdx];
    const sections = this.sectionsPerYear[year] || [];

    // Calculate next indices
    let nextT = tIdx + 1;
    let nextD = dIdx;
    let nextS = sIdx;
    let nextY = yIdx;

    if (nextT >= this.slots.length) {
      nextT = 0;
      nextD++;
    }
    if (nextD >= this.days.length) {
      nextD = 0;
      nextS++;
    }
    if (nextS >= sections.length) {
      nextS = 0;
      nextY++;
    }

    const section = sections[sIdx];
    const day = this.days[dIdx];
    const slot = this.slots[tIdx];

    // If already assigned by manual fix, skip
    if (this.timetable[year][section][day][slot]) {
      return this.backtrack(nextY, nextS, nextD, nextT);
    }

    // Try assigning available subjects for this year
    const yearSubjects = this.subjects[year] || [];
    
    // Shuffle subjects to prevent repetitive patterns
    const shuffledSubjects = [...yearSubjects].sort(() => Math.random() - 0.5);

    for (let sub of shuffledSubjects) {
      const loadKey = `${year}-${section}-${sub.id}`;
      if (this.subjectLoadLeft[loadKey] <= 0) continue;

      const isLab = sub.name.toLowerCase().includes('lab');
      const requiredSlots = isLab ? 2 : 1;

      if (this.subjectLoadLeft[loadKey] < requiredSlots) continue;

      if (isLab) {
        if (tIdx + 1 >= this.slots.length) continue; // Cannot span across days
        const nextSlotStr = this.slots[tIdx + 1];
        if (this.timetable[year][section][day][nextSlotStr]) continue; // Manual fix blocked it
      }

      // Check if subject already scheduled today
      let subjectAlreadyToday = false;
      for (let s of this.slots) {
         if (this.timetable[year][section][day][s]?.subject?.id === sub.id) {
            subjectAlreadyToday = true;
            break;
         }
      }
      if (subjectAlreadyToday) continue;

      // Find available teachers for this subject
      const availableTeachers = this.teachers.filter(t => {
        if (!t.subjects.includes(sub.id)) return false;
        
        if (this.teacherUsage[day][slot].has(t.id)) return false;
        if (isLab && this.teacherUsage[day][this.slots[tIdx + 1]].has(t.id)) return false;

        // NO CONSECUTIVE CLASSES Rule
        if (tIdx > 0) {
          const prevSlot = this.slots[tIdx - 1];
          if (this.teacherUsage[day][prevSlot].has(t.id)) return false;
        }

        const afterIdx = tIdx + requiredSlots;
        if (afterIdx < this.slots.length) {
          const nextSlot = this.slots[afterIdx];
          if (this.teacherUsage[day][nextSlot].has(t.id)) return false;
        }

        return true;
      });

      // Balance load: Sort available teachers by their current total load (ascending)
      availableTeachers.sort((a, b) => this.teacherTotalLoad[a.id] - this.teacherTotalLoad[b.id]);

      for (let teacher of availableTeachers) {
        // Find available classroom
        const availableRooms = this.classrooms.filter(r => {
           if (this.roomUsage[day][slot].has(r.id)) return false;
           if (isLab && this.roomUsage[day][this.slots[tIdx + 1]].has(r.id)) return false;
           return true;
        });

        for (let room of availableRooms) {
          // Assignment
          this.assign(year, section, day, slot, sub.id, teacher.id, room.id);
          if (isLab) {
             this.assign(year, section, day, this.slots[tIdx + 1], sub.id, teacher.id, room.id);
          }
          this.subjectLoadLeft[loadKey] -= requiredSlots;

          if (this.backtrack(nextY, nextS, nextD, nextT)) return true;

          // Backtrack
          this.unassign(year, section, day, slot, sub.id, teacher.id, room.id);
          if (isLab) {
             this.unassign(year, section, day, this.slots[tIdx + 1], sub.id, teacher.id, room.id);
          }
          this.subjectLoadLeft[loadKey] += requiredSlots;
        }
      }
    }

    // Try leaving the slot empty if allowed (e.g. if we want to ensure load first)
    // For now, assume every slot must be filled if possible, or we can add a 'Free Period' option
    // To make it simple, we allow an "Empty" assignment if no subject works
    if (this.backtrack(nextY, nextS, nextD, nextT)) return true;

    return false;
  }

  assign(year, section, day, slot, subId, teacherId, roomId) {
    this.timetable[year][section][day][slot] = {
      subject: this.subjects[year].find(s => s.id === subId),
      teacher: this.teachers.find(t => t.id === teacherId),
      classroom: this.classrooms.find(r => r.id === roomId)
    };
    this.teacherUsage[day][slot].add(teacherId);
    this.roomUsage[day][slot].add(roomId);
    this.teacherTotalLoad[teacherId]++;
  }

  unassign(year, section, day, slot, subId, teacherId, roomId) {
    this.timetable[year][section][day][slot] = null;
    this.teacherUsage[day][slot].delete(teacherId);
    this.roomUsage[day][slot].delete(roomId);
    this.teacherTotalLoad[teacherId]--;
  }
}

module.exports = Scheduler;
