# dmsp_frontend_prototype app
![Next.js](https://img.shields.io/badge/Next.js-v14.2.25-blue)
![Node.js](https://img.shields.io/badge/Node.js-v22.1.0-green)
![License](https://img.shields.io/badge/License-MIT-yellow)

## Table of Contents
- [Introduction](#introduction)
- [Features](#features)
- [Getting Started](#getting-started)
    - [Prerequisites](#prerequisites)
    - [Installation](#installation)
    - [Running the App](#running-the-app)
    - [Building for Production](#building-for-production)
    - [Docker Setup](#docker-setup)
- [Localization](#localization)
- [Checking for vulnerabilities](#scans)
- [Upgrading TinyMCE](#upgrading-tinymce)
- [Environment variables](#environment-variables)
- [Project Structure](#project-structure)
- [Authentication](#authentication)
- [Testing](#testing)
- [API Routes](#api-routes)
- [Working with GraphQL](#working-with-graphql)
- [Automated Versioning](#automated-versioning)
- [Contributing](#contributing)
- [Contributors](#contributors)
- [License](#license)

## Introduction
The dmsp_frontend_app is a web application built using NextJS React framework and TypeScript. The app serves up all the pages for the DMP Tool, and uses Apollo GraphQL Client to make requests to the backend server.

The app is a hybrid framework using both frontend and backend logic. The app includes some API endpoints for dealing with authentication - namely for creating an http-only auth cookie, and for checking auth state, and deleting the auth cookie. It also uses middleware to control access to pages based on authentication and roles.

### Graphql Queries and Mutations
This app is using graphql-codegen to generate types from graphql queries and mutations. Please place your queries in the `graphql` directory and name the file like `graphql/<name>.<query|mutation>.graphql` per the `codegen.ts` config file.
This will generate the `generated/graphql.ts` file, and you can use the generated functions or documents to make the graphql requests.

Once the schema has been added, you will need to run `npm run generate` this kicks off a script that builds out Typescript Types for the new schema and queries. The schema is dependent on the graphql server running at `dmsp_backend_prototype` in order to successfully generate.

This app was bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Features
- **App Router:** Leverages the new App Router for improved routing and page structure.
- **API Routes:** Custom API routes for handling authentication using JWT tokens.
- **Apollo Client:** Uses Apollo Client to make GraphQL requests to the backend
- **SCSS/CSS Modules:** Uses Sass along with CSS Modules for styling.
- **Unit Testing:** Uses Jest with React Testing Library
- **Accessibility Testing:** Uses jest-axe package
- **UI Components:** React Aria Components library used with custom components
- **Authentication:** Auth tokens from backend stored in cookie. Token is passed via headers in requests to backend

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org) v22.1.0
- [npm](https://www.npmjs.com/) v10.9.1
- [Docker Desktop](https://www.docker.com/products/docker-desktop/)
-- Docker Desktop gives you Docker Engine, Docker CLI client, and Docker Compose

### Installation
1. Clone the repository
```bash
git clone git@github.com:CDLUC3/dmsp_frontend_prototype.git
cd dmsp_frontend_prototype
npm install
```
2. Install dependencies
```bash
npm install
```

### Localization
The app is using `next-intl` for internationalization (i18n) with prefix-based routing (i.e., a dynamic [locale] segment will be included in the path, like `/en-US/account/connections`). We will be using the four-letter locales, meaning a combination of the two-letter language code and the two-letter country code (i.e., `en-US`).

The `i18n/request.ts` loads translation files, and `i18n/routing.ts` tells `next-intl` which locales shall be supported. The list of supported locales and the default locale are defined in `config/i18nConfig.ts`.

All content to be translated will be located under the `messages` directory, with content being separated out under locales, `messages/en-US/errors.json` and files being organized by components, `messages/en-US/home.json`.

#### How the locale is determined
The middleware (`proxy.ts`) determines which locale to use for each request, using the following priority of checks:

1. **Locale in the URL** - If the path starts with a supported locale (e.g., `/pt-BR/projects`), that locale is used.
2. **Logged-in user's saved language** - The `languageId` from the user's JWT in the access token cookie (named by `ACCESS_TOKEN_NAME`).
3. **The `NEXT_LOCALE` cookie** - `next-intl` sets this to the last locale the user visited.
4. **The browser language** - The `Accept-Language` header. An exact match (e.g., `pt-BR`) is preferred, otherwise it falls back to a match on the language only (e.g., `pt`).
5. **The default locale** - From `config/i18nConfig.ts`, which is currently `en-US`.

If the URL does not already include a locale, the middleware redirects to the same path prefixed with the resolved locale (e.g., `/projects` → `/en-US/projects`), preserving any query string.

#### Preserving the locale when navigating
To keep the user in their current locale, import the navigation helpers from `@/i18n/routing` instead of from `next/link` or `next/navigation`:

```
import { Link, redirect, usePathname, useRouter, getPathname } from '@/i18n/routing';
```

These are locale-aware wrappers created by `next-intl`'s `createNavigation`, so paths should be written **without** a locale prefix and the current locale will be added automatically:

```
const router = useRouter();
router.push('/projects'); // navigates to /pt-BR/projects when the current locale is pt-BR

<Link href="/projects">{t('projects')}</Link>
```

Using `next/link` or `next/navigation`'s `useRouter` with an unprefixed path will drop the locale, causing the middleware to re-resolve it (and possibly switch the user to a different locale). To switch locales explicitly, pass the `locale` option, e.g., `router.replace(pathname, { locale: 'pt-BR' })`.

The `NextIntlClientProvider` is wrapped around the children in layout.tsx
```
        <NextIntlClientProvider messages={messages}>
          {children}
        </NextIntlClientProvider>
```

This allows components to reference the content from a page, like:
```
import {useTranslations} from 'next-intl';
import {Link} from '@/i18n/routing';

export default function HomePage() {
  const t = useTranslations('HomePage');
  return (
    <div>
      <h1>{t('title')}</h1>
      <Link href="/about">{t('about')}</Link>
    </div>
  );
}
```

Additional examples of how to use the translation keys:
```
    <PageHeader title={t('title')} />
    <p>{t('content', { name })}</p>
    <p>{t('itemCount', { count: 1 })}</p>
    <p>
      {t.rich('message', {
        guidelines: (chunks) => <a href="/guidelines">{chunks}</a>
      })}
    </p>
    {t.rich('markup', {
      important: (chunks) => <b>${chunks}</b>
    })}
    <div dangerouslySetInnerHTML={{ __html: t.raw('raw') }} />
    <p>{t('general')}</p>
```
with the translation definitions looking like:
```
    "LocaleTest": {
    "title": "Localization Test",
    "content": "Hello {name}!",
    "itemCount": "{count, plural, one {You have {count} item} other {You have {count} items}}",
    "message": "Please refer to <guidelines>the guidelines</guidelines>.",
    "markup": "This is <important>important</important>",
    "raw": "&lt;script&gt;alert('Hacked!')&lt;/script&gt;",
    "general": "This is new content"
  },
```

For more documentation on what is available in `next-intl`, go to: https://next-intl-docs.vercel.app/docs/getting-started

#### Crowdin - Localization Management Platform
We have a free, open-source license with Crowdin: http://crowdin.com.

In the app, we are using the Crowdin Cli to upload content, and download translated files from the site.

You can log into the site with the `dmsp-translate` account, and navigate to `https://crowdin.com/project/dmptool` to see the source files and translations.

First you must install crowdin client: `npm install -g @crowdin/cli`

In order to upload new changes to the content, run the following scripts from package.json:
- `crowdin:upload` - to upload content changes in english
- `crowdin:download` - to download any new translations

For more documentation on Crowdin, go to:
- https://crowdin.com/
- https://crowdin.github.io/crowdin-cli/

### Scans
We provide npm scripts for different scan levels: `trivy-high` runs a blocking scan for `HIGH` and `CRITICAL` vulnerabilities, `trivy-med` runs a non-blocking scan for `MEDIUM` and `LOW` vulnerabilities, and trivy-all runs both scans in sequence. 

To help ensure code security, this project uses `Trivy` for vulnerability scanning. The pre-commit hook automatically runs `trivy-high` script to prevent commits with serious vulnerabilities, and also runs `trivy-med` to report (but not block) lower-severity issues. You need to install `trivy` locally for this to work.

### Upgrading TinyMCE
The browser loads the TinyMCE editor from a copy committed to `public/tinymce/` (`/tinymce/tinymce.min.js`), not from `node_modules`. The `tinymce` npm package only provides the TypeScript types, so bumping its version in `package.json` does not upgrade the editor that users run. When upgrading TinyMCE (for example, to fix a vulnerability), update both.

1. Install the new version, pinned to an exact version:
```bash
npm install --save-exact tinymce@<version>
```
2. From the project root, replace `public/tinymce/` with the files the app needs from `node_modules/tinymce`. Deleting the folder first makes sure no files from the old version are left behind.
```bash
rm -rf public/tinymce && mkdir -p public/tinymce/icons public/tinymce/models public/tinymce/themes
cd node_modules/tinymce
cp -R icons/default ../../public/tinymce/icons/
cp -R models/dom ../../public/tinymce/models/
cp -R themes/silver ../../public/tinymce/themes/
cp -R plugins skins ../../public/tinymce/
cp tinymce.min.js tinymce.js tinymce.d.ts package.json license.md composer.json bower.json README.md CHANGELOG.md ../../public/tinymce/
cd ../..
```
3. Confirm the copied version matches the version you installed:
```bash
grep '"version"' public/tinymce/package.json node_modules/tinymce/package.json
```
4. For a major version upgrade, check TinyMCE's migration notes against the editor config in `components/TinyMCEEditor/tinyMCEConfig.ts`.
5. Test the editor in the browser (formatting, lists, links, tables, and loading existing content), then run `npm run lint`, `npm run type-check`, and `npm test`.


### Environment Variables
For the development environment, the environment variables are stored at `.env.local`. This is set as the default env file in jest.setup.ts.
These variables must be set in order for the app to work.

* `NEXT_PUBLIC_BASE_URL` - Base url for this app (e.g., "http://localhost:3000")
* `NEXT_PUBLIC_SERVER_ENDPOINT` - Base url for backend server (e.g., "http://localhost:4000")
* `NEXT_PUBLIC_NARRATIVE_ENDPOINT` - Base url when running the narrative generator locally. The narrative generator (i.e., `dmptool-narrative-generator`) generates the plan in different formats (HTML, PDF, etc)
* `NEXT_PUBLIC_GRAPHQL_SERVER_ENDPOINT` - Graphql server schema endpoint (e.g., "http://localhost:4000/graphql")
* `NEXT_PUBLIC_AUTH_ENDPOINT` - Browser-facing base url for the auth service, `dmptool-auth` (e.g., "http://localhost:4646")
* `AUTH_ENDPOINT` - Base url for the auth service, used for server-side code. Inside Docker this can differ from the browser-facing url (e.g., "http://auth:4646")
* `TOKEN_ISSUER` - Expected issuer (`iss`) of tokens from the auth service (e.g., "http://auth:4646")
* `TOKEN_AUDIENCE` - Expected audience (`aud`) of tokens from the auth service (e.g., "dmptool-ui")
* `ACCESS_TOKEN_NAME` - Name of the access token cookie (e.g., "dmptool_access")
* `REFRESH_TOKEN_NAME` - Name of the refresh token cookie (e.g., "dmptool_refresh")
* `SSO_PENDING_TOKEN_NAME` - Name of the cookie that holds a temporary token for SSO users who don't have an account yet (e.g., "dmptool_sso_pending")
* `SERVER_ENDPOINT` - Server endpoint for backend Apollo server, used for server-side code (e.g., "http://localhost:4000")
* `SERVER_LOG_LEVEL` - The log level for the server (e.g., "info", "debug", "error")

### Running the App
```bash
npm run dev
```

### Building for Production
```bash
npm run build
npm run start
```

### Docker Setup
This project users Docker for both development and production environments. The setup is managed with `docker-compose.yml` files that build off `Dockerfile.dev` for development and `Dockerfile.prod` for production. Additionally, the project includes a `buildspec.yaml` file for AWS CodeBuild, which also references these Dockerfiles.

#### Development
1. Build and run the development Docker containers
```bash
docker-compose build
docker-compose up
```

2. To stop the docker container, run
```bash
docker-compose down
```

3. Run the following to check that your container is up
```bash
docker container ls -a
```
4. Access the site at http://localhost:3000

#### Production
1. Build and run the production Docker container
```bash
docker build -f Dockerfile.prod -t dmsp_frontend_prototype:dmsp_frontend_prod .

docker run -p 3000:3000 dmsp_frontend_prototype:dmsp_frontend_prod
```
2. Access the Next.js app at http://localhost:3000


## Project Structure
### Route Groups & Embeddable Pages
Most pages live under `app/[locale]/`, which is wrapped by `app/[locale]/layout.tsx` — this provides the shared `Header`, `SubHeader`, and `Footer`, along with the app's core providers (`NextIntlClientProvider`, `ApolloWrapper`, `AuthProvider`, `CsrfProvider`, `ToastProviderWrapper`).

Some pages need to render **without** that shared chrome — for example, the public DMP landing page at `app/(embed)/[locale]/dmps/[...slug]/page.tsx`, which is meant to be embeddable/linkable on its own (e.g. as a DOI landing page) rather than appearing as part of the main app shell.

To achieve this, we use a Next.js [route group](https://nextjs.org/docs/app/building-your-application/routing/route-groups) — the `(embed)` folder. Route group names in parentheses are not part of the URL, so `app/(embed)/[locale]/dmps/[...slug]/page.tsx` still resolves to `/{locale}/dmps/{...slug}`. Because it lives outside `app/[locale]/`, it does **not** inherit `app/[locale]/layout.tsx` or any of the providers/chrome defined there — instead, `app/(embed)/[locale]/layout.tsx` provides its own minimal layout and whichever providers that page actually needs.

When adding a new page that should bypass the shared Header/Footer, it can be added under the `app/(embed)` directory.

```bash
|-- app/
|   |-- api
|       |-- setCookie
|           |-- __tests__
|           |-- route.ts
+|   |-- (embed)
+|       |-- [locale]
+|           |-- dmps
+|               |-- [...slug]
+|                   |-- __tests__
+|                   |-- page.tsx
+|                   |-- landing.module.scss
          |-- layout.tsx
+|   |-- [locale]
+|       |-- login
+|           |-- __tests__
+|           |-- login.module.scss
+|           |-- page.tsx
+|       |-- layout.tsx
+|       |-- page.tsx
+|       |-- not-found.tsx
|-- components/
|   |-- Header
|       |-- __tests__
|       |-- header.module.scss
|       |-- index.tsx
|   |-- context
|       |-- AuthContext.tsx
|       |-- CsrfContext.tsx
|-- e2e
|   |-- tests
|       |-- login.spec.ts
|   |-- playwright.config.ts
|-- generated
|   |-- fragment-masking.ts
|   |-- gql.ts
|   |-- graphql.ts
|   |-- index.ts
|-- graphql
|   |-- mutations
|       |-- affilations.mutations.graphql
|   |-- queries
|       |-- affiliations.query.graphql
|-- lib
|   |-- graphql
|       |-- apollo-wrapper.tsx
|       |-- client.ts
|       |-- apolloClient.ts
|       |-- graphqlHelper.ts
|       |-- errorTypePolicies.ts
|   |-- server
|       |-- auth.ts
|-- public
|   |-- images
|       |-- dmptool_logo_u166.svg
|-- styles
|   |-- globals.scss
|   |-- elements.scss
|-- utils
|   |-- logger.ts
|   |-- authHelper.ts
|   |-- authLink.ts
|   |-- errorHandler.ts
|-- buildspec.yaml
|-- codegen.ts
|-- docker-compose.yml
|-- DockerFile.dev
|-- Dockerfile.prod
|-- middleware.ts
|-- next.config.mjs
|-- package.json
|-- tsconfig.json
```


## Authentication
There are currently two context files, AuthContext.tsx and CsrfContext.tsx, that help manage the auth state and the csrf token state.

All forms submitted to the backend need to include the CSRF token in the header of the request. GraphQL queries have inherent handling of csrf protection as long as we remember to include the `CONTENT-TYPE` as `application/json`in the header, which is currently added by the `utils/authLink` used in the apollo client instance.

The endpoint to refresh the csrf token is called when getting a 403 returned from the backend server.

For authenticated requests made directly to the auth service, `authRequest` in `utils/authRequest.ts` refreshes the browser's auth cookies and retries once after a 401. Pass a callback that creates a fresh request each time; for writes, obtain a new CSRF token inside the callback and retry a rejected CSRF token once. A failed refresh returns the original 401 for the caller to handle, while other refresh errors propagate. `shouldRefresh` can exclude endpoint-specific 401 responses such as an incorrect current password. Concurrent browser refreshes share the same in-flight refresh, including those initiated by GraphQL.

## Testing
When new components or functions are added, corresponding unit tests should ideally be added. We want to shoot for above 70% coverage. React components are tested using jest and React Testing Library.

Unit tests should generally be placed in a `__tests__` folder adjacent to the component or file being tested.

End-to-end tests are written with [Playwright](https://playwright.dev) and live in the `e2e/` directory. `e2e/` is a separate npm package with its own `package.json`, `package-lock.json`, `playwright.config.ts` and `tsconfig.json`, so Playwright doesn't get installed with the app. It is ignored by Jest, ESLint, the root `tsconfig.json` and the Docker image.

### Setting up Playwright
The tests run against real services, so start the UI (`npm run dev`), `dmptool-apollo-server` and `dmptool-auth` locally first, with the local seed data loaded.

Start the services with `docker-compose up`. The UI container runs `npm --prefix e2e ci` when it starts, and because the repo is bind-mounted, the packages land in `e2e/node_modules` on your machine. Then copy `e2e/.env.example` to `e2e/.env` and run `npm run test:e2e` from the root. The Playwright browsers are downloaded the first time by the `pretest` script in `e2e/package.json`.

Without Docker, install the packages yourself:
 
 Manual commands:
```bash
cd e2e
npm ci                   # install @playwright/test
npx playwright install   # download the browsers (repeat after upgrading Playwright). This is run once per machine, then again only when Playwright's version changes. Browsers go into a shared cache, which on macOS is ~/Library/Caches/ms-playwright.
cp .env.example .env     # then check the test account emails and passwords
```

`e2e/.env` is git-ignored. It holds the emails and passwords of the test accounts the tests log in as.

### Test accounts
The tests log in as three dedicated test accounts. The researcher and admin belong to the "DMP Tool API Testing" affiliation (`https://dmptool.org/9a23da33da11`). The funder admin belongs to a separate "DMP Tool API Testing Funder" affiliation, so it can publish public templates that the admin can customize (an organization can't customize its own templates). They are created by data migration scripts in `dmptool-apollo-server` (`data-migrations/local-only`).

| Role | `ROLES` name | Email | Used for |
| --- | --- | --- | --- |
| `RESEARCHER` | `researcher` | `testresearcher@example.com` | Login, logout and researcher pages |
| `ADMIN` | `admin` | `testadmin@example.com` | Admin pages, such as organization templates and template customizations |
| `ADMIN` (funder) | `funderAdmin` | `testfunderadmin@example.com` | Publishing the funder templates that the admin customizes |

- **Never use a `SUPERADMIN` account in the tests.** A super admin can see and change data across every organization, so a test bug or a leaked session could affect data far beyond the test organization. Super admins can also see pages and data that admins can't, so tests run as one could pass even when the admin permission checks are broken.
- **Tests clean up after themselves.** A test that creates data (for example a template) deletes or archives it when it finishes, so runs don't build up data in the test organization.
- **Adding a role:** add it to `ROLES` in `tests/helpers/roles.ts` and add `E2E_<ROLE>_EMAIL` and `E2E_<ROLE>_PASSWORD` to `.env.example` (the role name is upper-cased, so `funderAdmin` reads `E2E_FUNDERADMIN_*`). `auth.setup.ts` then saves a session for it. For the AWS E2E pipeline, also add both variables to the CodeBuild project in `dmptool-infrastructure` (`templates/codebuild/e2e.yaml`), and create their SSM parameters in dev and stage.

### Running Playwright tests
From the repository root:

| Task | Command |
| --- | --- |
| Run all tests in Chromium, Firefox and WebKit | `npm run test:e2e` |
| Run all tests in Chromium only | `npm run test:e2e:chromium` |
| Open the Playwright UI | `npm run test:e2e:ui` |

To pass Playwright arguments, such as a test file or `--project`, put them after two `--`:

`npm run test:e2e -- -- plan.spec.ts --project=firefox`

You need two because `npm run test:e2e` calls a second npm command (`npm --prefix e2e test`), and each npm command uses up one `--`. With only one, the second npm treats flags like `--project=firefox` as its own settings and silently drops them, so the tests run in every browser. To avoid this, run Playwright directly from `e2e/: cd e2e && npx playwright test plan.spec.ts --project=firefox`.


From `e2e/`:

| Task | Command |
| --- | --- |
| Run all browsers | `npx playwright test` |
| Run Chromium only | `npx playwright test --project=chromium` |
| Run headed in Chromium | `npm run test:headed` |
| Run one spec file in Chromium | `npx playwright test plan.spec.ts --project=chromium` |
| Open the latest HTML report | `npx playwright show-report` |

`npx playwright` commands only work from `e2e/`, where Playwright and its config are installed.

Before the browser projects run, the `setup` project (`tests/auth.setup.ts`) logs in once per role and saves the login cookies to `e2e/playwright/.auth/<role>.json`. A spec with `test.use(asRole('admin'))` loads those cookies into each test's new browser, so it starts logged in. A spec with `test.use(loggedOut)` starts with no cookies (see `tests/helpers/roles.ts`). The `cleanup` project deletes the saved sessions when the run ends.

Access tokens expire after 15 minutes, and a full run takes longer than that. So before a test uses a saved session, `asRole()` refreshes it if its access token has less than 5 minutes left. Hooks that call Apollo directly get the session from `freshSession(role)` for the same reason, rather than reading `authFile(role)`.

Reports are written to `e2e/playwright-report/` and `e2e/test-results/`. Both are git-ignored.

### Running against the local dev server
The tests run one at a time (`workers: 1` in `playwright.config.ts`), locally as well as on CI. Locally they run against the Next.js dev server, which builds each page the first time it's visited, so several tests at once slow it down and tests time out. A full run takes longer this way, but its failures are real ones. For a short run, you can run more at once with `--workers`, for example `npx playwright test plan.spec.ts --workers=3`.

The dev server also keeps every page it builds in memory. During long runs it can reach its memory limit and restart itself, printing "Server is approaching the used memory threshold, restarting..." in the container's log (`docker compose logs dmsp-frontend-prototype`). Tests that are loading a page at that moment fail with errors like `net::ERR_CONNECTION_RESET`. To avoid this:

- **Restart the UI container before a full run**, so it starts with little memory in use: `docker compose restart dmsp-frontend-prototype`.
- **While working on tests, run only the spec file you're changing**, in Chromium. From `e2e/`:
  ```bash
  # One spec file
  npx playwright test plan.spec.ts --project=chromium

  # One test, by the line its test() starts on
  npx playwright test plan.spec.ts:142 --project=chromium

  # One test, by its name (-g matches any part of the name, including the describe block's title)
  npx playwright test -g "a mock project with no funder" --project=chromium
  ```
  The `setup` and `cleanup` projects still run first and last, so the test starts logged in.
- **The memory limit is already raised:** the UI service in `docker-compose.yml` sets `NODE_OPTIONS=--max-old-space-size=8192` (8 GB, up from Node's default of about 4 GB). This delays the restart, but doesn't prevent it. If you change the value, recreate the container with `docker compose up dmsp-frontend-prototype`; a plain restart keeps the old setting.

CI isn't affected: the deployed environments run a production build, which builds every page in advance and doesn't restart itself.

### Handling traces, reports and saved sessions
Playwright traces record each action, the text typed with `fill()`, network requests (including session cookies), and page snapshots. The HTML report embeds the traces, so treat reports, traces and saved sessions as sensitive.

- **Traces are only recorded on CI**. `trace: 'on-first-retry'` records a trace when a failed test is retried, and tests are only retried on CI. Locally, no traces are recorded unless you pass `--trace`.
- **Passwords are never traced.** The `setup` project turns tracing, screenshots and video off, and the specs that log in (`login.spec.ts`, `logout.spec.ts`) use `test.use(NO_TRACE)` from `test/helpers/login.ts`. A new spec that types a password must do the same. Don't pass `--trace on`: it overrides the `setup` project's setting, and `setup` types the test accounts' passwords on every run.
- **Saved sessions only last for the run.** `playwright/.auth/*.json` holds login cookies. It is git-ignored, and the `cleanup` project (`tests/auth.teardown.ts`) deletes it after each run.
- **Never upload `playwright/`.** CI uploads only `playwright-report/`to the private E2E S3 bucket, where reports expire after 30 days.
- **Share links, not files.** Don't attach traces or reports to Slack messages or GitHub issues. Link to their S3 location instead.

### Playwright documentation
https://playwright.dev/docs/writing-tests

## API Routes
* `GET /api/check-auth`: returns whether user is authenticated based on presence of auth token in cookie

## Working with GraphQL
This application makes [GraphQL](https://graphql.org) calls to an [Apollo Server](https://www.apollographql.com/docs/apollo-server) backend, which provides access to data and handles authentication and authorization.

For more information about the Apollo Server backend, see [its Github repo](https://github.com/CDLUC3/dmsp_backend_prototype).

GraphQL schemas are managed in the Apollo Server backend and in the `graphql` directory of this project. This directory contains all queries and mutations used by the application to interact with backend data.

When you add or update GraphQL files in the `graphql` directory (or when the backend schema changes), run `npm run generate` to regenerate the client code. With the [`@graphql-codegen/client-preset`](https://the-guild.dev/graphql/codegen/plugins/presets/preset-client) approach, this process generates several files in the `generated` directory:

- `gql.ts`: Exports the `gql` tag for defining GraphQL operations, which is used to write queries and mutations in a type-safe way.
- `graphql.ts`: Contains all generated document nodes (typed GraphQL documents) for queries, mutations, and fragments. These are used with Apollo Client hooks and methods.
- `fragment-masking.ts`: Provides utilities for fragment masking, which helps ensure that only the fields selected in a fragment are accessible in your code. This improves type safety when working with GraphQL fragments.
- `index.tsx`: Re-exports the main generated modules for convenience, so you can import from a single entry point.

This app is currently using only the `graphql.ts` generated file by using the GraphQL Documents generated, wrapping them in `useQuery` and `useMutation` hooks from Apollo v4.

```ts
import { useAddAffiliationMutation } from '../generated/hooks';
// or
import { AddAffiliationDocument } from '../generated/graphql';
```

We use the `@apollo/client` package to manage the connection with Apollo Server. The client setup is in `lib/graphql/apollo-wrapper.tsx` and is configured for client-side usage.

The `lib/graphql/graphqlHelper.ts` file provides logic for handling retries and processing GraphQL errors from Apollo Server.

## Automated Versioning
This project uses GitHub Actions to automatically manage version bumping and changelog updates whenever a pull request is merged from `development` into `stage`.

### How It Works
Two workflows handle versioning:
1. Validate Version Label - Runs on every PR opened or updated against `stage`. If there is a version label applied, it will use that to determine the new version. If no label is applied, it will automatically do a `patch` version update.
2. Automated Versioning - Runs when a PR is merged into `stage`. It reads the version label, bumps `package.json` using `npm version`, prepends a new section to `CHANGELOG.md`, commits both files, and pushes a Git tag. The command and tag are pushed directly to the `stage` branch by `github-actions`.

### PR Labels
When opening a PR from `development` to `stage`, you can apply one of the following labels. Labels can be found in the "Labels" dropdown on the PR page's right sidebar.

| Label         | When to use                                                             |
|---------------|-------------------------------------------------------------------------|
| version:major | Breaking changes or significant new features (e.g., 1.0.0 -> 2.0.0)     |
| version:minor | New backwards-compatible functionality (e.g., 1.0.0 -> 1.1.0)           |
| version:patch | Bug fixes and minor backwards-compatible changes (e.g., 1.0.0 -> 1.0.1) |

### Release Please (testing on `release-test`)
We are trialling [Release Please](https://github.com/googleapis/release-please) as a replacement for the workflows above. It is set up only on the `release-test` branch (`.github/workflows/release-please.yml`, `release-please-config.json` and `.release-please-manifest.json`), so `development`, `stage` and `main` are not affected. Release Please uses PR titles instead of labels: open PRs into `release-test` with a [conventional commit](https://www.conventionalcommits.org/) title (`fix:` for a patch, `feat:` for a minor, `feat!:` for a major), and squash-merge them. The `pr-title.yml` check flags titles that don't follow this format. After each merge, Release Please opens or updates a Release PR that bumps `package.json` and adds the changes to `CHANGELOG.md`. Merging that Release PR creates a `release-test-vX.Y.Z` tag and a pre-release GitHub Release. Test tags and releases are named `release-test-…` so they can't be mistaken for real ones. Do not merge `release-test` into other branches.

#### PR title prefixes
The PR title prefix decides whether a merged PR triggers a release, where it appears in `CHANGELOG.md` and how the version is bumped. When a release contains several types, the biggest bump wins (e.g. three `chore:` PRs and one `feat:` give a minor bump).

| Prefix | Triggers a release? | CHANGELOG section | Version bump |
|--------|---------------------|-------------------|--------------|
| `feat!:`, `fix!:` (any type with `!`, or a `BREAKING CHANGE:` footer) | Yes | Same as the type | major (0.2.0 -> 1.0.0) |
| `feat:` | Yes | Added | minor (0.2.0 -> 0.3.0) |
| `fix:` | Yes | Fixed | patch (0.2.0 -> 0.2.1) |
| `perf:` | Yes | Updated | patch |
| `refactor:` | Yes | Updated | patch |
| `deps:` | Yes | Updated | patch |
| `revert:` | Yes | Removed | patch |
| `chore:` | Yes | Chore | patch |
| `docs:` | No | Not listed | none |
| `ci:` | No | Not listed | none |
| `test:` | No | Not listed | none |
| Any other type (e.g. `style:`, `build:`) | No | Not listed | none |
| Not a conventional title (e.g. `Updated stuff`) | No (ignored) | Not listed | none |

Note that the prefix is `docs:`, not `doc:`. The `pr-title.yml` check only accepts the types in this table, so `style:`, `build:` and `doc:` also fail that check.

## Contributing
1. Clone the repo from github (`git clone git@github.com:CDLUC3/dmsp_frontend_prototype.git`)
2. Create a new branch prefixing branch with `bug` or `feature` based on type of update (`git checkout -b feature/your-feature`)
3. Add your changes and add commit message (`git add .`; `git commit -m "added new feature`)
    - A pre-commit is run with the `commit` which checks to make sure linting and coverage pass before a commit goes through
4. Push to the branch (`git push --set-upstream origin feature/your-feature`)
5. Open a Pull Request in github

## Contributors
- [Juliet Shin](https://github.com/jupiter007)
- [Brian Riley](https://github.com/briri)
- [Andre Engelbrecht](https://github.com/andrewebdev)
- [Fraser Clark](https://github.com/fraserclark)

## License
This project is licensed under the MIT License - see the [LICENSE](LICENSE) for for details.
