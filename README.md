Event Management System
A web-based Event Management and Student Registration System that
allows students to discover upcoming college events, view event details,
and register online. It also provides organizers with a dedicated
interface to create and manage events, monitor registrations, and track
attendee capacity.

The application uses HTML, CSS, and JavaScript for the frontend and
Supabase as its backend database and authentication platform. Event
and registration data is stored centrally, so information remains
available after refreshing the page and can be accessed across different
browsers.
Table of Contents
- Project Overview
- Problem Statement
- Project Objectives
- Key Features
  - Student Module
  - Organizer Module
  - System Features
- Technology Stack
- Application Architecture
- Application Workflow
- Database Design
- Security and Validation
- Project Structure
- Getting Started
- Supabase Configuration
- Sample Data
- Future Enhancements
- Learning Outcomes
- Contributing
- License
Project Overview
Managing college events and student registrations manually can become
difficult when multiple events are organized at the same time. Students
may struggle to find event information, while organizers may find it
challenging to maintain registration records and monitor available
seats.

The Event Management System aims to simplify this process through a
centralized web application.

Students can browse events, search by name, filter by category, view
event information, and register using their details. Organizers can sign
in to a separate management area where they can create, update, and
delete events, view registered attendees, and monitor event capacity.

The system is designed to provide a simple, organized, and accessible
experience for both students and event organizers.
Problem Statement
Traditional event management processes often depend on manual
announcements, forms, spreadsheets, and separate communication channels.
These methods can lead to:
- Difficulty finding information about upcoming events.
- Repeated or duplicate student registrations.
- Manual tracking of attendee lists.
- Confusion about available seats and event capacity.
- Difficulty updating event details and communicating changes.
- Data that is not consistently available across devices or browsers.
This project addresses these challenges by bringing event discovery,
registration, and event administration into one application.
Project Objectives
The main objectives of this project are:
1. Develop a simple and user-friendly interface for discovering college
   events.
2. Allow students to search and filter events based on their interests.
3. Provide an online event registration process.
4. Prevent duplicate registrations and registrations when an event is
   full.
5. Provide organizers with tools to manage events.
6. Allow organizers to view attendee details and registration counts.
7. Store application data in Supabase for persistent and centralized
   access.
8. Apply appropriate authentication, validation, and Row Level Security
   (RLS) policies.
Key Features
1. Student Module
The student section is designed to make event discovery and registration
straightforward.
Browse Upcoming Events
- Display a list of upcoming college events.
- Show event title, date, time, venue, category, and available seats.
- Present event information in an organized layout.
Search and Filter
- Search for events using their names.
- Filter events based on categories.
- Make it easier to find relevant events.
View Event Details
- Display the complete event description.
- Show important event information.
- Display registration availability and status.
Register for Events
- Collect the student's name, student ID, and email address.
- Allow students to submit an event registration.
- Display a confirmation message after successful registration.
Registration Validation
- Ensure that required form fields are completed.
- Prevent duplicate registrations for the same event.
- Prevent registration when an event has reached its maximum capacity.
- Display clear error messages when registration cannot be completed.
View My Registrations
- Allow students to view the events they have registered for.
- Display relevant registration and event information.
2. Organizer Module
The organizer section provides event administration functionality
through a restricted management interface.
Organizer Sign In
- Provide a dedicated sign-in interface for organizers.
- Restrict event management features to authorized organizers.
- Use Supabase authentication and appropriate access policies.
Manage Events
Organizers can:
- Create new events.
- Edit existing event information.
- Update event descriptions, dates, times, venues, categories, and
  capacity.
- Delete events when required.
View Attendees
- Display the students registered for each event.
- Show attendee information such as name, student ID, and email.
- View the total number of registrations for an event.
Track Event Capacity
- Display the total event capacity.
- Show the number of registered students.
- Calculate and display the remaining available seats.
- Identify events that have reached their registration limit.
3. System Features
Persistent Database Storage
- Store event information in Supabase.
- Store student registration records in Supabase.
- Keep data available after page refreshes.
- Allow the application to access shared data across browsers.
Success and Error Messages
The application should provide clear feedback for important actions,
such as:
- Registration successful.
- Event is full.
- You are already registered for this event.
- Event created successfully.
- Event updated successfully.
- Event deleted successfully.
- Required fields are missing.
Demonstration Data
Include a few sample events so that the application can be tested and
demonstrated without requiring organizers to create every event from
scratch.
Technology Stack
  Technology                          Purpose
  HTML5                               Defines the structure of the web
pages.

  CSS3                                Handles layout, styling, and
responsive design.

  JavaScript                          Implements application logic,
