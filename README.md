# Automated Timetable Generation System

A full-stack web application that automatically generates academic timetables based on subjects, teachers, classrooms, sections, and available time slots. The system uses a **backtracking-based constraint satisfaction algorithm** to create a clash-free weekly timetable.

## Abstract

Creating a college timetable manually can be time-consuming and often leads to conflicts. This project automates the process by considering teacher availability, classroom usage, subject requirements, and lab sessions.

The system supports multiple years and sections and provides a dashboard for entering data, generating timetables, and viewing previous results.

## Problem Statement

Timetable generation involves several constraints:

* Every subject must get its required weekly periods.
* A teacher cannot teach two classes at the same time.
* A classroom cannot be assigned to two classes simultaneously.
* Lab sessions require two consecutive slots with the same teacher and room.
* Teacher workload should be reasonably balanced.

Because of these constraints, manual scheduling becomes difficult as the number of subjects and sections increases.

## Tech Stack

**Frontend:** React, Vite, Tailwind CSS, React Router, Axios, Framer Motion

**Backend:** Node.js, Express.js, MongoDB, Mongoose, JWT, bcrypt

MongoDB is used because timetable configuration data is flexible and naturally fits a document-based structure.

## Architecture

```text
React Frontend
      ↓
Express REST API
      ↓
 ┌───────────┬─────────────┐
 ↓           ↓             ↓
MongoDB   Scheduler     Authentication
          Module
      (Backtracking)
```

The scheduler is kept separate from the database and API. It takes the configuration as input and returns the generated timetable, making it easier to test and maintain.

## Scheduling Algorithm

The timetable is treated as a **Constraint Satisfaction Problem (CSP)**.

The algorithm:

1. Selects an empty timetable slot.
2. Finds possible subject-teacher-room combinations.
3. Checks constraints such as teacher availability, room availability, subject load, and daily repetition.
4. Assigns a valid combination.
5. If the remaining timetable cannot be completed, it **backtracks** and tries another option.
6. Teachers with lower workloads are preferred to help balance assignments.

Labs are handled as two consecutive slots using the same teacher and classroom.

The worst-case complexity is approximately **O(b^d)**, where `b` is the number of possible choices and `d` is the number of slots to fill.

### Why Backtracking?

A greedy algorithm may make a locally good choice that creates a conflict later. Backtracking can undo previous decisions and try another combination. This makes it suitable when a valid clash-free timetable is required.

## API

### Authentication

* `POST /api/auth/signup` — Create an account
* `POST /api/auth/login` — Login
* `PUT /api/auth/profile` — Update profile
* `PUT /api/auth/password` — Change password

### Configuration

* `GET /api/config` — Get saved configuration
* `POST /api/config` — Save configuration

### Generation

* `POST /api/generate` — Generate a timetable

### History

* `GET /api/history` — View recent timetables
* `GET /api/history/:id` — View a specific timetable

Protected routes use JWT authentication.

## Data Model

The main data stored includes:

* **User:** name, email, password hash
* **Configuration:** department, sections, subjects, teachers, classrooms, slots, days, and manual fixes
* **History:** previously generated timetables

The system keeps the latest five generated timetables.

## Limitations

* No automated unit tests for the scheduler yet.
* Labs are currently detected using `"lab"` in the subject name.
* Very difficult configurations may take a long time because there is no search timeout.
* The generation API allows guest users and currently has no rate limiting.
* CORS and JWT settings need to be tightened for production.

## Future Improvements

* Add automated scheduler tests.
* Add an explicit `isLab` field.
* Support room capacity and teacher unavailability.
* Show useful feedback when timetable generation fails.
* Use worker threads or a job queue for large scheduling tasks.
* Add production-ready CORS and JWT configuration.

## License

This project was developed as an academic mini-project for educational purposes.
