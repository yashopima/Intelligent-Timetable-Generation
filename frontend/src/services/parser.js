/**
 * Simple parser to convert natural text format into Timetable configuration.
 * Format:
 * # [Department Name]
 * Year 1: Maths (4), Physics (4)
 * Year 2: DSA (5), DBMS (5)
 * Teachers: Smith: Maths, Physics; Jones: DSA
 * Rooms: B301, B302
 */
export const parseBulkConfig = (text) => {
  const lines = text.split('\n').map(l => l.trim()).filter(l => l);
  const config = {
    department: '',
    sectionsPerYear: { 1: ['A', 'B'], 2: ['A', 'B'], 3: ['A', 'B'] },
    subjects: { 1: [], 2: [], 3: [] },
    teachers: [],
    classrooms: [],
    slots: ['09:00 - 10:00', '10:00 - 11:00', '11:00 - 12:00', '13:00 - 14:00', '14:00 - 15:00', '15:00 - 16:00'],
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    manualFixes: []
  };

  let currentSection = null;
  let currentYear = null;

  lines.forEach(line => {
    // Detect Section
    if (line.startsWith('#')) {
      config.department = line.replace('#', '').trim();
      currentSection = 'dept';
      return;
    }

    const secMatch = line.match(/Year\s*(\d+)\s*Sections:(.*)/i);
    if (secMatch) {
      const year = secMatch[1];
      const secData = secMatch[2].trim();
      if (!isNaN(secData) && secData !== '') {
        const count = parseInt(secData);
        config.sectionsPerYear[year] = Array.from({length: count}, (_, i) => String.fromCharCode(65 + i));
      } else {
        config.sectionsPerYear[year] = secData.split(',').map(s => s.trim()).filter(s => s);
      }
      return;
    }

    const yearMatch = line.match(/Year\s*(\d+):(.*)/i);
    if (yearMatch) {
      currentSection = 'subjects';
      currentYear = yearMatch[1];
      parseSubjects(yearMatch[2], currentYear, config);
      return;
    }

    if (line.toLowerCase().startsWith('teachers:')) {
      currentSection = 'teachers';
      const content = line.replace(/teachers:/i, '').trim();
      parseTeachers(content, config);
      return;
    }

    if (line.toLowerCase().startsWith('rooms:')) {
      currentSection = 'rooms';
      const content = line.replace(/rooms:/i, '').trim();
      parseRooms(content, config);
      return;
    }

    // Handle Continuations
    if (currentSection === 'subjects' && currentYear) {
      parseSubjects(line, currentYear, config);
    } else if (currentSection === 'teachers') {
      parseTeachers(line, config);
    } else if (currentSection === 'rooms') {
      parseRooms(line, config);
    }
  });

  // Post-processing: Randomly assign unassigned subjects to teachers who have no subjects
  let unassignedTeachers = config.teachers.filter(t => t.subjects.length === 0);
  if (unassignedTeachers.length > 0) {
    let allSubIds = [];
    [1, 2, 3].forEach(yr => {
      config.subjects[yr].forEach(s => allSubIds.push(s.id));
    });
    
    const assignedSubIds = new Set(config.teachers.flatMap(t => t.subjects));
    let availableSubIds = allSubIds.filter(id => !assignedSubIds.has(id));

    // Shuffle available subjects to give randomly
    availableSubIds.sort(() => Math.random() - 0.5);

    let tIndex = 0;
    availableSubIds.forEach(subId => {
      unassignedTeachers[tIndex].subjects.push(subId);
      tIndex = (tIndex + 1) % unassignedTeachers.length;
    });
  }

  return config;
};

// Helper parsers to allow multi-line and single-line calls
const parseSubjects = (text, year, config) => {
  // Use regex to match all occurrences of: Subject Name (Load) [Sections]
  // or Subject Name (Load) or just Subject Name
  // This avoids breaking on commas inside the brackets [A, B]
  
  // Clean up text by removing extra spaces around commas outside brackets? 
  // It's easier to just match the pattern:
  const regex = /([^,]+?\(\d+\)(?:\s*\[[^\]]+\])?|[^,]+)/g;
  let matches = [];
  let m;
  while ((m = regex.exec(text)) !== null) {
    matches.push(m[1].trim());
  }

  matches.forEach(s => {
    if (!s) return;
    const subMatch = s.match(/(.*?)\((\d+)\)(?:\s*\[(.*?)\])?/);
    if (subMatch) {
      const applicableSections = subMatch[3] ? subMatch[3].split(',').map(x => x.trim()).filter(x => x) : [];
      config.subjects[year].push({ id: `sub-${Date.now()}-${Math.random()}`, name: subMatch[1].trim(), load: parseInt(subMatch[2]), applicableSections });
    } else {
      config.subjects[year].push({ id: `sub-${Date.now()}-${Math.random()}`, name: s, load: 4, applicableSections: [] });
    }
  });
};

const parseTeachers = (text, config) => {
  let teacherList = [];
  if (text.includes(':')) {
    teacherList = text.split(';').map(t => t.trim()).filter(t => t);
  } else {
    teacherList = text.split(',').map(t => t.trim()).filter(t => t);
  }

  teacherList.forEach(t => {
    const [name, subsCsv] = t.split(':').map(s => s?.trim());
    if (name) {
      const teacherSubs = subsCsv ? subsCsv.split(',').map(s => s.trim()) : [];
      const subIds = [];
      [1, 2, 3].forEach(yr => {
        config.subjects[yr].forEach(s => {
          if (teacherSubs.includes(s.name)) subIds.push(s.id);
        });
      });
      config.teachers.push({ id: `teacher-${Date.now()}-${Math.random()}`, name, subjects: subIds });
    }
  });
};

const parseRooms = (text, config) => {
  const rooms = text.split(',').map(r => r.trim()).filter(r => r);
  rooms.forEach(r => {
    config.classrooms.push({ id: `room-${Date.now()}-${Math.random()}`, name: r });
  });
};

/**
 * Converts config object back to text for the Bulk Editor
 */
export const stringifyConfig = (config) => {
  let text = `# ${config.department || 'New Department'}\n\n`;
  
  [1, 2, 3].forEach(yr => {
    if (config.sectionsPerYear && config.sectionsPerYear[yr] && (config.sectionsPerYear[yr].length !== 2 || config.sectionsPerYear[yr][0] !== 'A' || config.sectionsPerYear[yr][1] !== 'B')) {
       text += `Year ${yr} Sections: ${config.sectionsPerYear[yr].join(', ')}\n`;
    }
    if (config.subjects[yr] && config.subjects[yr].length > 0) {
      const subs = config.subjects[yr].map(s => {
         const secStr = (s.applicableSections && s.applicableSections.length > 0) ? ` [${s.applicableSections.join(', ')}]` : '';
         return `${s.name} (${s.load})${secStr}`;
      }).join(', ');
      text += `Year ${yr}: ${subs}\n`;
    }
  });
  
  text += `\nTeachers: `;
  const teacherLines = config.teachers.map(t => {
    const subNames = t.subjects.map(sid => {
      let found = '';
      [1, 2, 3].forEach(yr => {
        const sub = config.subjects[yr].find(s => s.id === sid);
        if (sub) found = sub.name;
      });
      return found;
    }).filter(s => s).join(', ');
    return `${t.name}: ${subNames}`;
  }).join('; ');
  text += teacherLines + '\n';
  
  text += `\nRooms: ${config.classrooms.map(r => r.name).join(', ')}\n`;
  
  return text;
};