validation, and user interactions.

  Supabase                            Provides database storage and
backend services.

  Supabase Authentication             Supports organizer authentication.

  PostgreSQL                          Stores events and registration
records through Supabase.

  Supabase Row Level Security (RLS)   Controls access to database
records.
Git and GitHub                      Version control and project
hosting.
Application Architecture
The application follows a simple frontend and backend-service
architecture.
                 USER
                   |
                   v
          HTML / CSS Interface
                   |
                   v
             JavaScript
           Application Logic
                   |
          Supabase JavaScript
                Client
                   |
                   v
              SUPABASE
          __________________
         |                  |
         v                  v
     PostgreSQL       Authentication
      Database          Service
         |
         v
    Events Table
    Registrations Table
Role of Each Layer
1. HTML and CSS --- Presentation Layer

Responsible for the structure and appearance of the application,
including event listings, registration forms, organizer pages,
navigation, and buttons.

2. Supabase --- Database and Backend Services

Responsible for creating and storing database records, managing
authentication, and enforcing database access through Row Level Security
policies.

3. JavaScript --- Application and Data Layer

Connects the frontend to Supabase and handles operations such as:
- Fetching event information.
- Searching and filtering events.
- Submitting student registrations.
- Loading student registration history.
- Creating, updating, and deleting events.
- Loading attendee information.
- Displaying success and error messages.
4. Application Features --- User Interface Functionality

Uses the HTML, CSS, and JavaScript layers to provide the complete
student and organizer experience.
Application Workflow
Student Workflow
1. The student opens the application.
2. The application loads upcoming events from Supabase.
3. The student browses, searches, or filters the available events.
4. The student opens an event to view its complete details.
5. The student enters their name, student ID, and email address.
6. JavaScript validates the submitted information.
7. The application checks registration eligibility, including duplicate
   registration and event capacity.
8. A valid registration is stored in Supabase.
9. The student receives a success or error message.
10. The student can view their registered events.
Organizer Workflow
1. The organizer opens the organizer login page.
2. The organizer signs in using authorized credentials.
3. The application verifies authentication and access permissions.
4. The organizer views the event management interface.
5. The organizer creates, edits, or deletes events.
6. The organizer opens an event to view its registered attendees.
7. The application displays attendee information and registration
   counts.
8. The organizer monitors registered seats and remaining capacity.
Database Design
Supabase provides a PostgreSQL database for storing application
information.

The initial database design can use the following tables.
1. Events Table
Stores the information about college events.

  Column        Description
  id            Unique event identifier.
title         Name of the event.
description   Complete event description.
date          Event date.
time          Event time.
venue         Event location.
category      Event category.
capacity      Maximum number of participants.
created_at    Record creation timestamp.
2. Registrations Table
Stores student registrations for events.

  Column         Description
  id             Unique registration identifier.
event_id       Reference to the registered event.
student_name   Name of the student.
student_id     Student's college identification number.
email          Student's email address.
created_at     Registration timestamp.

The event_id field should reference the corresponding record in the
Events table.

A database-level uniqueness rule should prevent the same student from
registering for the same event more than once. Registration capacity
should also be enforced safely at the database level to avoid
overbooking when multiple students register simultaneously.
3. Organizer Authentication
Organizer authentication can be handled through Supabase Authentication
rather than storing plain-text passwords in a custom database table.

Organizer access should be restricted through suitable authentication
checks and database policies.
Note: The tables and fields above describe the proposed database
structure. Adjust the names and data types to match the actual
Supabase schema used in the project.

Security and Validation
Security and data validation are important parts of the application.

The project uses or aims to implement the following measures:
- Form validation: Required fields must be completed before
  registration.
- Duplicate prevention: A student should not be able to register
  for the same event multiple times.
- Capacity validation: Registration should stop when the event
  reaches its maximum capacity.
- Organizer authentication: Only authorized organizers should
  access management functionality.
- Row Level Security (RLS): Database policies should restrict
  users to permitted operations.
- Protected credentials: Supabase service-role keys must never be
  exposed in frontend code.
- Database constraints: Important rules, such as unique
  registrations, should be enforced by the database rather than
  relying only on frontend JavaScript.
