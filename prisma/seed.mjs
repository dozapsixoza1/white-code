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

const ruLessons = [
  [
    "Как работает интернет",
    "Браузер, сервер, запросы и ответы.",
    "Сайт работает по циклу запросов и ответов. Браузер запрашивает ресурс, а сервер возвращает HTML, CSS, JavaScript, изображения или данные.\n\nОсновные понятия: браузер, сервер, URL и HTTP.\n\nЗадание: открой вкладку Network в инструментах разработчика браузера."
  ],
  [
    "Основы HTML",
    "Создай структуру веб-страницы.",
    "HTML задаёт смысл и структуру содержимого страницы. Используй заголовки, абзацы, ссылки, списки, изображения и семантические блоки.\n\nЗадание: создай страницу профиля с заголовком, абзацем, списком и ссылкой."
  ],
  [
    "CSS и компоновка",
    "Оформи страницу с помощью CSS и Flexbox.",
    "CSS отвечает за внешний вид, отступы, типографику и расположение элементов. Блочная модель состоит из содержимого, внутренних отступов, границы и внешних отступов.\n\nЗадание: оформи страницу профиля и выровняй две карточки с помощью Flexbox."
  ],
  [
    "Адаптивный дизайн",
    "Настрой интерфейс для разных экранов.",
    "Адаптивный дизайн использует гибкие макеты, относительные единицы и медиазапросы. Начинай с узкого экрана и добавляй точки изменения макета по необходимости.\n\nЗадание: сделай страницу удобной на телефоне и компьютере."
  ],
  [
    "Переменные и данные",
    "Сохраняй и преобразуй информацию.",
    "В JavaScript используются const и let. Основные типы значений: строки, числа, логические значения, массивы, объекты и null.\n\nЗадание: создай объект курса и выведи его название и количество уроков."
  ],
  [
    "Условия и циклы",
    "Научи программу выбирать и повторять действия.",
    "Используй if/else для принятия решений и for/of для перебора коллекций. Старайся писать понятные условия.\n\nЗадание: перебери названия уроков и выведи каждый с его номером."
  ],
  [
    "Функции",
    "Объединяй повторяющуюся логику.",
    "Функции принимают входные данные, выполняют действия и могут возвращать результат. Предпочитай небольшие функции с понятными названиями.\n\nЗадание: напиши функцию, которая вычисляет процент завершённых уроков."
  ],
  [
    "Асинхронный JavaScript",
    "Работай с Promise и сетевыми запросами.",
    "Сетевые операции занимают время. async/await упрощает работу с Promise. Всегда обрабатывай ошибки с помощью try/catch.\n\nЗадание: получи JSON и отобрази состояния загрузки, успеха и ошибки."
  ],
  [
    "Компоненты и JSX",
    "Создавай интерфейс из повторно используемых частей.",
    "Компоненты React — это функции, которые возвращают интерфейс. JSX описывает разметку внутри JavaScript. Выноси повторяющиеся элементы в отдельные компоненты.\n\nЗадание: создай переиспользуемый компонент CourseCard."
  ],
  [
    "Props и state",
    "Реагируй на действия пользователя.",
    "Props передают данные компонентам. State хранит значения, которые меняются со временем. Для обновления состояния используй обработчики событий.\n\nЗадание: создай счётчик и список с фильтрацией."
  ],
  [
    "Хуки React",
    "Управляй состоянием и побочными эффектами.",
    "useState хранит локальное состояние. useEffect синхронизирует компонент с внешними системами. Вызывай хуки только на верхнем уровне компонента.\n\nЗадание: загрузи список и покажи состояния загрузки, ошибки и успеха."
  ],
  [
    "Маршрутизация и формы",
    "Создавай экраны и формы.",
    "Современное приложение обычно содержит маршруты и формы. Проверяй ввод и показывай понятные сообщения. Не полагайся только на проверку на стороне браузера.\n\nЗадание: создай форму регистрации с сообщениями валидации."
  ],
  [
    "Основы Node.js",
    "Запускай JavaScript на сервере.",
    "Node.js запускает JavaScript вне браузера. Серверный код может читать переменные окружения, обращаться к базам данных и предоставлять HTTP API.\n\nЗадание: создай JSON-эндпоинт проверки состояния сервера."
  ],
  [
    "REST API",
    "Проектируй понятные эндпоинты.",
    "REST API предоставляет ресурсы через HTTP-методы GET, POST, PATCH и DELETE. Возвращай подходящие статус-коды и проверяй входные данные.\n\nЗадание: спроектируй API для списка уроков, создания уроков и отметки о завершении."
  ],
  [
    "Аутентификация",
    "Разберись в идентификации и сессиях.",
    "Аутентификация подтверждает личность пользователя. Авторизация определяет, какие действия ему разрешены. Никогда не доверяй идентификатору, который приходит только из браузера.\n\nЗадание: нарисуй процесс входа и отметь, какие проверки выполняются на сервере."
  ],
  [
    "Валидация и безопасность",
    "Считай все входящие данные недоверенными.",
    "Проверяй тела запросов, ограничивай размер входных данных, храни секреты на сервере и используй параметризованные запросы к базе данных.\n\nЗадание: перечисли правила проверки данных для эндпоинта активации билета."
  ],
  [
    "Реляционные данные",
    "Моделируй сущности и связи.",
    "Реляционные базы данных хранят информацию в таблицах. Первичные ключи идентифицируют строки, внешние ключи связывают записи, а уникальные ограничения предотвращают дубликаты.\n\nЗадание: набросай таблицы студентов, курсов, уроков и прогресса."
  ],
  [
    "Основы SQL",
    "Читай и изменяй структурированные данные.",
    "SELECT читает данные, INSERT добавляет строки, UPDATE изменяет записи, а DELETE удаляет их. WHERE фильтрует записи, ORDER BY сортирует результаты.\n\nЗадание: напиши запрос, который выводит завершённые уроки одного студента."
  ],
  [
    "Neon и Prisma",
    "Подключи приложение к PostgreSQL.",
    "Neon предоставляет облачную PostgreSQL. Prisma описывает таблицы в схеме и генерирует типобезопасный клиент для запросов к базе. Храни учётные данные базы только на сервере.\n\nЗадание: опиши модели Student и Lesson, затем получи опубликованные уроки через Prisma."
  ],
  [
    "Безопасность базы данных",
    "Защищай данные на уровне базы.",
    "Используй ограничения, транзакции, минимальные привилегии и параметризованные запросы. Для одноразовых действий проверка и изменение состояния должны быть атомарными.\n\nЗадание: объясни, почему одноразовый билет нужно активировать в одной транзакции базы данных."
  ],
  [
    "Git и GitHub",
    "Отслеживай изменения и работай вместе.",
    "Git сохраняет снимки проекта. Ветки позволяют работать независимо, коммиты описывают изменения, а удалённые репозитории помогают делиться кодом.\n\nЗадание: создай репозиторий, закоммить небольшое изменение и открой pull request."
  ],
  [
    "Переменные окружения",
    "Храни настройки отдельно от исходного кода.",
    "Переменные окружения настраивают приложение при запуске и деплое. Никогда не добавляй в репозиторий API-токены, пароли базы данных или приватные ключи.\n\nЗадание: создай .env.example с пустыми значениями и добавь настоящий .env в .gitignore."
  ],
  [
    "Деплой на Vercel",
    "Опубликуй веб-приложение.",
    "Деплой собирает приложение и делает его доступным в интернете. При поиске проблем проверяй логи сборки, переменные окружения и runtime-логи.\n\nЗадание: задеплой небольшой проект Next.js и проверь production-ссылку."
  ],
  [
    "Финальный fullstack-проект",
    "Объедини frontend, backend и данные.",
    "Спланируй небольшой продукт, спроектируй модель данных, реализуй интерфейс и API, добавь аутентификацию, проверь важные сценарии и выполни деплой.\n\nРезультат: адаптивный трекер обучения с уроками, прогрессом и защищённой панелью администратора."
  ]
];

try {
  for (const [moduleSlug,title,description,content,position,durationMinutes,isFree] of lessons) {\n    const [titleRu, descriptionRu, contentRu] = ruLessons[position - 1];
    await prisma.lesson.upsert({
      where: { moduleSlug_position: { moduleSlug, position } },
      create: { moduleSlug,title,titleRu,description,descriptionRu,content,contentRu,position,durationMinutes,isFree,published:true },
      update: { title,titleRu,description,descriptionRu,content,contentRu,durationMinutes,isFree,published:true }
    });
  }
  console.log(`WHITE CODE seed complete: ${lessons.length} lessons.`);
} finally {
  await prisma.$disconnect();
}
