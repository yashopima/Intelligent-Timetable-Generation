import { parseBulkConfig } from '../frontend/src/services/parser.js';

const testInput = `
# Engineering Dept
Year 1: DS (4), CG (3)
Teachers: Dr. Siddesh G M: Big Data Systems, Data Structures;
Dr. A N Ramya Shree: Artificial Intelligence, Machine Learning, AI Basics;
Ms. Pallavi T P: Software Engineering, OOPS;
Dr. Mohana Kumar S: Computer Networks, DCN;
Rooms: R1, R2
`;

try {
  const config = parseBulkConfig(testInput);
  console.log("Parsed Teachers Count:", config.teachers.length);
  console.log("Teacher List:", config.teachers.map(t => t.name));
  
  if (config.teachers.length === 4) {
    console.log("SUCCESS: Parser fix verified!");
  } else {
    console.error("FAILURE: Parser only found " + config.teachers.length + " teachers.");
  }
} catch (err) {
  console.error("Error during parsing:", err);
}