Project Structure
A possible project structure is shown below. The actual filenames may
differ depending on the implementation.
event-management-system/
│
├── index.html
│
├── pages/
│   ├── events.html
│   ├── event-details.html
│   ├── my-registrations.html
│   └── organizer-login.html
│
├── organizer/
│   ├── dashboard.html
│   ├── manage-events.html
│   └── attendees.html
│
├── css/
│   ├── style.css
│   └── organizer.css
│
├── js/
│   ├── supabase-client.js
│   ├── events.js
│   ├── registration.js
│   └── organizer.js
│
├── assets/
│   └── images/
│
└── README.md
This is a suggested organization for separating page structure, styling,
database connectivity, and application functionality.
Getting Started
Follow these steps to run the project locally.
Prerequisites
Make sure you have:
- A computer with Windows, macOS, or Linux.
- A modern web browser.
- Visual Studio Code or another code editor.
- Git installed on your system.
- A Supabase account and project.
1. Clone the Repository
Open your terminal and run:
git clone <YOUR_GITHUB_REPOSITORY_URL>
2. Open the Project Folder
cd event-management-system
Open the folder in Visual Studio Code:
code .
3. Configure Supabase
Create a Supabase project and configure the database tables,
authentication, and Row Level Security policies.
4. Configure the Supabase Client
Add the Supabase project URL and publishable key to the application's
client configuration.

For a JavaScript project using the Supabase JavaScript library, the
configuration follows this pattern:
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'YOUR_SUPABASE_PROJECT_URL';
const supabaseKey = 'YOUR_SUPABASE_PUBLISHABLE_KEY';

export const supabase = createClient(
    supabaseUrl,
    supabaseKey
);
Use the configuration approach that matches the actual project setup.
Never place a Supabase service-role key in browser-side code.
5. Run the Application
If the project uses regular HTML, CSS, and JavaScript files, open the
main HTML file using a local development server, such as the Live Server
extension in Visual Studio Code.

Once the server is running, open the displayed local URL in your
browser.
Supabase Configuration
The following steps describe the expected backend setup:
1. Create a new project in Supabase.
2. Open the SQL Editor.
3. Create the Events table.
4. Create the Registrations table.
5. Add the required primary keys and foreign-key relationships.
6. Configure unique constraints to prevent duplicate registrations.
7. Enable Row Level Security on the relevant tables.
8. Create policies for permitted student and organizer operations.
9. Configure Supabase Authentication for organizer sign-in.
10. Add the project URL and publishable key to the frontend
    configuration.
11. Insert a few sample events for testing.
The exact policies should reflect the application's identity model. For
example, organizer-only event management must be enforced by database
policies, not merely by hiding buttons in the frontend.
Sample Data
A few sample events can be added to demonstrate the application.

Example events:

  Event                             Category    Venue                  Capacity
  Web Development Workshop          Technical   Computer Lab                 50
AI and Machine Learning Seminar   Technical   Seminar Hall                100
Cultural Fest                     Cultural    College Auditorium          200
Coding Competition                Technical   Innovation Lab               60
Photography Contest               Creative    Main Campus                  40

These are demonstration examples. Actual event dates, times,
descriptions, and availability should be configured in the database.
Future Enhancements
The project can be extended with additional features in future versions:
- Event Cancellation: Allow students to cancel their registrations
  when permitted.
- Date-Based Sorting: Sort events by upcoming dates.
- Dashboard Summary: Display total events, total registrations,
  and available seats.
- Email Notifications: Send registration confirmations and event
  updates through an external email service.
- QR Code Check-In: Generate registration QR codes and verify
  attendance at event venues.
- Event Categories: Add more categories and advanced filtering.
- Attendance Tracking: Allow organizers to mark registered
  students as present.
- Export Attendee Lists: Download event registration data for
  reporting.
- Improved User Profiles: Provide a dedicated student profile and
  registration history.
The initial version focuses on the core event browsing, registration,
and organizer management workflow. Advanced notifications and additional
integrations can be considered after the main features are stable.
Learning Outcomes
This project provides practical experience in:
- Building multi-page web applications using HTML and CSS.
- Implementing interactive functionality with JavaScript.
- Connecting a frontend application to Supabase.
- Designing relational database tables.
- Performing CRUD operations (Create, Read, Update, and Delete).
- Implementing form validation and error handling.
- Understanding authentication and authorization.
- Configuring Row Level Security policies.
- Managing project versions using Git and GitHub.
- Separating frontend presentation, application logic, and database
  responsibilities.
Contributing
Contributions and suggestions are welcome.

If you want to contribute:
1. Fork the repository.
2. Create a new branch for your changes.
3. Make your changes and test them.
4. Commit your changes with a meaningful message.
5. Push the branch to your fork.
6. Open a Pull Request describing your contribution.
License
This project is developed as an academic mini project. A license can be
added to the repository if the project is intended for public reuse or
distribution.
Author
Event Management System
Developed as a web development mini project.

Built with: HTML · CSS · JavaScript · Supabase
Making college event discovery and registration simpler, more
organized, and accessible.
