import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const lessons = [
  ["web","How the web works","Browsers, servers, requests and responses.","A website is delivered through a request-response cycle. Your browser requests a resource and a server responds with HTML, CSS, JavaScript, images or data.\n\nKey ideas: browser, server, URL and HTTP.\n\nTask: inspect the Network tab in your browser developer tools.",1,12,true],
  ["web","HTML foundations","Build the structure of a page.","HTML describes the meaning and structure of page content. Use headings, paragraphs, links, lists, images and semantic landmarks.\n\nTask: create a profile page with a heading, paragraph, list and link.",2,20,false],
  ["web","CSS and layout","Style pages with the box model and Flexbox.","CSS controls presentation, spacing, typography and layout. The box model consists of content, padding, border and margin.\n\nTask: style your profile page and align two cards with Flexbox.",3,25,false],
  ["web","Responsive design","Make interfaces adapt to different screens.","Responsive design uses flexible layouts, relative units and media queries. Start with a narrow layout, then add breakpoints where needed.\n\nTask: make a page work on mobile and desktop.",4,20,false],
  ["javascript","Variables and data","Store and transform information.","JavaScript variables use const and let. Common values include strings, numbers, booleans, arrays, objects and null.\n\nTask: create an object describing a course and print its title and lesson count.",5,20,false],
  ["javascript","Conditions and loops","Make programs choose and repeat.","Use if/else for decisions and for/of to iterate through collections. Keep conditions readable.\n\nTask: loop through lesson titles and print each one with its number.",6,20,false],
  ["javascript","Functions","Package reusable logic.","Functions accept inputs, perform work and may return a result. Prefer small functions with clear names.\n\nTask: write a function that calculates the percentage of completed lessons.",7,20,false],
  ["javascript","Async JavaScript","Work with promises and network requests.","Network operations take time. async/await makes promise-based code easier to read. Always handle errors with try/catch.\n\nTask: fetch JSON and render loading, success and error states.",8,25,false],
  ["react","Components and JSX","Build interfaces from reusable pieces.","React components are functions that return UI. JSX describes markup in JavaScript. Split repeated UI into components.\n\nTask: build a reusable CourseCard component.",9,25,false],
  ["react","Props and state","Make components respond to user input.","Props pass information into components. State stores values that change over time. Use event handlers to update state.\n\nTask: create a counter and a filterable list.",10,25,false],
  ["react","Hooks","Manage state and side effects.","useState stores local state. useEffect synchronizes with external systems. Keep hooks at the top level of components.\n\nTask: load a list and show loading, error and success states.",11,25,false],
  ["react","Routing and forms","Create multi-screen experiences.","A modern app often has routes and forms. Validate input and provide clear feedback. Never rely only on client-side validation.\n\nTask: build a registration form with validation messages.",12,25,false],
  ["backend","Node.js foundations","Run JavaScript on the server.","Node.js runs JavaScript outside the browser. Server code can read environment variables, access databases and expose HTTP endpoints.\n\nTask: create a JSON health endpoint.",13,25,false],
  ["backend","REST APIs","Design predictable endpoints.","REST APIs expose resources through HTTP methods such as GET, POST, PATCH and DELETE. Return suitable status codes and validate input.\n\nTask: design endpoints for listing, creating and completing lessons.",14,25,false],
  ["backend","Authentication","Understand identity and sessions.","Authentication verifies who a user is. Authorization decides what that user may do. Never trust an identity supplied only by the browser.\n\nTask: draw a sign-in flow and mark which checks happen on the server.",15,25,false],
  ["backend","Validation and security","Treat all incoming data as untrusted.","Validate request bodies, limit input sizes, protect secrets on the server and use parameterized database operations.\n\nTask: list validation rules for a ticket redemption endpoint.",16,25,false],
  ["database","Relational data","Model entities and relationships.","Relational databases store data in tables. Primary keys identify rows; foreign keys connect records. Unique constraints prevent duplicates.\n\nTask: sketch tables for students, courses, lessons and progress.",17,25,false],
  ["database","SQL essentials","Read and change structured data.","SELECT reads data, INSERT adds rows, UPDATE changes rows and DELETE removes rows. WHERE filters records and ORDER BY sorts them.\n\nTask: write a query that lists completed lessons for one student.",18,25,false],
  ["database","Neon and Prisma","Connect an application to PostgreSQL.","Neon provides hosted PostgreSQL. Prisma models tables in a schema and generates a type-safe client for database queries. Keep database credentials on the server.\n\nTask: define Student and Lesson models, then query published lessons with Prisma.",19,25,false],
  ["database","Database security","Protect data at the database boundary.","Use constraints, transactions, least-privilege access and parameterized queries. For one-time actions, make validation and state changes atomic.\n\nTask: explain why a one-use ticket must be redeemed in one database transaction.",20,25,false],
  ["ship","Git and GitHub","Track changes and collaborate.","Git records snapshots of your project. Branches let you work independently; commits describe meaningful changes; remotes share code.\n\nTask: create a repository, commit a small change and open a pull request.",21,20,false],
  ["ship","Environment variables","Keep configuration out of source code.","Environment variables configure deployments. Never commit API tokens, database passwords or private keys. Use separate values for development and production.\n\nTask: create an .env.example with blank placeholders and add the real .env file to .gitignore.",22,15,false],
  ["ship","Deploy with Vercel","Publish a web application.","A deployment builds your application and makes it available online. Check build logs, environment variables and runtime logs when troubleshooting.\n\nTask: deploy a small Next.js project and verify its production URL.",23,25,false],
  ["ship","Final fullstack project","Combine frontend, backend and data.","Plan a small product, design its data model, implement the interface and API, add authentication, test important flows and deploy it.\n\nDeliverable: a responsive learning tracker with lessons, progress and a protected admin workflow.",24,60,false]
];

try {
  for (const [moduleSlug,title,description,content,position,durationMinutes,isFree] of lessons) {
    await prisma.lesson.upsert({
      where: { moduleSlug_position: { moduleSlug, position } },
      create: { moduleSlug,title,description,content,position,durationMinutes,isFree,published:true },
      update: { title,description,content,durationMinutes,isFree,published:true }
    });
  }
  console.log(`WHITE CODE seed complete: ${lessons.length} lessons.`);
} finally {
  await prisma.$disconnect();
}
