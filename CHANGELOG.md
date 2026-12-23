## Added
- Added the CDL cookie consent banner, using `klaro-ui` `v1.4.0` and a new `CookieConsent` component. Its styles match the banner on the previous DMP Tool site, with a visible keyboard focus ring added to the buttons. The banner is translated in pt-BR and updates when the user switches language. Added `klaro` `v0.7.21` so that the text can come from the `CookieConsent` translations [#728]
- Added Matomo analytics (`public/matomo.js`), which only loads after the user accepts cookies and only tracks `dmptool.org`. The new `MatomoPageViews` component sends a page view for each in-app navigation. Only the page path is sent, not the query string or page title, because those can contain password reset tokens and project names [#728]
- Added handlers for connection and disconnecting ORCID from the user's Connections page
- Added slightly different message to the "Publish Plan" modal that lets the user know that the Plan will be added to their ORCID record if they have a valid ORCID connection
- Added handling for failed SSO and ORCID connections.
- Added the authoring organization's acronym as a prefix to research output field help text (e.g. "CDL: …") [#38]
- Added a confirmation dialog for archiving a template, an Archived templates page (`/template/archived`), and unarchiving from an archived template's page. Archiving is kept in localStorage until the API supports it (`archivedTemplatesTempStub.ts`) [#84]
- Hooked up the org bar (`SubHeader`) to the user's organization logo, links and contact email, with a "More" toggle for extra links [#349]
- Added help text to the Organization Details page for link length and logo size [#349]
- Added a searchable, sortable list of participating institutions to the Participating Institutions page (`/public-orgs`), using the new `ParticipatingAffiliations` query [#668]
- Reworked the Admin page (`/admin`) as a dashboard: a Needs your attention table of the 5 newest open feedback requests and funder template updates, and the section links as a grid via a new `layout` prop on `PageLinkCard` [#657]
- Split the Organization Projects page (`/admin/projects`) into Plans and Projects tabs. The Plans tab lists every plan in the organization with filters, sorting, CSV export and a Featured checkbox (Featured, template names and Feedback requested are faked in `orgPlansTempStub.ts` until the API provides them), and the Projects tab shows pending and accepted related works per project [#657]
- Added an "Include questions added by my organization" checkbox (unchecked by default) to the plan download page, which sends the new `includeCustomizations` option to the narrative generator [#633]
- Rebuilt the public homepage (`/`) to match dmptool.org. Users go to `/projects` after signing in, and the stats and news use placeholder data until the API is ready [#669]
- The CDL subheader is only shown to signed-in users [#669]
- Replaced the "coming soon" stubs with the following static pages: `/about`, `/membership`, `/faq`, `/editorial-board`, `/logos`, `/help` and `/terms` [#612]
- Added the following static pages: `/privacy`, `/public-orgs`, `/quick-start-guide` and `/general-guidance` [#612]
- Added `.nprc` back to `Dockerfile.dev`
- Added an updateOrcidService to add DMPs to a user's ORCID record when a plan is published
- Added a shared auth-service request helper that refreshes expired sessions and retries account requests.
- Added `AccountSidebarNav` component and updated account pages to use it
- Made the Manage access link easier to find. The Project Overview header and a new Collaboration row in the Plan Overview sidebar show the initials of the people with access (up to 3, then "+N") next to the link. Project Overview lost its sidebar and its sections sit in two columns, and `OverviewSection` uses a thin divider instead of a tinted box. Added the `CollaboratorAvatars` component and its styleguide demo [#85]
- Added "coming soon" stub pages for every header and footer link that had no page: About (`/about`), Institutional membership (`/membership`), FAQs (`/faq`), Editorial board (`/editorial-board`), DMP Tool logos (`/logos`), Help (`/help`), Terms & Privacy (`/terms`) and Admin usage statistics (`/admin/statistics`). They share a new `ComingSoonPage` component, and the "(404)" label on header links is removed. All but the admin page are public (added to `excludedPaths` in `proxy.ts`). The footer's Get Started and quick links now use `routePath()` instead of empty hrefs [#611]
- Added "Developer Tools" section to the account page that links to the new `/account/dev-tools` page
- Added new `/app/[locale]/account/dev-tools` page, styling and unit tests
- Added "DeveloperTools" translations
- Added `NEXT_PUBLIC_API_DOCS_URL` env variable that points to the REST API's Swagger page
- Added the Public Plans page (`/public-plans`)[#565]
- Added the `PublicPlansSearch` query[#565]
- Added `/public-plans` to `excludedPaths` in `proxy.ts` so the page works without a login [#565]
- Hooked up the Funder Requirements page to the new `publishedFunderTemplates` query resolver, which works without a login. `useFunderTemplates` now wraps that query and gives the page empty link lists when a template has none. Removed the stub data (`funderTemplatesStubData.ts`); the page tests now check the search, sort and page variables the page sends, since the API does the searching, sorting and paging [#653]
- Added the `/api/download-template?versionedTemplateId=<id>&format=<pdf|docx>` route, which the Funder Requirements page's Word and PDF links use. It fetches the file from dmptool-narrative-generator's public `/templates/:versionedTemplateId/narrative.<format>` endpoint without sending the user's cookies, and only accepts a numeric id and the `pdf` and `docx` formats [#653]
- Added email confirmation for alias emails. After an alias is added on the profile page, and when "Resend verification link" is used, the UI asks `dmptool-auth` (`POST /email-confirmation/token`) to email a confirmation link. Moved the confirm page from `/email/confirm-email/[userId]/[token]` to `/email/confirm-email/[token]`, because the token already identifies the user. The page now asks signed-out users to sign in, and confirms the email (`POST /email-confirmation/confirm`) as soon as a signed-in user opens it. Email link scanners aren't signed in, so they can't use up the link. If the request fails unexpectedly, the page shows a "Try again" button. Added `useSendEmailConfirmation`, `utils/emailConfirmation.ts`, the `email.*` routes, and the `EmailConfirmation` translations in en-US and pt-BR [#106]
- Added a `returnTo` param to the login page. The email confirmation page's Sign in button uses it so that the user comes back to the page, and their email is confirmed, after signing in, with a password or SSO (`returnTo` is passed to `dmptool-auth`'s `/sso/passthru`). Only paths on this site are accepted (`utils/returnTo.ts`). When `returnTo` is the email confirmation page, the login page reminds the user to sign in with the email they normally use, not the one they're confirming (`AuthPage.confirmEmailSignInHint`) [#106]
- Added the public Funder Requirements page (`/funder-requirements`): a searchable, sortable list of funder templates. It uses stub data until the backend adds a funder templates query and a download endpoint [#609]
- Added an `ExternalLink` component for links that open in a new tab [#216]
- Added a "Links" section to the template edit page sidebar (`/template/[templateId]`) for templates owned by a funder (`owner.funder`). Admins can add, edit and remove up to five funder links and five sample plan links, which are shown with the template on the Funder Requirements page. Added the `TemplateLinks` component, the `TemplateLinks` query, the `AddTemplateLink`, `UpdateTemplateLink` and `RemoveTemplateLink` mutations, and `funder` on the `Template` query's `owner` [#251]
- Alias emails on the profile page show Confirmed/Unconfirmed badges. Unconfirmed aliases can't be made primary, explain that they're awaiting confirmation, and offer "Resend verification link" (stand-in hook until the backend mutation lands). Add-alias help text and toast mention the verification link [#488]
- Added Playwright integration tests for template customization in `e2e/tests/customization.spec.ts`: a funder admin's public template is customized by an admin in another organization (a custom question in the funder's section, and a custom section with a question), the customization is published, and a researcher in the admin's organization writes a plan that shows it. Added `e2e/tests/customization.spec.md`, helpers in `e2e/tests/helpers/customization.ts`, and a `visibility` option to `createPublishedTemplate` [#561]
- Added `npm run test:e2e:chromium`, which runs the e2e tests in Chromium only [#561]
- Added `e2e/tests/helpers/navigation.ts`, with `clickAndWaitFor`, `clickWhenHydrated` and `fillWhenHydrated`, which wait until React has hydrated an element before using it, and only click again while the clicked element is still on the page, so a retry can't skip a step [#561]
- Added `e2e/AGENTS.md` (and `e2e/CLAUDE.md`, which loads it) with rules for AI coding agents working on the e2e tests, including never publishing a plan, because that registers a real DOI. The root `AGENTS.md` points to it [#561]
- Added Playwright integration tests for a researcher creating a project and plan in `e2e/tests/plan.spec.ts`: mock and real projects, choosing NIH from a funder search, adding a funder manually, having no funder, the three funding statuses, Back on each step, project details, creating a plan from a template, answering questions (including the sample answer), and updating the plan from the project page. Added `e2e/tests/plan.spec.md`, which describes the tested flows, and helpers in `e2e/tests/helpers/plan.ts` [#561]
- Added Playwright integration tests for the admin template flow in `e2e/tests/template.spec.ts`: starting a template from scratch or from a copy of a public template, adding a section from scratch and from an existing section, adding one question of every type, changing question types before and after saving, searching question types and templates, saving a draft, publishing, archiving a template, changing visibility, previewing, and template history. Added `e2e/tests/template.spec.md`, which describes the tested flows in plain English, and shared helpers in `e2e/tests/helpers/template.ts` [#561]
- Added the `X-E2E-Test-Token` header to the Playwright E2E requests when `E2E_TEST_SECRET_KEY` is set, so the tests run by the AWS E2E pipeline get past the dev load balancer's CDL SSO (Cognito) login [#560]
- Added Playwright end-to-end tests in a separate `e2e/` package, with login, logout, GraphQL and templates tests, and `test:e2e` and `test:e2e:ui` scripts. `e2e/` is excluded from Jest, ESLint, the root `tsconfig.json` and the Docker image [#559]
- Added a guided create-project / create-DMP flow with a "Setup progress" rail: `/projects/create` (new or existing project, then a plan) and `/projects/create/project?intent=project` (project only). Flow screens live under `/projects/create…` and `/projects/:projectId/create/…`; the old `create-project`, `funding-search` and `project-funding` routes are removed
- Added a preview mode that shows a template as researchers will see it when writing a plan, using the `PlanAuthoring` one-pager. Answers can be tried out but are never saved. It's opened from Preview on the template and customization overview pages, and from "Preview question" on the add, edit and customize question pages, where it opens in a new tab and shows unsaved edits as they're made [#65]
- Added AGENTS.md and CLAUDE.md with project rules for AI coding agents [#579]
- Added `displayLogicAction` and `displayLogicMatchType` to `SaveQuestionDisplayLogic`, to assure that Apollo will update the cached question with the saved values [#586]
- Added display logic to the `PlanAuthoring` one-pager: questions hidden by their display logic are not rendered, and are left out of the plan progress, section picker counts and section navigation. Hidden questions keep their answers [#366]
- Added `visibleQuestions` to the `PlanAuthoring` model that filters out the `isHidden` question [#366]
- Added the `PlanAuthoring` one-pager to the plan page (`/projects/:projectId/dmp/:dmpId`), wired to the GraphQL API through a new `planAuthoring` query: answers save through `addAnswer`/`updateAnswer`, comments and feedback comments show as one thread, and guidance organisations can be added and removed. The old section and question routes redirect to the one-pager, and the demo data source is replaced by mocks and scenarios [#430]
- Added research output editing to the plan page: rows list inline and Add/Edit opens `/projects/:projectId/dmp/:dmpId/ro/:questionKey/:rowIndex` (route `projects.dmp.researchOutput`), which saves through the real API and returns to the question. Given `rowHref`, `ResearchOutputAnswerComponent` renders Add and Edit as `@/i18n/routing` links, so the hrefs are plain `routePath` paths and the locale is added automatically. The styleguide research output page now uses the fake GraphQL client [#430]
- Added Plan Authoring research-output Add/Edit as a separate screen (`PlanResearchOutputEditScreen`), shown in the styleguide, with optional `rowHref` on `ResearchOutputAnswerComponent` so inline edit stays unchanged when the prop is omitted [#334]
- Added tests for `PlanResearchOutputEditScreen`, `PlanQuestionAnswer`, and the research-output list, including `jest-axe` accessibility checks [#334]
- Added autosave to the guidance group page (`admin/guidance/groups/[groupId]`). Each tag's guidance text saves 3 seconds after typing stops and when the window loses focus, matching the plan question page. A status below each editor shows "Unsaved changes", "Saving...", "Saved just now" or "Last saved X minutes ago", and the Save button still works for manual saves. Publish/Unpublish save any pending changes first. Added en-US/pt-BR translations [#193]
- Added a "last published" note (version, date, visibility, and unpublished changes) and a clearer change log required message to the template Publish modal. The note and the pre-selected visibility come from the last `PUBLISHED` entry in `TemplateVersions` (now including `visibility`), because saving a draft overwrites the template's `latestPublish*` fields [#381]
- Added `/healthcheck` endpoint that is outside the i18n and other middleware constraints and removed the old `[locale]/healthcheck`
- Added additional AUTH ENV variables to buildspec and Dockerfile.prod to support new auth service
- Added HOSTNAME and PORT as env variables in Dockerfile.prod because CLI args are ignored by nextJS (according to Copilot)
- Added `AUTH_ENDPOINT`, `NEXT_PUBLIC_AUTH_ENDPOINT`, `TOKEN_ISSUER`, `TOKEN_AUDIENCE`, `ACCESS_TOKEN_NAME`, `REFRESH_TOKEN`, and `SSO_PENDING_TOKEN_NAME` env variables and removed `JWT_SECRET`
 - Added `sectionMoveConflicts.ts` and `questionMoveConflicts.ts` files, whose functions `findSectionMoveConflicts` and `findQuestionMoveConflicts` help determine whether a `question` or `section` display order can be updated. `TemplateEditPage` and `SectionEditContainer` pages were updated to use these functions [#986]
 - Added `utils/displayLogicConflictError.ts`, which turns conflicts into an `ErrorMessageItem` with links, and updated `ErrorMessages` with an option to pass in a link heading and URLs [#986]
- Added `ProjectListFilters` component to be used for filtering statuses and roles in Project dashboards [#379]
- Added `AriaRouterProvider` wrapper for React Aria Components that contain `href` props to assure that links include the correct locale [#367]
- Added `PlanCard` with template and uploaded variants on the project overview, plus styleguide demos [#93]
- Added plan authoring uploaded-document view with document card, update/replace dialog, and styleguide demo [#93]
- Added `TriggerQuestionsForQuestion` query [#360]
- Added missing tests for `PlanAuthoring` components, because the tests were not meeting coverage requirements [#339]
- Added new `ArchivedPlanView` component that renders different versions, and simplified `DmpLandingPage` to mainly be a wrapper [#339]
- Added new `useFormatDateWithMonth` to shared date utilities [#339]
- Added new `PlanAuthoring` module for the single-page plan overview/authoring UI (sections, questions, section navigation, guidance/comments sidebar, save status), with a pluggable `PlanAuthoringDataSource`, demo data, and en-US/pt-BR translations. Styleguide showcase at `/styleguide/components/plan-authoring`. Frontend scaffold only — not yet wired to production routes or backend; research output answers deferred to a follow-up [#195]
- Added new arrow DMP Tool logos to the CDN, and updated `layout.tsx` to use them [#337]
- Added new `DmpLandingPage` at `app/(embed)/[locale]/dmps/[...slug]/page.tsx`. The `(embed)` directory allows us to assign a different wrapping layout to this page, so we can exlude the shared header and footer [#293]
- Added `SaveQuestionDisplayLogic` mutation and `QuestionConditionGroups` query [#508]
- Added `favicon` image from `CDN`. Added a new `.env` variable `CDN_DOMAIN`. We will need to add this variable to the `stage` and `production` servers 
- Added `login/forgot-password` and `login/reset-password` pages, and added a `PasswordRequirementList` component to assist users in knowing what the password requirements are[#242]
- Added `SendPasswordResetEmail`, `ResetPassword` and `ValidatePasswordResetToken` mutations and query [#242]
- Added `getPasswordRequirements` util [#242]
- Added `DisplayLogicComponent` for the `DisplayLogic` tab in `QuestionEdit`. Also, added `useTriggerQuestion` hook, and `displayLogicMapper` for use with the new component, and `displayLogic` types [#299]
- Added an override for the `systeminformation` dependency
- Added show/hide password toggle to `FormInput`, enabled by default for password fields [#80]
- Migrated login and signup pages to use `FormInput` for consistency with other auth forms [#80]
- Added password field examples to the styleguide form-elements page [#80]
- Added a gold "Best practice" badge with click-to-open explanation popover to `TemplateSelectListItem` for DMP Tool best practice templates [#72]
- Added unit tests for the best practice badge, popover interaction, and accessibility behaviour in `TemplateSelectListItem` [#72]
- Added new `SkeletonListLoading` component that renders card-style skeleton placeholders for list views (e.g. project lists, template selection, project members). Also supports a `grid` layout for responsive 2/3 column card grids (e.g. section and question type selection).
- Added `papaparse` package so that it's `unparse` method can handle things like quoting and escaping, type coercion, trailing newlines, etc [#238]
- Added new `/contact` page for users to message us [#297]a
- Added empty states to the Plan Dashboard (/projects) and Organization Projects (/admin/projects) when no projects exist
- Documented the projects empty state pattern in the style guide (/styleguide/components/lists)
- Added `UpdateUserInfo` and `ArchiveUser` mutations and `Plans`, `UserProjects`, and `User` queries [#281]
- Added new, shared `LayoutSplitPanel` so that we can have one section with a right sidebar, and another section extending the full width [#281]
- Added new route `admin.users.projects` [#281]
- Added a new `admin/users/[userId]/manage` page for Admins to edit a user's profile, and a new `admin/users/[userId]/projects` page to display a specified user's projects [#281]
- Added `Users` graphql query and `admin.users.manage` route[#240]
- Wired up the Organization details page
- Made some minor tweaks to the Organization details css file
- Added an `S3Uploader` hook to facilitate uploads of files to S3 on the server side
- Added new `AdminNotification` card component, and new AdminNotification queries [#570]
- Added `projectImport` mutation and `searchExternalProjects` query [#352]
- Added a new `button-disabled` style to shared `_button.scss` [#244]
- Added `readOnly` and `collaborators` fields to `Project` query schema [#244]
- Added new shared styles `popoverContent`, `popover-inverse`, and `link-disabled` [#225]
- Added use of `TransitionLink` to some of the buttons in the Plan builder flow, so that it shows a loading transition when the user clicks on links [#225]
- Added a `SaveCollaboratorAccessModal` to display to user when saving a change to a collaborator's access level [#228]
- Added new `Notification` component for displaying notifications at top of page. Added new `CompleteFeedback` mutation [#191]
- Added `UpdateAffiliation` and `AffiliationById` queries [#203]

## Updated
- Hid plan upload until Phase 2: "Create your first plan", the create-project flow, the project list and project details now go straight to creating a plan (`/dmp/create`), skipping the create-or-upload choice (`/dmp/start`). The "Upload plan" button was removed from the project overview. The `/dmp/start` and `/dmp/upload` pages are kept but no longer linked [#746]
- Added missing `CODE_OF_CONDUCT.md` and `CONTRIBUTING.md` to development branch and updated content in `CONTRIBUTING.md` file.
- Changed the empty funding text on plan cards, the projects list, and the Project and Plan Overview funding boxes from "No funder selected" to "No funder added", and translated it in pt-BR [#703]
- After login and SSO, users are sent to the page for their role instead of always to `/projects`: researchers to `/projects`, org admins to `/admin/projects` and super admins to `/admin`. `proxy.ts` redirects the new `/dashboard` route to the page for the role in the access token [#671]
- Every date the app shows now goes through `hooks/useFormatDate.ts`: `useFormatDate` (styles `short`, `medium`, `long`, `monthDay` and `dateTime`) and the new `useFormatRelativeDate` ("2 days ago"), both built on next-intl's formatter. The styles live in `i18n/formats.ts`, and `i18n/request.ts` now sets them and the `UTC` time zone for next-intl. API dates are read with `parseApiDate` in `utils/dateUtils.ts`, which replaces the copies on the projects, plan overview, project overview, organization templates, related works and template customization pages. `useFormatDateWithMonth` was folded into `useFormatDate` as the `medium` and `dateTime` styles. Admin notifications use next-intl's plurals for "x days ago", so the `daysAgo` message was removed from en-US and pt-BR [#94]
- Updated `/projects` to show pending and accepted related work counts, like in `/admin/projects`. Moved `useProjectRelatedWorksCounts` to `hooks/` so both pages share it [#378]
- Removed `Preview` button from `Plan overview` page, and updated style to match centered button on template customization page. Updated unit tests.[#662]
- `CDN_ENDPOINT` can be a domain or a full URL. The site layouts build their icon URLs with `cdnAssetUrl()` in `generateMetadata()`, and a missing or invalid `CDN_ENDPOINT` logs a warning and breaks only the CDN images instead of every page [#612]
- Updated Dockerfile.dev to exclude the `.npmrc` file because we sometimes need to use new dependencies that would otherwise violate out "no younger than 7 days" rule
- Updated `dompurify` to 3.5.1 to fix a security vulnerability
- Updated `papaparse` to 5.5.5 to fix a security vulnerability
- Added override for `cross-spawn` to 7.1.0 to fix a security vulnerability and removed old overrides that were no longer needed
- Updated the account "Connections" page to wire up the ORCID connect/disconnect functionality
- Updated the account "Connections" page to pull OAuth grants from the Auth service and allow users to revoke them.
- Updated the header's Admin menu: it now starts with an Admin overview item (`/admin`), and lists the same pages, in the same order and with the same labels, as the admin overview page. Removed Themes, API Clients, API Logs and the duplicate Org Details item, which aren't on that page. Added a Templates link (`/template`) to the main navigation, and renamed "Plan Dashboard" in the menu to "Plans". Templates and Admin are only shown to ADMIN and SUPERADMIN users, matching the backend's `isAdmin` check [#611]
- Updated the logged-in header: Logout moved into a new Account menu with Account overview, Profile, Update Password, Connections and Notifications, the same pages as the account overview page. On mobile the same pages and Logout are listed under Account. Create Plan replaces Logout as the primary button at the end of the navigation [#611]
- Updated the header's desktop About, Admin and Account dropdowns to one shared React Aria menu (`MenuTrigger`), replacing the hover-only CSS dropdowns. Each opens on click, Enter or Space, supports arrow keys and Escape, and returns focus to its button when closed [#611]
- Updated the mobile menu to list the same items as the desktop menus. About, Admin and Account are React Aria disclosures that expand in place, with Admin overview and Account overview as their first items. Every item is a full-width row in `--blue-900` (the links were `--blue-500` on the blue panel), sub-items are indented less, and Create Plan, Login and Sign up are full-width buttons at the bottom [#611]
- Updated the language selector: it's now an "English (US) | Português (Brasil)" switch in a bar above the header, shown to everyone instead of a hover-only globe menu for logged-in users. The current language is marked with `aria-current`, the other is a keyboard-accessible button, and each name has a `lang` attribute. Switching now works when logged out, and logged-in users' preferred language is still saved to their profile. Removed the `useSwitchLanguage` hook, and fixed the pt-BR name for English, which read "Portuguese (Brazil)" [#611]
- Updated the Template customizations page with "Your customizations" and "All templates" tabs, search, a status filter, status badges and state-based actions (Customize, Continue draft, Update). Drafts are no longer labelled "Published" [#605]
- Updated the access level descriptions on the project collaboration page to say only Co-Owners can edit project details, and ordered the descriptions and radio buttons (collaboration and invite pages) from most to least permissions. Moved the radio buttons closer to the collaborator's name and formatted the pending invite date for the user's locale [#608]
- Updated the `/email/email-confirmed` and `/email/verification-failed` pages to use translations. The confirmed page now links to the profile instead of the login page, and no longer says the alias can't be used to sign in. The failed page explains why the link didn't work (`?reason=invalid`, `wrongAccount` or `claimedByOther`) [#106]
- Redesigned the related works pages with "Your research outputs", "Confirm matches" and "Dismissed" tabs, new cards, and empty and loading states [#216]
- Updated the project related-works add flow to choose a plan with radio buttons, then continue to that plan's add page (one plan skips straight there) [#216]
- Updated the e2e tests to run one at a time (`workers: 1`) locally as well as on CI, because several tests at once overload the Next.js dev server and cause timeouts [#561]
- Updated the e2e login helper to retry the whole login if the page reloads part way through [#561]
- Updated `README.md` with how to pass Playwright options from the root, and a "Running against the local dev server" section on the dev server's memory restarts during long runs [#561]
- Updated `docker-compose.yml` to give the dev server more memory (`NODE_OPTIONS=--max-old-space-size=8192`), so it restarts itself less often during long e2e runs [#561]
- Updated `/account/connections` page to use the new SSO logic to allow a user to connect/disconnect from their affiliation's SSO. 
- Updated the `Me` query to include the `hasSSO` boolean and the affiliation's `ssoEntityId`
- Added logic to the `lib/server/auth` file to extract the pending SSO sign up cookie, verify its authenticity, and decode the payload.
- Updated the `login` and `signup` pages to check for the existence of this cookie, and display the page header accordingly
- Updated the `SSOCheck` to work with the pending SSO cookie.
- Updated Zod dependency
- Updated `next` and `dompurify`
- Updated `planAuthoringDataSource.ts` to use `hiddenVersionedQuestionIds`, which is returned with every `Save` of a question [#366]
- Updated `PlanAuthoring` model, and its components like `PlanSectionPickerDialog`, `PlanSection`, `PlanAuthoringScreen` to use the new `visibleQuestions` function to display only those questions in the one-pager [#366]
- `toQuestion` method now returns `isHidden` in the `toPlanAuthoringModel.ts` file, so we can use that info to determine which questions to show [#366]
- Updated the Update password page to use the `updatePassword` GraphQL mutation
- Updated `PasswordRequirementsList` so requirements stay pending until the user types, and use ticks instead of warning dots
- Updated `DisplayLogicComponent` to always assume `OR` type for conditions within the same conditionGroup. Removed logic that was applying the question `displayLogicAction` and `displayLogicMatchType` to conditions within each conditionGroup. Also, added message in `Display logic` tab when a user views the tab before saving the question [#360]
- Updated conditional display logic error messaging and also added `fetchPolicy` of `network-only` to the `TemplateListPage` [#1472]
- Updated JWKS loading to be lazy loaded instead of running on startup
- Updated the `PublishedQuestion` query to accept an optional `planId` so the plan's question customizations are returned [#388]
- Updated the Forgot Password page to call the new Auth service's password reset endpoint
- Updated the Reset Password page to immediately verify the password reset token with the Auth service and then post the changed password to the Auth Service's reset password endpoint
- Replaced all references of `apollo-signin` to `sign-in`, `apollo-signup` to `sign-up` and `apollo-signout` to `sign-out`
- Replaced all hard-coded `dmspt` and `dmpsr` references with new ENV variables
- Removed the old password reset mutation
- Removed the old getSecret helper function
- Updated `myProjects` and `allProjects` queries to include `relatedWorksCount` and updated the `ProjectsListPage` and `OrganizationProjectsListPage` to use `relatedWorksCount` [#378]
- Updated `OrganizationProjectsListPage` and `ProjectsListPage` with filters for `roles` and `statuses`. Also updated `OrganizationProjectsListPage` to use `allProjects` query, and updated both `allProjects` and `myProjects` queries to use `filterOptions`[#379]
- Updated `ProjectListItems` component to use `AccessLevels` for the `role` column in the cards [#379]
- Updated `routes.ts` to not require `locale` to be passed in because it was defaulting to `en-US` and changing the language for a user that had a `languageId` of `pt-BR` [#367]
- Updated all pages to use `useRouter` from `@/i18n/routing` so that it would retain the `locale` specified in the `path`. Also, updated `proxy.ts` so that it accurately applies `locale` to a path that does not contain one. [#367]
- Updated `README.md` to include more info on localization [#367]
- Updated `PlanCard` section progress to prefer required counts (`X of Y required`), falling back to all-question counts (`X of Y`) when none are required [#93]
- Redesigned `ProjectListItem` and project list pages (`/projects`, `/admin/projects`, `/admin/users/[userId]/projects`) with expandable plan details, skeleton loading, and GraphQL-backed plan and collaborator data
- Updated `DisplayLogicComponent.tsx` to show condition joiner within condition groups as well as between condition groups [#360]
- Updated `QuestionEdit` to call `TriggerQuestionsForQuestionDocument` to get the qualifying trigger questions [#360]
- Updated `useTriggerQuestions` hook to remove currentDisplayOrder since the backend does those calculations before sending data [#360]
- Updated plan title on landing page to expand across the full width [#339]
- Updated `DmpLandingPage` to just use the new `PublicPlanVersionByDmpIdDocument` query, which calls on DynamoDB to get the data [#339]
- Updated `ProjectsProjectFunding` page to display `View` button for funding if in `readOnly` mode [#246]
- Upated `ProjectsProjectFundingEdit` to disable form fields for `readOnly` mode and hide action buttons [#246]
- Updated `Contact` page to display a message in place of the form when submitted. Fixed missing email [#303]
- Updated `DisplayLogicComponent` to include props for `onDisplayLogicRemove` and `isLoadingExistingLogic`, and added operators for multi-select questions, so we can change the language from `is` to `includes`. [#508]
- Updated `displayLogicMapper` with all the new question condition types. Added `fromQuestionConditionGroups` to reconstruct display logic from backend [#508]
- Updated `QuestionEdit` page to use the new queries and mutations related to display logic. Updated `handleSaveDisplayLogic` to actually save to the backend, and added `handleRemoveDisplayLogic` [#508]
- Updated the `useResearchOutputTable` hook to pass in `markDirty` in place of `setHasUnsavedChanges` so that we could include clearing all errors for any new interactions with forms [#508]
- Removed the best practice checkbox group of tags from the add/edit Section pages, and added them to the add/edit Question pages [#274]
- Updated the `TransitionButton` to use `startTransaction` so components using it can better control the loading gif and progress bar. Updated some of the pages to utilize this new `startTransaction` [#274]
- Updated shared `QuestionAdd` to include a `showTags` boolean so that we can exclude it for custom pages for now [#274]
- Made improvements on progress bar and transition buttons on some pages in the template and project flow [#274]
- Updated `layout.tsx` to use the CDL logo from the CDN. Added new `favicon.ico` as a fallback, and added a new `CDN_ENDPOINT` to match the parameter set in Cloud Formation template [#328]
- Updated `login` and `signup` pages with `document.title`, and added `Pageheader` to `home` page [#328]
- Updated `signup` page to use the new `PasswordRequirementsList` component, and add some new unit tests [#242]
- Improvied accessibility for `FormInput` by making sure to include help text and error text to ariaDescribedBy, and updated `graphqlHelper.ts` so that it will redirect users to `/login` page when backend gives an early return with a `401 - isRevokedCallback` error [#242]
- Updated `Contact us` form so that the `message` field uses a `<textArea/>` type and updated website url to current `https://uc3.cdlib.org`. Also, updated `buildspec.yaml` to get `NEXT_PUBLIC_HELPDESK_EMAIL_ADDRESS` from existing `HELPDESK_EMAIL` env variable [#303]
- Updated `Header` component to redirect to `/login` page when errors with logging out [#303]
- Updated the `OrgUserProfilePage` table to list all of the given user's projects, rather than plans. Updated table headers per ticket [#304]
- Made some updates to the Edit Project Member page to accommodate Other Affiliation [#96]
- Redesigned the project members list as accessible cards with linked member names, inline ORCID profile links, role badges, skeleton loading, and consistent heading/link labelling [#96]
- Updated the project member Edit page to use “project member” wording (not “collaborator”), show affiliation display names, align required/recommended labels with Add, and no longer require email to save [#96]
- Updated Add and Edit project member flows to share labels, validation messages, and role ordering (alphabetical with “No role assigned” last); roles are now required before saving [#96]
- Fixed the CRediT Taxonomy “Learn more” link on Add and Edit project member pages by splitting the translation so Crowdin does not break the link markup [#96]
- Improved the Add project member ORCID lookup flow with explicit person selection, clearer search results, error handling, and ORCID field population (including fallback when the API omits ORCID) [#96]
- Updated `TypeAheadWithOther` so selecting “Other” sets `affiliationId` to `other`, and aligned “Other” affiliation validation on Add and Edit [#96]
- Updated the project members collaborators section inline link to use `routePath` for the collaboration page [#96]
- Added `extractOrcid` helper and updated `orcidToUrl` to normalise ORCID values from URLs or IDs [#96]
- Updated `ModalOverlayComponent` to support disabling the primary action button (used for remove member confirmation) [#96]
- Moved the "use sample text as default" checkbox directly under the Sample Text field on template question add and edit screens, and clarified its label [#77]
- Redesigned the template question answer-choice editor with responsive choice cards, accessible reordering and removal controls, clearer validation, and localized English and Portuguese labels
- Fixed issue with local reference to `@dmptool/types`
- Updated ResearchOutputTable question and answer components to use the new `commonStandardId` property
- Updated the ResearchOutputTable question to include the Anticipated Release Date and Anticipated File Size columns in the JSON but continue to NOT display to the admin when editing the question.
- Upgraded `@dmptool/types` package to `v4.0.0`
- Fixed `TypeAheadWithOther` clearing the institution name when the field is focused, so profile (and other) edits keep the existing value with the caret at the end [#80]
- Updated shared typeahead functionality and styling for better accessibility [#80]
- Simplified the page title on template question edit screens. The header is now a static "Edit Question" label rather than "Edit: {question title}", making long or HTML-formatted question text less likely to clutter the page header [#78]
- Changed the template question text field from a single-line input to a textarea so longer question text is easier to edit [#78]
- Redesigned the connections page ORCID and SSO sections: connected accounts now show a status card with linked identifier and an in-card disconnect action instead of a single clickable pill. Connect/disconnect behaviour is currently faked locally until OAuth and backend mutations are wired [#81]
- Improved currency fields by disabling steppers by default and adding configurable denominations, symbol placement, minor units, locale-aware formatting and parsing, value limits, accessibility support, style guide examples, and tests
- Updated `EmailAddressRow` and `UpdateEmailAddress` so the non-removable primary email no longer shows a disabled trash icon, and instead displays a "Primary" lock badge with a note explaining how to change it. Added a shared `icon-lock` icon and `primaryEmailCannotBeDeleted`/`primaryBadge` translations [#56]
- Defaulted the project creation funding question to "No - Skip for now" so users without awarded funding can continue more quickly [#70]
- Updated "Forgot Password" to "Reset password" [#79]
- Updated `PlanCreate` page to show a loading spinner during the initial template fetch so the empty state does not flash before results load [#72]
- Updated `SelectExistingTemplate` to pass `bestPractices` from template data into `TemplateSelectListItem` [#72]
- Updated the styleguide template select list examples and documentation to demonstrate the best practice badge alongside additional guidance [#72]
- Updated `ProjectListItem`, `ProjectOverviewPage`, and `PlanOverviewPage` to display a localized "No funder selected" message when project or plan funding is empty
- Updated `OverviewSection` styling on project and plan overview pages: section headings use a smaller muted label style, primary values are bold, and edit links display below the content using default blue link styling
- Added `noFunderSelected` translation keys in `en-US` and `pt-BR` message files
- Fixed some bugs on the Organization Details page, and cleaned up the layout and removed Identifiers "Request Change" buttons [#293][#280][#296]
- Updated "Publish" modal. Added "Required" and "Recommended" checklist sections, and added a requirement that the plan not be in test mode [#91]
- Fixed flaky admin users search test by waiting for the search input to render after `MeDocument` resolves before typing
- Updated `PlanOverviewPage` to disable `request feedback` link when there is feedback is not enabled and there are no feedback emails [#285]
- Updated the `ProjectListItem` component to allow for `isReadOnly` mode [#281]
- Hooked up `admin/users` page with real data, and updated search features and table [#240]
- Fixed bug in org logo upload logic
- Update feedback options page, fundings add page to work with the Affiliation `displayName`
- Updated the `FormInput` component to accept either a string or a `React.ReactNode` object in the `helpMessage` so we can include resolvable URLs
- Fixed a flaky test in the Plan Overview page tests
- Fixed the `UpdateAnswer` mutation which was using the `AffiliationErrors` object (fixed the upstream schema in Apollo)
- Hooked up `admin/notifications` page and updated the notifications card on the `admin` page to have dynamic notification count [#570]
- Updated `PlanOverviewPage` to use `totalRequiredQuestions` and `answeredRequiredQuestions` to display a message to user in Publish modal [#249]
- Updated `CreateProjectsSearchFunder` and `ProjectsCreateProject` components to use <TransitionButton> [#352]
- Updated `ProjectsCreateProjectFunding` component with <TransitionButton> and to pass affiliationId as a query parameter to project search page [#352]
- Updated `ProjectsProjectDetail` component to not show the Search Projects button unless they have funding with an API [#352]
- Hooked up `ProjectsCreateProjectProjectsSearch` component to backend. Use `searchExternalProjects` query to get search results and projectImport mutation to save to the appropriate tables [#352]
- Updated `Notification` component to include `yes/no` radio buttons for sending an email on feedback completion and updated content. Updated `PlanOverview` to use the new `sendEmail` boolean. Updated `completedFeedback` graphql mutation to include `sendEmail` boolean [#252]
- Updated `handleRevoke` method in `ProjectsProjectColalboration` component so that we revert the optimistic update if errors are returned as part of the successful response [#228]
- Updated `ProjectsProjectCollaboration`, `ProjectsProjectFunding`, `ProjectsProjectMembers` and `ProjectsProjectDetail` to query `project` resolver instead to get its data, so that we can easily get `readOnly` data. Updated those components to disable or remove form fields, CTAs and links in `readOnly` mode [#245]
- Updated `ProjectOverviewPage` to change links to `view` versions, disable some CTAs,hide `related works` section, and change plan button text to "View plan in `readOnly` mode [#245]
- Updated `AccessLevelRadioGroup` and `ResearchDomainCascadingDropdown` to pass in a `isDisabled` prop so that we can disable the radio buttons for readOnly mode [#245]
- Updated `project` query schema with some additional fields so that I can use it for the various project pages [#245]
- Updated `ProjectOverview` page with `readOnly` functionality [#244]
- Updated `GuidancePanel` with `linkDisabled` prop in order to hide the `Customize guidance tabs` when in `readOnly` mode [#244]
- Updated `OverviewSection` component to use `disabled` and `hoverMessage` props so that those links can be disabled with a popover message [#225]
- Updated `PlanOverviewPage`, `PlanOverviewSectionPageShared`, and `PlanOverviewQuestionPageShared` components to display a `readOnly` mode. Added popover messages to disabled links [#225]
- Updated `FeedbackOptions` page to properly validate and message user when submitted emails are not valid, and added the use of a save confirmation modal [#228]
- Updated `AccessLevelRadioGroup` to include `PRIMARY` [#228]
- Updated `ProjectsProjectCollaboration` component with new functionality to determine whether a user can make certain access level changes [#228]
- Updated `ProjectsProjectPlanFeedback` component to disable the submit button do only Primary users can make the request [#228]
- Updated `useResearchoutputTable` hook to not include `outputType` field as one that is initially enabled. Updated `expandedFields` logic for Research Output fields to be dynamic [#33]
- Updated Request Feedback Options text [#226]
- Updated `PlanOverviewPage` and `plan` schema to include the `planCreator` field now passed as part of `plan` query response, and fixed bug in determining `read-only` [#198]
- Updated `RepoSelectorForAnswer` to fix the issue with repositories not displaying in repositories search modal. Main change was to place the repositoriesData handling into a useEffect, since fetchRepositoriesData is async [#224]
- Updated `TemplateCustomizationOverview` to `refetch` data after a section reordering so that we know to display the "Publish changes" button. Also, updated `CustomSectionEdit` to `refetch` data after reordering questions for the same reason. [#200]
- Updated `CustomQuestionNew` to filter out the `displayOrder` field from shared `commonFields` since it's not needed for the custom question mutation [#200]
- Updated `TemplateEditPage` to clear errors when `handleSubmit` called [#200]
- Updated back the `displayOrder` field and `QuestionDisplayOrderDocument` and `getDisplayOrder` function to `QuestionAdd` for calculating displayOrder, since cached data was somehow being used with the previous changes [#200]
- Updated the `jsonToState` function in `researchOutputTransformations` to set `enabled === false` for `outputTypes` when there is no value saved in the question `json`. This makes sure that checkbox remains unchecked when RO question form is edited [#201]
- Updated `PlanOverviewQuestionPageShared` to display feedback notification when user is Org Admin, and feedback has been requested. Also, made updates to `useRenderQuestionField.tsx` to disable fields when in that mode [#196]
- Updated `PlanOverviewPage` section buttons to display `View` button text when in feedback mode [#196]
- Updated `ReposSelector.tsx` to fix some issues with subject area searches [#118]
- Updated `PlanOverviewPage` component to display a feedback mode notification at top of page when one has status=REQUESTED [#191]
- Enhanced condition in `RepoSelectorForAnswer` to display the preferred Repositories checkbox [#118]
- Updated `FeedbackOptions` component to use real data [#203]
- Updated `RepoSelectorForAnswer` to wait to query `Re3byUrIsDocument` until we have `preferredReposURIs` because preferred repos don't display even though they eventually do to trigger the display of the "preferred repositories" checkbox [#118]

## Fixed
- Fixed high vulnerabilities in `domutils` and `cross-spawn` by updating `html-react-parser` to `v6.1.13`, `domutils` to `v4.1.2` and the `cross-spawn` override to `v7.1.1`, and a moderate vulnerability in `sanitize-html` by updating it to `v2.18.2` [#728]
- Fixed `semver` vulnerability `CVE-2026-137201` [#486]
- Fixed the Add project member form (`/projects/[projectId]/members/search`) when "Other" is the affiliation: Other Affiliation Name is marked required, the error now shows on that field ("Other affiliation name is required") instead of on Affiliation, and saving again with errors scrolls to the error summary instead of being blocked by the browser's built-in validation (the form now uses `validationBehavior="aria"`) [#486]
- Fixed required custom questions added by an organization being labelled "Required by funder". They now say "Required by organization" [#606]
- Fixed project start and end dates on `/projects` and `/admin/projects` showing a day early for users east of UTC, dates and times with no time zone being shifted by the browser's UTC offset, 1 January publication years showing the previous year for users west of UTC, Portuguese dates and times using a 12-hour clock, and template history versions sorting wrongly when the API sends dates as text [#94]
- Fixed the Organization Details logo upload saying the size limit is 5MB instead of 2MB [#349]
- Fixed console.error coming from the `admin/users` unit test [#742]
- Saving only an Additional Comment on an unanswered checkbox, multiselect or radio button question no longer fails with "answer - Invalid input: expected array, received null". The default selected options are saved as the answer, or an empty value when none are selected [#742]
- Fixed headings showing at body text size on small screens [#669]
- Fixed the footer's Get Started button always going to `/login`. Signed-in users now go to their projects and plans dashboard (`/projects`). The CDL logo in the footer now links to https://cdlib.org/ in a new tab, and its alt text names the link destination instead of describing the logo as the UCOP logo [#612]
- Fixed `PageHeader` showing HTML entities in titles, e.g. "Terms of use &amp; Privacy policy" in the heading and browser tab. `stripHtml` escapes characters such as `&`, so the header turns them back into the characters before showing the title [#612]
- Fixed the header's desktop and mobile menus linking to different places. Both now render from one list in `components/Header/navItems.ts` and link with `routePath()`, the mobile language menu uses `LanguageSelector` instead of Rails-style `/locale/...` links, and Sign up uses `routePath("app.signup")` [#611]
- Fixed the mobile menu staying open over the new page after one of its links, Login or Sign up was used [#611]
- Fixed the mobile menu's open and close buttons turning into a dark oval that hid their icon on hover and focus. They're now 48px rounded squares with a light background on hover and an outline on focus [#611]
- Fixed switching language dropping the page's query string, such as search terms and filters [#611]
- Fixed mobile menu keyboard and screen reader support: the open and close buttons are React Aria buttons with translated labels, the open button has `aria-expanded` and `aria-controls`, focus moves to the close button when the menu opens and back to the open button when it closes, and Escape closes it. The header logo's alt text is translated and says it links home [#611]
- Fixed hard-coded English in the footer: its links, headings, logo alt text and copyright notice now use the new `Footer` translations in en-US and pt-BR [#611]
- Fixed header accessibility: removed the ARIA `menu`/`menubar`/`menuitem`/`none` roles from the navigation (they announced menus that don't support arrow keys and hid that links were links), and wrapped the desktop and mobile menus in `<nav>` landmarks. The closed mobile menu is `inert` so its off-screen links aren't in the tab order, header focus rings use `--blue-900` like the rest of the app (the yellow ring was below 3:1 contrast and `--yellow-200` doesn't exist), the language buttons use the shared `.link` button styles so hover and focus stay readable, and header animations are turned off for `prefers-reduced-motion` [#611]
- Fixed the customizing organization's guidance tab missing, or not locked, for plan collaborators from other organizations. Apollo now sends the guidance of the organization that customized the plan's template as `TEMPLATE_CUSTOMIZER` (instead of under the viewer's organization, or not at all), and the guidance of the organization the plan was created for as `PLAN_AFFILIATION`, and `toPlanAuthoringModel` treats both as always shown, like the template owner's tab. A collaborator no longer gets their own organization's guidance automatically, as in the old DMP Tool; they can still add it from the guidance modal. A custom question's requirements are now labelled with the first source that isn't best practice or a selected org, since custom questions in the template's sections now also get tag guidance. As in the old DMP Tool, an organization the user added to the plan's guidance now has a tab on every question: where it has no guidance for the question (e.g. the question has no tags), the tab says so (`PlanAuthoring.guidance.noGuidanceForQuestion`, in en-US and pt-BR) instead of being left out, and isn't opened by default. As in the old DMP Tool, the tabs are in the same order on every question and for every viewer (the template owner, the customizing organization, the plan's organization, best practice, then the organizations the user added, by name), and the first tab with guidance is open by default; the user's own organization is no longer opened first. The template and customization previews now use the same order (`sortGuidanceSources` in `components/PlanAuthoring/guidanceSourceOrder.ts`), so they open on the template owner rather than best practice, and the customization preview types the customizing organization `TEMPLATE_CUSTOMIZER`. The customization preview also gives a custom question in one of the template's sections the tags of the template's questions in that section (or the section's own tags), as the plan page does, so it shows the same tag guidance and best practice tab; a custom question in a custom section still gets none. Removed `USER_AFFILIATION` (`GuidanceSourceType.UserAffiliation`), which Apollo no longer has, from the UI and its mocks. Regenerated `generated/graphql.ts`, which also picked up the `publicPlansSearch` types already in the backend schema [#639]
- Fixed the template customization preview (`/template/customizations/:templateCustomizationId/preview`) showing no tag guidance for the template's questions when their tags are set on the questions rather than on their sections. The `CustomizationPreviewTemplate` query now gets each published question's `tags` (new in dmptool-apollo-server), and each base question uses its own tags, or its section's when it has none, as in a plan [#654]
- Fixed the template customization preview not showing the template owner's guidance on a custom question added to one of the template's sections. The question now also gets the template owner's tab with that section's guidance, after the customizing org's tab, as in a plan [#654]
- Fixed info popovers covering the fields below them by opening them above their button, on the guidance group, plan writing, add/edit question and profile pages [#194]
- Fixed the `PlanAuthoring` guidance sidebar showing "Select a guidance source." when there was no guidance to select. It now says the template has no guidance, or points to Customize when other organizations have some [#584]
- Stopped logging access tokens in the `/api/download-narrative` route [#565]
- Fixed duplicate fundings on the Add funding page (`/projects/:projectId/fundings/add`): a second submit while saving, such as a double click or a click while the next page loads, added the funding again. Save changes now ignores repeat submits, shows "Saving..." and stays disabled until the next page loads, and is enabled again when saving fails [#653]
- Fixed the e2e test "Back returns to the previous step", which failed on AWS dev: it now waits for the Add funding details page before clicking Back, so it can't click the Back button of the page being replaced. `clickAndWaitFor` now finds its target again when the element it clicked has been removed from the page, and its failure message includes why the last click failed [#653]
- Fixed `DmpTable` so a column's initial `direction` sets the table's sort, which screen readers announce through `aria-sort`, and hid the sort arrows from screen readers [#609]
- Fixed the pt-BR "Funder Requirements" menu label, which read "Requisitos de Barbatana" ("fin requirements") instead of "Requisitos dos Financiadores" [#609]
- Fixed guidance and requirement labels from PR review: question guidance now shows above tag headings, template previews show tag names, and custom questions show "Requirements by" the org that added them [#603]
- Fixed tagged guidance in the `PlanAuthoring` guidance sidebar so each tag's name shows as a heading above its guidance. The `PlanAuthoring` query now selects `title` on guidance items [#603]
- Fixed best practice guidance being merged into the tab of the org that publishes it (CDL) in the `PlanAuthoring` guidance sidebar. It now has its own "DMP Tool" tab, matching the template preview [#603]
- Fixed a template question's sample text in the `PlanAuthoring` "View sample answers" being labelled with the user's or customizing org (e.g. UCI) instead of the template owner (e.g. NIH). The label now comes from the plan's template owner [#603]
- Fixed the `plan.spec.ts` e2e tests failing on AWS dev, where the full ROR data makes a funder search for "NIH" match about 80 funders, with NIH not on the first page. The tests now search for "National Institutes of Health" and click "Load more" until NIH is listed, and the "Add funder manually" test picks NIH instead of NSF, which isn't in dev's data [#561]
- Fixed Create Template so a taken name shows an error on Next, using the new `TemplateNameAvailable` query. [#88]
- Fixed the Template customizations page showing "No items found" and leaving the Search button disabled when the same term was searched again. The results now come from each request's own response, so a search answered from the Apollo cache is still shown [#561]
- Fixed the title link of a template that isn't customized yet going to `/template/customizations/0`, a "Not Found" page. The title now creates the customization first, like the Update button [#561]
- Fixed the add-question form's "Additional comment box" and "Mark as required?" radio groups sharing one `name`, which let only one of their radios be checked in Chrome and Safari [#561]
- Fixed the question type search on the add-question pages still showing the previous results when a new search matched nothing [#561]
- Fixed template history dates showing in the wrong time zone: `dateUtils` now reads timestamps with no time zone as UTC [#561]
- Fixed the "Edit question" link's accessible name ("Edit question: undefined"), template descriptions showing raw HTML on the "Select an existing template" page, and a stray debug line in the Research Output Table form [#561]
- Fixed the best practice tags' "Click for more info" button sitting inside the checkbox label, and gave it and the Research Output Table "Customize" buttons translated names that include the tag or field [#561]
- Translated the "Template search" label on the "Select an existing template" page [#561]
- Fixed the login password link reading "Forgot your password?" instead of "Reset password". The wording was lost when the forgot-password pages were added, and the link in `SSOCheck` now uses a new `AuthPage.resetPasswordLink` string [#79]
- Fixed cards on the project and template lists (and the sub-header) losing their white background, rounded corners and shadow in production builds. In compressed output, Sass adds a byte-order mark to any file containing non-ASCII characters (such as `content: "•"`), and once the CSS modules are concatenated that mark invalidates each module's first rule. Set `sassOptions: { charset: false }` in `next.config.mjs` so Sass no longer adds it [#610]
- Fixed `tinymce` vulnerability by updating to `v8.9.3` and I replaced the `tinymce` files in `public/tinymce`. I also removed `deepmerge` and replace with our custom `mergeMessages` since there was no fix for `deepmerge` whose version was 4 years old. I also updated `README.md` with info about `tinymce` and `AGENTS.md` [#604]
- Updated `proxy.ts` so that `/admin/email-preferences` will not be exluded from `login` requirements. Pages within `email` directory are excluded from `login` though [#580]
- Updated to used patched version of `Node` `v22.23.4`
- Fixed `addGuidanceTextAction` reading the wrong `dataPath` (`addGuidanceText` instead of `addGuidance`), which meant the new guidance id was never returned and saving the same tag again failed with `Variable "$input" got invalid value null at "input.guidanceId"` [#193]
- Fixed the pt-BR `publishingTemplate3Private` translation in the template Publish modal, which described the visibility as public instead of organization only [#381]
- Updated `fetchPolicy` for `publishedTemplates` query on `PlanCreate` page to always fetch latest published plans to address a bug where cached data was getting wrong published version id [#484]
- Fixed header showing "Login/Sign Up" for logged-in users when running locally in Docker. `lib/server/auth.ts` fetched the JWKS from `NEXT_PUBLIC_AUTH_ENDPOINT`, which resolves to `localhost` inside the `dmptool-ui` container, so JWT verification failed with `ECONNREFUSED`. It now uses the server-side `AUTH_ENDPOINT` and falls back to `NEXT_PUBLIC_AUTH_ENDPOINT` [#477]
- Fixed header showing "Login/Sign Up" for logged-in users. `app/[locale]/layout.tsx` was still reading the old `dmspt` cookie instead of `ACCESS_TOKEN_NAME`, so the server always rendered the header as logged out [#471]
- Fixed login after a fresh sign-up leaving the header in a logged-out state. The Auth service's CSRF tokens are single-use, so the login request was rejected with `Invalid CSRF token` and retried by `handleErrors`, which then navigated home without updating the auth state. `handleErrors` now accepts an optional `onRetrySuccess` callback, which the login and signup pages use to finish the same way as a first-try success [#471]
- Updated `/api/check-auth` to refresh the auth tokens with the Auth service when the access token is missing or invalid but a refresh token exists, since `/api` routes and some excluded paths (e.g. `/dmps`) are not covered by the token refresh in `proxy.ts`[#471]
- `CsrfContext.tsx`: instead of fetching one token when the page loads and storing it, the context now provides getCsrfToken(), which fetches and returns a new token each time it's called.[#471]
- `login`, `signup`, `forgot-password` and the `logout` in Header component now call `await getCsrfToken()` just before their request.[#471]
- Fixed bug in `PlanOverviewQuestionPageShared` where default option selections (radio buttons, select box, checkboxes, multi-select) were displayed as selected but saved as an empty answer. Defaults are now prefilled into the form data when there is no saved answer.[#388]
- Fixed `@graphql-tools/utils` and `sharp` vulnerabilities by updating their versions in `overrides` [#460]
- Updated `dompurify` to `v3.4.16`, `next` to `v16.3.8` and `brace-expansion` to `v5.0.12` to address high vulnerabilities [#451]
- Fixed broken translation key for `link` in the `contactDescription` translation value, and also updated `buildspec.yaml to use the `$HELPDESK_EMAIL` during build, which will be available [#303]
- Fix additional type errors in CommentsDrawer test that was still breaking build, and fixed some type errors in questionTypeHandlers [#380]
- Fixed broken build due to `type` errors, and `Abort` errors in `/projects` pages so that they don't load with errors [#380]
- Fixed bug where owner's affiliation was displayed in subheader of landing page, rather than funder of plan [#365]
- Fixed missing favicon in landing page [#339]
- Fixed `View as JSON` url on landing page [#339]
- Fixed missing success toasts on Account pages: profile saves now show a toast for all field updates (not only language changes); adding and deleting secondary emails show success toasts when the GraphQL response has no real errors; update password and notifications save actions also show success toasts. Added `emailAddressDeleteSuccess` translations [#306]
- Temporary fix for the alignment. I added some missing styles to `.cSubheader` in the `SubHeader` component, because the mobile styles for that just weren't being picked up by the browser. There might be another root cause, but this is a temporary fix [#340]
- NextJS is using `Turbopack` css handling by default since `v16`, and we want to continue using `webpack` due to some known gaps. So updated the `build` script in `package.json` to pin to `--webpack` by default to fix inconsistencies between running locally and on other servers [#340]
- Fixed issue where the `readOnly` tooltip messages were incorrect [#288]
- Added missing `Custom Field` to the `SingleResearchOutputComponent` page for Research Output questions [#336]
- Fixed an issue where there was flashing in the header due to a delay in the page registering the `isAuthenticated` value. So our `proxy.ts` middleware was updated to add `x-is-authenticated` in the header, and we updated `layout.tsx` to get the value and pass it into `AuthProvider`. Then `AuthContext` was updated to use this value as the initial value [#293]
- Fixed breaking build due to the recent `next` version update to `16.2.12` where `Turbopack` has stricter rules, so we had to import `nprogress/nprogress.css` in `layout.tsx` rather than in `globals.scss` [#331]
- Fixed Question Display Logic layout issue by updating the `DisplayLogicComponent` css to have more specificity, so that the order in which css is loaded will not break anything [#325]
- Fixed the issue where "add Funder" button was displayed even when `readOnly` was set to true [#305]
- Improved the project creation and project funding funder-search pages with clearer loading and fallback states, aligned lists and pagination controls, and improved accessibility [#71]
- Fixed loading state not appearing immediately by removing the delayed fadeIn animation from the Loading component
- Fixed section &  question reorder arrow buttons turning white on hover. Added a shared `order-button` style so arrows use link-blue colors and remain visible [#76]
- Updated the `project` graphql query to include `email` and `created` field so we can display info for invited project collaborators who haven't accepted invite [#287]
- Fixed `type` errors resulting from deprecated `errorPolicy` in unit tests [#252]
- Fixed issue with Feedback Notification headers displaying for any collaborator on the Plan Overview, Section and Question pages. It should only display to Org Admins and Super Admins. Added shared isOrgAdmin hook for pages. [#249]

## Removed
- Removed unnecessary fields from the GraphQL mutations and queries
- Removed the `useResendEmailConfirmation` stand-in hook. It was replaced by `useSendEmailConfirmation`, which calls `dmptool-auth` directly [#106]
- Removed Cypress, its config and its tests, which were replaced by Playwright [#559]
- Removed the old `QuestionPreview` pop-up and `QuestionView` component, replaced by the new preview mode [#65]
- Removed unused lib/graphql/client.ts [#579]
- Removed the ununused `app/[locale]/users/[userId]/projects` page, since we no longer link to it since we updated the `app/[locale]/users/[userId]/manage` page to link to `projects` instead of `plans` [#379]

## Chore
- Fixed "not wrapped in act(...)" warnings in the admin users page, project search page and `EmailAddressRow` unit tests [#653]
- Updated `@apollo/client` to `v4.3.8`, `@dmptool/types` `v4.0.1`, `graphql` to `v16.15.0`, `jose` to `v6.2.17`, `next` to `v16.4.5`, `react` to `v19.3.1`, `react-dom` to `v19.3.1`, `@graphql-codegen/cli` to `v6.3.1`,`@graphql-codegen/client-preset` to `v5.3.0`, `@graphql-codegen/typed-document-node` to `v6.1.8`,` @graphql-codegen/typescript` to `v5.0.10`,`@graphql-codegen/typescript-operations` to `v5.1.0`, `@types/node` to `v24.19.2`, `@types/react` to `v19.3.0`, `@types/react-dom` to `v19.3.0`, `eslint-plugin-unused-imports` to `v4.4.1`, `qs` to `v6.16.1`, `systeminformation` to `v5.33.16` [#627]
- Added an exception for `npm audit` for `picomatch` high vulnerability in new `check-npm-audit.cjs` and updated `Dockerfile.prod` to use that exception. Also added `.trivyignore.yaml` [#627]
- Updated `zod` to `v4.6.6` to address high vulnerability [#580]
- Updated `versioning.yml` to just copy `package.json` and `CHANGELOG.md` back to `development` branch [#341]
- Updated `next` to `v16.3.3`, `js-yaml` to `v4.3.2` and `sharp` to `v0.35.4` due to high vulnerabilities [#341]
- Updated `@types/react` to `v19.2.18` and `@types/react-dom` `19.2.5` and fixed new type errors resulting from that update [#333]
- Updated version of `typescript` to `v6.0.3` and `@typescript-eslint/eslint-plugin` to `v8.68.0` and `@typescript-eslint/parser` to `v8.68.0` [#333]
- Updated `versioning.yml` to create PRs to merge updated `package.json` and `CHANGELOG.md` into `stage` and `development` [#338]
- Small tweak in CHANGELOG.md to test another merge to test automated versioning.
- Updated `brace-expansion` to `v5.0.9`, `js-yaml` to `v4.3.1`, and `domPurify` to `v3.4.13` to address high vulnerabilities [#337]
- Updated `@types/react` to `v18.3.31`, `react` to `v19.2.8`, `react-dom` to `v19.2.8`, `postcss` to `v8.5.25`, `qs` to `v6.15.3`, `@apollo/client` to `v4.2.9`, `@types/node` to `v24.13.3`, `systeminformation` to `v5.31.17`, `dompurify` to `v3.4.12`, `eslint` to `v9.39.5`, `sanitize-html` to `v2.17.6`, `next` to `v16.2.12`. Also updated `jest.config.ts` to accommodate the recent update in `sanitize-html` and its dependencies to be `ESM-only`, so we had to specify that `jest` transform them to `Common JS` [#331]
- Updated `brace-expansion` to `v5.0.8` to address high vulnerability [#303]
- Updated `sharp` override to `v0.35.0` and `dompurify` to `v3.4.12` to address vulnerabilities [#304]
- Updated `js-yaml` to `v4.3.0` and `brace-expansion` to `v2.1.2` to address HIGH security vulnerabilities.
- Updated `eslint` to `v9.39.4`, `prettier` to `v3.8.4`, `brace-expansion` to `v2.1.1`, `sanitize-html` to `v2.17.5`, `@apollo/client` to `v4.2.3`, `@dmptool/types` to `v3.1.7` and `dompurify` to `v3.4.11`. Also added override for `js-yaml` to `v4.2.0` due to vulnerability [#290]
- Bump form-data from 4.0.5 to 4.0.6
- Added Github Action workflows `versioning.yml` and `validation-version-label.yml` to automate versioning when merging from `development` into `stage`. [#271]
- Addressed `shell-quote` vulnerability by running `npm audit fix` to update `package-lock.json` [#278]
- Updated `tinymce` to `v7.9.3` due to high vulnerabilities [#276]
- Updated `@apollo/client` to `v4.2.0`, `dompurify` to `v3.4.6`, `@types/react` to `v18.3.29`, `react` to `v19.2.6`, `react-dom` to `v19.2.6`, `@types/node` to `v24.12.4`, `@dmptool/types` to `v3.1.5`, `postcss` to `v8.5.15`, and `tmp` to `v0.2.7`. Removed `@eslint-plugin-kit` override, and added `qs` override to address security vulnerability. Updated `zod` to `v4.4.3` to match the version in updated `@dmptool/types`, otherwise I get errors.
- Updated version of `sanitize-html` to `v2.17.4` [#225]
- Updated version of `next-intl` to `v4.9.2` and `icu-minify` to `v4.11.1`, and added `override` of `postcss` to `v8.5.10` to address security vulnerabilities.
- Updated `sanitize-html` to `v2.17.3` and `dompurify` to `v3.4.0` due to security issues. Also, updated `prettier` to `v3.8.3` and `@dmptool/types` to `v3.1.4`, and `lodash` override to `v.4.18.1`. Removed overrides for `minimatch` and `test-exclude`.

==========================================================================================
## All changes above the line happened after the merge to the main branch on April 20, 2026
==========================================================================================
## Added
- Added new `RequestFeedback` mutation [#568]
- Added new `PlanOverviewCustomQuestionUnderCustomSectionPage` at `/projects/[projectId]/dmp/[dmpid]/cs/[csid/cq/[cqid]`, `PlanOverviewCustomSectionPage` at `projects/[projectId]/dmp/[dmpid]/cs/[csid]`, and `PlanOverviewCustomQuestionUnderVersionedSectionPage` at `projects/[projectId]/dmp/[dmpid]/s/[sid]/cq/[cqid]` [#172]
- Added new routes for `projects.dmp.customSection`, `projects.dmp.customQuestion.underVersionedSection`, `projects.dmp.customQuestion.underCustomSection` [#172]
- Added new `projects.dmp.customSection` and `projects.dmp.customQuestion.detail` routes to routePath [#169]
- Added `PublishedCustomSection` query [#169]
- Added new `NavigationEvent` and `TransitionLink` to prevent multiple clicks on a link while loading, and to provide feedback to user with a progress bar [#149]
- Added a new `TransitionButton` component to disable button when in progress, and to change button text when loading [#149]
- Added `loading.tsx` at `app` directory root, instead of in `app/[locale]` because it wasn't working in the `[locale]` directory [#149]
- Added new `TooltipSelect` component, which allows us to include descriptions with each `Select` option [#32]
- `Custom Question` additions [#929]
  - Added new `CustomQuestionEdit` page
  - Added new `QuestionCustomize` page
  - Added new `CustomQuestionNew` page
  - Added new `AddCustomQuestion`, `UpdateCustomQuestion`, `RemoveCustomQuestion`, `AddQuestionCustomization`, `UpdateQuestionCustomization`, `RemoveQuestionCustomization` mutations
  - Added `CustomQuestion` and `QuestionCustomizationByVersionedQuestion` mutations
  - Added new routes for Custom Queries to `utils/routes.ts`
- Added `CustomSectionEdit`, and `CreateCustomSectionPage` for adding and editing Custom Sections [#928]
- Added new `/template/customizations/[templateCustomizationOverview]` page [#927]
- Added new `CustomizedTemplate` components directory and new `CustomizedQuestionEdit` and `CustomizedSectionEdit` components [#927]
- Added `MoveCustomQuestion`, `MoveCustomSection`, `UpdateSectionCustomization`, `RemoveSectionCustomization`, `UpdateCustomSection`, `AddTemplateCustomization` mutations and `SectionCustomization` and `TemplateCustomizationOverview` queries [#927]
- Added new `/template/customizations` page and associated `CustomizedTemplateListItem` component [#43]
- Added new `warning` icon to `iconset.svg` [#43]
- Added new `clearAuthData` and `clearCache` to `AuthProvider` so that we can clear cache on `/login` and `/logout` [#55]
- Added new `useGuidanceMutation` hook for adding and removing guidance from right sidebar [#15]
- Added new queries `GuidanceSourcesForPlan`, `AddPlanGuidance`, `RemovePlanGuidance` and `ManagedAffiliationsWithGuidance` [#15]
- Added new component `AffiliationSearchForGuidance` to be used for the custom guidance search modal [#15]
- Added a new type policy `guidanceTypePolicies` for Apollo Client [#15]
- Added related works project overview page [#700]

## Updated
- Updated `users` query to include `feedbackEmails` [#568]
- Updated `ProjectsProjectPlanFeedback` Request Feedback page. Hooked up the page to data and adjusted layout [#568]
- Updated `ResearchOutputComponent` so that it disables checkboxes on the research output template builder form for all fields that are required [#33]
- Updated `AnswerByVersionedQuestionId` query and `addAnswer` mutation schemas to pass in `versionedCustomSectionId` and `versionedCustomQuestionId` so that we can get answers to custom questions and save them accordingly [#174]
- Updated `PublishedQuestion` query to include customization fields, and updated `PlanOverviewQuestionPageShared` component to use the new customization sample text and org info [#174]
- Moved shared `actions` from `project/[projectId]/dmp/[dmpid]/s/[sid]/q/[qid]` to `@/app/actions` since they will be shared between the three question pages [#172]
- Moved the `__mocks__`, `__tests__` directories to the new shared `PlanOverviewQuestionPageShared` and `PlanOverviewSectionPageShared` components and `hooks` to `@/app/hooks` for `useComments.tsx`. Also moved shared `Comments` files to `components/Comments` [#172]
- Updated `useGuidanceMutations` and `useGuidanceData` hooks to include custom questions [#172]
- Updated `PlanOverviewSectionPage` to get `sectionType` from query param and added `PublishedCustomSectionDocument` and `PublishedCustomQuestionsDocument` queries to get custom sections and questions to list on the page. set correct `section` or `questions` values based on `BASE` and `CUSTOM` sectionTypes [#169]
- Updated `CustomQuestionNew` to pass `sectionType` to `QuestionAdd` component [#169]
- Updated `PublishedQuestions` query fields, and added `PublishedCustomQuestions` query [#169]
- Updated `useGuidanceData` to use the correct sectionId for custom sections, and updated `useGuidanceMutation` hook to do the same using the new `customSectionId` prop [#169]
- Updated `CustomizedSectionEdit` to pass the new `direction` prop to `moveCustomQuestion` mutation [#169] 
- Updated renovate config to rebase when a PR is behind the base branch
- Updated `ProjectOverviewPage` to display both `BASE` and `CUSTOM` sections in the card [#168]
- Updated `PlanOverviewPage` to display both the `BASE` and `CUSTOM` sections in the list [#168]
- Updated `project` and `plan` queries to include the new `customSectionId` and `sectionType` fields [#168]
- Updated `PlanCreate` page to use the `versionedTemplateCustomizationId` to determine whether the template has customizations [#165]
- Updated `layout.tsx` to include the progress bar navigation for custom links [#149]
- Updated buttons and links in template builder flow to use the new `TransitionButton` and `TransitionLink` components [#149]
- Updated `PlanOverviewSectionPage` left nav to appear only for large screens over `1800px` for now, because it was overlapping with the content for smaller devices [#34]
- `Custom Questi
- Updated Research Output standardFields config so that only `title` field is required when answering question [#33]
- `Custom Question` updates [#929]
- Moved `addQuestionMutation` out of `QuestionView` so that `QuestionView` can be shared for both `BASE` and `CUSTOM` questions
  - Updated `QuestionTypeSelectPage` to include the `addQuestionMutation` and `getDisplayOrder` and pass those to `QuestionAdd`
  - Added use of `Loading` component in `TemplateCreatePage`
  - Added `fetchPolicy` of `cache-and-network` to `TemplateCustomiationOverview` query so that we get updated data when user returns from editing section or question
  - Updated form components with `isDisabled` prop so that users customizing existing questions can see a disabled version of the form fields
  - Updated `QuestionAdd` to accept more props and be more flexible for shared use with Custom Questions
  - Updated `QuestionView` to accept more props like `orgGuidance` so it can be shared with Custom Questions
- Updated `ReposSelector` and `RepoSelectorForAnswer` components to use the new `Re3RepositoryTypesListDocument`, `Re3SubjectListDocument`, and `Re3byUrIsDocument` queries [#113]
- Updated `ResearchOutputAnswerComponent` so that we don't get a duplicate `save` CTAs when on the `SingleResearchOutputComponent` page [#113]
- Updated `SectionCustomizePage` component for customizing existing sections [#928]
- Updated `TemplateSelectTemplatePage` component to pass `versionedTemplateId` to `addTemplate` mutation when the template being cloned is not in the user's organization [#1006]
- Update `addTemplate` query to include `copyFromVersionedTemplateId` variable [#1006]
- Updated `useResearchOutputTable`'s `updateStandardFieldProperty` method to `enable` a Research Output Table field when any content or config changes for that field [#943]
- Updated `/login` page step=email to include a "Back" button so user can go back to Step 1 [#997]

## Fixed
- Fixed the sidebar panel links in `PlanOverviewPage` because they did not match or function consistently [#568]
- Fixed some broken translation keys for Loading message [#165]
- Fixed some issues in `Research Output` question answer form, where data flags checkboxes were not displaying and output types was missing the custom output
- Fixed issue with missing `as builder` in `Dockerfile.prod`
- Fixed bug where user's org was not displaying as a filter option, and Best practice was displaying instead [#62]
- Fixed issue with default `sampleText` appearing again in textArea question, after the user overrides it, saves, and then deletes their answer [#7]
- Updated "Back" button on /login page to have `type=button` instead of `type=submit`
- Fixed bug where the published status on `/template/[templateId]` did not match that on the template cards at `/template` for the `unpublished changes` state. Added a shared hook for determining the correct status text [#875]

## Chore
- Updated version of `sanitize-html` to `v2.17.4` to address critical security vulnerability
- Updated `cypress` to `v15.15.0`. This also addresses a high security vulnerability in `systeminformation` dependency. Also, updated the date in `LICENSE.md` file to the current year.
- Updated `@apollo/client` to `v4.1.7`, `@apollo/client-integration-nextjs` to `v0.14.5`, `next` to `v16.2.3`, `next-intl` to `v4.9.1`,`@types/node` to `v24.12.2`, `@types/sanitize-html` to `v2.16.1`, `brace-expansion` to `v2.1.0` and `minimatch` to `v10.2.5`, and `next` to `v16.2.6`.
- Addressed `lodash` vulnerability by adding it as an `override` at v4.18.0 in `package.json` [#172]
- Addressed `picomatch` package vulnerability [#169]
- Updated version of `next` to `v16.2.0`, `sanitize-html` to `v2.17.2`, `react-aria/toast` to `v3.0.11`, `@react-stately/toast` to `3.1.3` and `react-aria-components` to `v1.16.0`. Fixed some unit tests related to the updates, and updated header logo `Image` and related `css` to remove warnings related to resizing.
- Updated version of `next` to `16.1.7` due to security vulnerability
- Updated version of `dompurify` to `v3.3.2` due to security vulnerability, and included updates to`test-exclude` to v7.0.2, `sanitize-html` to v2.17.1, `tinymce` to v7.9.2, `next-intl` to v4.8.3, `html-react-parser` to v5.2.17, `@types/node` to v24.12.0, and `@types/react to v18.3.28.
- Updated version of `minimatch` to `10.2.4` to address vulnerabilities
- Updated version of `@dmptool/types` to `3.1.2` and `zod` to match package version to `4.3.6`
- Added override for `minimatch` dependency and removed them for `prismjs` and `qs`.
  - Added override for transient dependency `@eslint/plugin-kit (0.3.4)` and `test-exclude` due to vulnerabilities. `test-exclude` override was necessary because `minimatch 10.x` changed its API. Older test-exclude version expects older minimatch API, which called minimatch as a function. This caused errors.
  - Updated versions of `@graphql-codegen/cli (6.1.2)`, `@graphql-codegen/client-preset (5.2.3)`, `@graphql-codegen/typed-document-ndoe (6.1.6)`, `@graphql-codegen/typescript (5.0.8)`, `@graphql-codegen/typescript-operations (5.0.8)`, `@typescript-eslint/eslint-plugin (8.56.1)`, `@typescript-eslint/parser (8.56.1)`, `eslint (9.18.0)`, `eslint-config-next (16.1.6)` so that we can remove vulnerabilities.
  - Updated `eslint.config.js` to accomodate new eslint updates
- Updated `middleware.ts` to `proxy.ts` per `middleware` being deprecated in `next v16` [#51]
- Updated `eslint` to `v8.57.1`, `cypress` to `v15.10.0`, `eslint-config-next` to `v15.5.11`, `next` to `16.1.6`, `html-react-parser` to `v5.2.16`, `next-intl` to `v4.8.2`, `react` to `v19.2.4`, `react-dom` to `v19.2.4` and `jose` to `v6.1.3`
- Updated version of `next` to `v16.1.5` due to vulnerability and `next-intl` to `4.8.0` due to dependency
- Updated version of `@dmptool/types` to `v3.1.1` because it has a fix for the 'fs' errors
==========================================================================================
## All changes above the line happened after the merge to the main branch on Jan 27, 2026
==========================================================================================
## Added
- Added new `GuidancePanel` component for the tabbed guidance in the right sidebar [#12]
- Added `BestPracticeGuidance` query [#12]
- Added ability to show if there are pending related works and the number of accepted works [#981]
- Added ability to manually add a related work via a DOI [#835]
- Added a shared `utils/apolloErrorHandler.ts` file to handle `AbortError` related to the updated Apollo Client v4 [#1094]
- Added new graphql queries `MetadataStandardsByURIs` and `RepositoriesByURIs` to get the preferred standards and repos for the Research Output Answer modals [#1094]
- Added `errorTypePolicies` to use in the `apollo-wrapper.tsx` file, due to changes in Apollo's default caching and merge behavior. Setting "merge: false" always replaces new data, instead of trying to merge error objects [#1089]
- Added Question Preview for `ResearchOutput` type [#1055]
- Added new `ResearchOutputAnswerComponent`, `SingleResearchOutputComponent`, `RepoSelectorForAnswer` and `MetaDataStandardForAnswer` components for the rendering of `researchOutputTable` question type answer form [#787]
- Added `utils/researchOutputTransformations.ts` to group utilities for `researchOutputTable` [#787]
### Updated
- Updated `PlanOverviewSectionPage` and `PlanOverviewQuestionPage` to use the new `useGuidanceMutations` hook to add and remove guidance from the sidebar [#15]
- Updated existing `useGuidanceData` to use the new `GuidanceSourcesForPlanDocument` query [#15]
- Updated the `GuidancePanel` with the new `Modal` for searching for managed affiliations [#15]
- Added new icon for a `cancel-reverse` that inverts the typical `cancel` icon color [#15]
- Added a shared `unstyled` button [#15]
- Updated `ExpandableContentSection` component to work with new `GuidancePanel` [#12]
- Updated queries for`GuidanceGroups`, `Me` and `PublishedQuestion` queries [#12]
- Updated to `dmptool/types` version `3.1.0` and ran `npm run generate` to update the GraphQL types [#1129]
- Updated code to use the new version of the `Licenses` query that returns all Licenses without Pagination or search term [#1129]
- Updates related to updated version of @dmptool/types to v2.3.0 [#1082][#998]
  - Updated `PlanCreate` question component page to add a `textArea` comment field if `showCommentField` is true and added `description` to the answer JSON [#998]
  - Added `showCommentField` checkbox field to `QuestionAdd` and `QuestionEdit` components [#998]
  - Updated `CheckboxesQuestionComponent to use  `options.selected` instead of `options.checked` [#998]
  - Updated `InitialAccessLevel.tsx` component to use dynamic translations for info icons [#1082]
  - Updated `QuestionView` to display an “Additional comment” field in the question preview if the `showCommentField` checkbox is checked [#998]
  - Updated `utils/questionTypeHandlers.ts` file to use `QuestionDefaultMap` from `@dmptool/types` instead of manually assembling QUESTION_TYPE_DEFAULTS 
  [#1082]
  - Updated researchOutputTable.ts to use DefaultResearchOutputAccessLevelColumn instead of hard-coding definitions in defaultAccessLevels [#1082]
  - Updated utils/researchOutputTransformations.ts” to use DefaultResearchOutputCustomColumn in place of AdditionalFieldsType [#1082]
- Updated `RepoSelectorForAnswer` and `MetaDataStandardForAnswer` so that the preferred selections display in the modal when first loaded [#1094]
- Updated `ResearchOutputAnswerComponent` and `researchOutputTransformations.ts` so that we don't get the preferred repos and standards displaying as pre-selected in the Research Output Answer form [#1094]
- Updated `@apollo/client` to `v4` which required updates to our `graphql-codegen` process and, therefore, almost all components and unit tests [#1089]
  - Updated `codegen.ts` for new Client Preset approach [#1089]
  - Updated all components to use the new Apollo Client v4 approach of using Documents and wrapping them in hooks, like `useQuery` and `useMutation` from `apollo/client/react` [#1089]
  - Updated `lib/graphql/graphqlHelper.ts` to use new Apollo Client methods [#1089]
  - Replaced use of `@apollo/experimental-nextjs-app-support` with `@apollo.client-integration-nextjs` [#1089]
  - Installed `rxjs` peer dependency for Apollo Client v4 [#1089]
  - Installed `@graphql-codegen/client-preset` and `@graphql-codegen/typed-document-node` which replaces no longer supported `@graphql-codegen/typescript-react-apollo` [#1089]
  - Deleted `lib/graphql/server` files since they were old and not being used [#1089]
  - Updated `lib/graphql/client` and `lib/graphql/apolloClient` with new methods for Apollo Client v4 [#1089]
  - Updated `jest.setup.ts` to suppress `DOMException` errors in tests [#1089]
- Updated `/login` page to disable `email` field when on second step of login [#997]
- Updated "Share with people" link on `ProjectsProjectMember` component to go to `/collaboration` page [#845]
- Updated `TemplateEditPage` component with the new `Unpublished changes` status [#875]
- Updated `QuestionAdd` and associated unit tests to include tests for new `researchOutputTable` question type [#787]
- Update `PlanOverviewQuestionPage` component and related unit test in template builder flow to add `researchOutputTable` question type support [#787]
- Updated `QuestionEdit` page and related unit test to improve the `researchOutputTable` question type application by moving hydration out to hook [#787]
- Update `hooks/useResearchOutputTable` to memoize some functions and moved some code out to new `researchOutputTransformations` util  [#787]
- Moved `ResearchOutputQuestionComponent` and `ResearchOutputAnswerComponent` under `components/Form` [#787]
- Updated shared `ErrorMessages` to pass in `ref` so we can control which field error to scroll to [#787]
- Updated `hooks/useRenderQuestionField` hook to include rendering of `researchOutputTable` answer form [#787]
- Updated `utils/questionTypeHandlers` with use of `Default` types from `@dmptool/types` [#787]
- Hooked up the `Research Output table` for template builder for `QuestionAdd` and `QuestionEdit` components. Updated `QuestionEdit` to use server actions[#869]
  - Updated associated research output field components, like `InitialAccessLevel`, `LicenseField`, `MetaDataStandards`, `OutputTypeField` and `ReposSelector` [#869]
  - Added a `ResearchOutputComponent` to consolidate the code for that question type [#869]
  - Added a new `useResearchOutputTable` hook to share functionality between `QuestionAdd` and `QuestionEdit` [#869]
  - Updated `Pagination` component so that navigation doesn't shift too much [#869]
### Remove
- Removed `boolean` question type from the Add Question question types list [#990]
### Fixed
- Fixed issue on Guidance Group creation, where saving content for one tag, wipes out the entered content (unsaved) for other tags [#6]
- Fixed related works pagination.

### Chore
- Updated dependency versions
  - Updated `@typescript-eslint/eslint-plugin` and `@typescript-eslint/parser` to `v6.21.0`, `typescript` to `v5.9.3`, `jsonwebtoken` to `v9.0.3`, `graphql` to `v16.12.0`, `@types/node` to `v24.10.9`, `dompurify` to `v3.3.1`, and `@graphql-codegen/cli` to `v6.1.1`
- Updates required in conjunction with update of Apollo Client version [#1089]
  - Updated Apollo Client from `3.13.8 to 4.0.11`
  - Removed `@apollo/experimental-nextjs-app-support` to `@apollo/client-integration-nextjs@0.14.1`
  - Removed `@graphql-codegen/typescript-react-apollo` and replaced with `@graphql-codegen/client-preset`
- Removing `github/dependabot.yaml` file because we are opting to use `renovate` to notify us of dependency updates
- Updated the following packages: `@types/react` to 18.3.27, `react` to 19.2.3, `react-dom` to 19.2.3, `node-fetch` to 3.3.2, `@types/node` to 24.10.4, `eslint` to 9.39.2, `eslint-plugin-unused-imports` to 4.3.0, `husky` to 9.1.7, `pino` to 9.14.0 and `prettier` to 3.7.4
- Updated `qs` to 6.14.1 version due to vulnerability and updated dependency `cypress` to version 15.0.0
- Updated `next` to version 15.5.9 due to vulnerability
- Updated version of `next` to `15.5.8` due to vulnerability
==========================================================================================
## All changes above the line happened after the merge to the main branch on Dec 4, 2025
==========================================================================================
### Added
- Added missing `slug` property to all `tags` in the graphQL queries 
- Added guidance text from the backend to the Question Answer page [#580]
- Added new, shared `ProjectRoles` component that generates the list of Project Roles for both the Project Member Search and Edit Project member pages [#945]
- Added `Help text` fields to `Description, Repositories, Metadata Standards, License, Access Level and Custom Text` fields in Research Output question type [#970]
- Added customizable `Initial Access Level` field to the QuestionAdd page for Research Outputs question type [#969]
- Added new `Start DMP` page at `projects/[projectId]/dmp/start` to direct user to create new plan or upload existing [#956]
- Added `autosave` back to the `PlanOverviewQuestionpage` [#944]
- Hooked up the `Download plan` page and added a `download-narrative` api endpoint [#313]

### Updated
- Guidance page updates [#934]
  - Hooked up `admin/guidance` page that lists all the `guidance groups` and offers `Create Guidance Group` button and edit options for existing Guidance Groups [#934]
  - Hooked up `admin/guidance/groups/create`, and created a new page for `admin/guidance/groups/[groupId]` to include guidance text for all tags in one place and to allow    
    publishing at that level [#934]
  - Added skeleton for loading of TinyMCEEditor. Especially needed it for the new Guidance Group Edit page, since we are loading so many at once [#934] 
  - Updated stripHtmlTags to include replacement of `&nbsp;` [#934]
  - Updated `DashboardListItem` to have the option to be fully clickable. This makes clicking on smaller devices easier [#934]
- Made improvements to auth handling in `middleware` and `authHelper.ts` [#1035]
- Made text changes to upcoming blog posts [#989]
- For Research Outputs, updated repositories and metadata standards fields to be automatically enabled when user selects custom ones [#943]
- Updated Licenses and Output Types to use label "Use custom list" [#943]
- Updated `Output Types` in static `Research Outputs` table [#962]
  - Added a description field to custom types
  - Added tooltip icons next to each default output type with the description
  - Updated Output Types component to behave like the Licenses component, where users can delete default types
  - Updated unit test
- Improved project creation steps by updating pages in the flow (header, home, plan dashboard, create project details,and funding search) to help users in creating a plan [#956]
- Updated Project Details subdomains field to only display once a user selects a research domain [#947]
- Updated `Remove` buttons to be `secondary` buttons, rather than `red` [#964]

### Fixed
- For Research Outputs, fixed custom Licenses select field to display selected value [#943]
- Fixed issue where custom repos and standards were not saving in state [#943]

### Removed
- Removed Research Outputs section from the plan overview page
- Removed reference to the old `outputs` association on the graphQL query
- Removed `Description` fields for Research Output question fields [#970]
- Removed `scrollToTop` from `Template Create` page [#950]

### Chore
- Updated `jws` to `3.2.3` due to vulnerability
- Updated `next` version to `15.5.7` due to vulnerability
- Ran `npm audit fix` to address `glob` vulnerability and `js-yaml` vulnerability
====================================================================================================================================
## All changes above the line happened after the merge to the main branch on Nov 3, 2025
### Added
- Added user's org as a filter for the Plan Create (`projects/9/dmp/create`) page, and updated filter text to include `organization` [#735]
  - Fixed filtering on the Plan Create (`projects/9/dmp/create`) page so that it takes search term into consideration when used with checked filters [#735]
  - Moved checkbox filters below search field to make them more noticeable [#735]
  - Made code improvements to the Plan Create page and updated unit tests [#735]
- Removed `Title` field from TinyMCEEditor's `Insert Link` form, and made `new window` the default for `Open link in...` [#874]
- Integrated related works UI with GraphQL backend.
- Added updated description that includes template source, affiliation name, version and publish date on the `Plan Overview` page [#621]
- Added plan feedback status (Feedback received, Feedback requested, No feedback) to the `Plan Overview` page [#411]

### Updated
- Updated `TinyMCEEditor` to allow users to change text color and background color.

### Fixed
- Fixed typo in some translation text for the `projects/[projectId]/collaboration/invite` page and added missing `Owner` access level radio option [#846]
- Moved `ProjectsProjectCollaborationInvite` off of using `useReducer` to using `useState` instead [#846]

### Removed

### Chore
- Updated version of cypress to `14.5.4` and fixed broken cypress tests and removed loading of `tinymce` from `layout.tsx` into `TinyMCEEditor`
- Trying another method of disabling the renovate `Apollo Graphql Group update` 
- Disable `Apollo Graphql` renovate PR and fix missing logs from CHANGELOG
- Added `renovate.json` config file in order to get automatic PRs for dependency updates
==================================================================================================================
<!-- Merged below to main branch on Friday, July 18th, 2025  -->
### Added
- `DashboardListItem` component and some basic tests
- guidance route definitions to `utils/routes.ts`
- Added Guidance Dashboard page, SCSS file and tests
- Added Guidance Group Create page, SCSS file and tests
- Added Guidance Group Index page, SCSS file and tests
- Added Guidance Group Edit page, SCSS file and tests
- Added Guidance Text Create page, SCSS file and tests
- Added Guidance Text Edit page, SCSS file and tests
- Duplicate templates to add Organization Templates page
- Add admin feedback options page
- Add admin email text page with styling and tests
- Add static page for Org admin projects dashboard
- Add static update password page
- Added dependabot config
- Add departments and schools page
- Add hostname and port to start command in AWS Dockerfile
- Add explicit cors rules to nextJS config to allow traffic from our domain
- Added Trivy precommit hook to scan for vulnerabilities in package-lock.json
- Add organization details page
- added profile overview page
- added "homepage" which is our temp home page just to add the admin link and made it nicer
- Added admin overview page
- Added component for `PageLinkCard`
- Added admin route definitions to `utils/routes.ts`
- Added `redact` to the pino logger to prevent sensitive information from being logged
- Added `utils/server/loggerUtils.ts` with a method to `prepareLogObject` that strips out empty values and adds available JWT info to the log to assist with debugging
- Added `SERVER_LOG_LEVEL` to the `.env.example` file to be able to set the log level for server side actions
- Added a link to open up a `preview` of the `plan` by using the `dmptool-narrative-generator` endpoint [#412]
- Added use of pagination queries to the `template/[templateId]/section/new` page [#676]
- `small` button CSS class.
- Added curl to the AWS Dockerfile for session manager access
- Added bash to the AWS Dockerfile for session manager access
- Added shared `dmptool-network` to the `docker-compose.yaml` file to allow nextJS server side actions to be able to reach the local apollo server
- Static Feedback page with translation and text [#750]
- Added `RelatedWorks` page and associated components `RelatedWorksList`, `RelatedWorksListItem`, `ExpandableNameList` and `LinkFilter`. [#672][#673]
- Added a `dialog` when removing `project members` so we can message them about the member being removed from all plans and allow users to confirm they want to delete this member [#737]
- Added new `Comments` functionality. Added new graphql queries to get `answerComments` and `feedbackComments` for the `Question Details` page [#321]
- Added new mutations to `add`, `update`, and `delete` comments [#321]
- Added new `CommentList` and `CommentsDrawer` components, and `useComments` hook for the comments list [#321]
- Added `.js` extension to `import nextJest from "next/jest.js";` in `jest.config.ts` to remove errors when running `npm test`[#662]
- Added `Pagination` component to be used on different pages with a large number of search results [#686]
- Added JSON mocks to `__mocks__` for all types of versioned questions (for use with the project/plan pages)
- Hooked up the Project Funding Search page at `/projects/[projectId]/fundings/search` [#606]
- Added auto-save to the `Question Answer` page [#585]
- Added the ability to edit the `Plan title` [#608]
- Added the page for adding a funder manually [#497]
- Added missing `planId` from the `PlanFundings` errors [#322](https://github.com/CDLUC3/dmsp_backend_prototype/issues/322)
- Added descriptive text to the funding-search page [#760](https://github.com/CDLUC3/dmsp_frontend_prototype/issues/760)
- Added description to project search page [#761](https://github.com/CDLUC3/dmsp_frontend_prototype/issues/761)
- Required field indicators to FormInput, FormTextArea, FormSelect, RadioGroup, CheckboxGroup, and TypeAheadWithOther components [#503]
- Added test suites for CheckboxGroup and RadioGroup components that seemed to be missing [#503]
- Interactive form examples to the styleguide showing required and non-required
  states [#503]
- New DmpTable component that wraps the react-aria table, columns and rows. [#239]
- Created the static page for the org admin user dashboard. [#782]

### Updated

- Updated all old calls to sign in/up/out, password reset and CSRF token to the new auth service endpoints [#318](https://github.com/CDLUC3/dmptool-doc/issues/318)
- Removed some duplicate text from `template/[templateId]/access` under `External people` [#482]
- Updated description on `template/[templateId]/access` and visibility text on template publish modal [#482]
- Updated `/template/[templateId]` to include the `View history` link in the header description [#430]
- Updated `PageHeaderWithTitleChange` component to pass a `descriptionAppend` in order to append the `View history` JSX [#430]
- Updated `/template/[templateId]/history` to fix how the `description` was being displayed. Updated to use Intl date formatting [#430]
- Updated `/signup` form so that the `email` field is grayed out on step 2, and added a `Back` button on step 2 [#769]
- Updated the `/template/create` page to use the new `offset pagination` functionality for both template sections [#817]
- Updated the `/template` page to use the new `cursor pagination` functionality, because it was only ever loading 20 results [#812]
- Added Admin section translations to both English (`messages/en-US/global.json`) and Portuguese (`messages/pt-BR/global.json`) language files
- Updated all server actions to use the new `logger` and `prepareLogObject` method to log useful information for debugging
- Updated `logger` to use the new `SERVER_LOG_LEVEL` env variable
- Added a `beforeunload` event handler to the `PlanOverviewQuestionPage`, `CreateSectionPage`, `SectionUpdatePage` and `QuestionAdd` components to warn users when they are navigating away with unsaved changes [#758]
- Updated `Commenting` logic on the `PlanOverviewQuestionPage` so that the `creator` or anybody with `role="OWN"` can delete anybody's comments [#321]
- Updated to show disabled `Comment` button with a tooltip message when there is no `answer` yet. [#321]
- Updated language used in RelatedWorks UI, moved accept and reject buttons into the cards out of the expand section and changed order of accept and reject buttons [#799]
- Hooked up the `ProjectsProjectCollaboration` page. Added new `server actions` to handle access level changes, revoking collaborator and resending invite [#381]
- Optimized the `graphqlServerActionHandler` so that we can normalize errors returned and simplify client-side handling [#381]
- Updated the shared`RadioGroupComponent` and `CheckboxGroupComponent` components to be more like a wrapper to reduce duplicate of code and make it more flexible [#743]
- Project over is now using sidebar to allow for collaboration [#750]
- Sidebar is now using global styling rather than css modules [#750]
- Renamed collaboration components from `ProjectsProjectPlanFeedback` to `ProjectsProjectCollaboration` for better clarity and consistency: [#750]
  - Updated main collaboration page component name and imports
  - Updated invite page component name and translation keys
  - Updated all related test files and component references
  - Updated translation files in both English and Portuguese
  - Renamed SCSS module file to match new component naming convention
- Use `orcidToUrl` helper function to generate full ORCID URLs. [#672][#673]
- Moved expand button from `ResearchOutputsList` into its own component `ExpandButton`.[#672][#673]
- Updated `template.visibility` to `template.latestPublishVisibility` to match backend changes [#715]
- Update the Publish modal so that a `visibility` radio option is defaulted to previously set one in the last publish date [#715]
- Updated the template cards so that if `template.latestPublishVisibility` then we remove the `dot` separateor [#715]
- Updated the `Publish Preview` dialog to show the progress from the resolver so it doesn't have to add progress for all sections but get it directly [#720]
- Update the section questions to show Answered/Not Answered status and buttons Start/Update [#670]
- Updated the `Plan Create` page to switch off of manual `Load more` to new `pagination` queries [#686]
- Updated unit test for `Plan Create` to use new `MockProvider` [#686]
- Updated all plan pages to use the proper section and question ids. They were using `Section.id` and `Question.id` but should be using `VersionedSection.id` and `VersionedQuestion.id` since the plan is based on a published template and so should be referencing the components of the published version
- Renamed existing `__mocks__` to be clear that they represent non-versioned questions (for use with the template pages)
- Update `@dmptool/types` version [#322](https://github.com/CDLUC3/dmsp_backend_prototype/issues/322)
- Updated handling of `date`, `dateRange`, `numberRange`, `currency`, and `option` to reflect changes in `@dmptool/types` [#322](https://github.com/CDLUC3/dmsp_backend_prototype/issues/322)
- `@dmptool/types` now has an `affiliationSearch` instead of `typeaheadSearch` and a separate`multiselectBox` type, so updated code to work with these new handlers [#322](https://github.com/CDLUC3/dmsp_backend_prototype/issues/322)
- Updated `utils/questionTypeHandlers.ts` to work with the changed `@dmptool/types` [#322](https://github.com/CDLUC3/dmsp_backend_prototype/issues/322)
- Update json mocks in `__mocks__` directory to reflect changes to question and answer types [#322](https://github.com/CDLUC3/dmsp_backend_prototype/issues/322)
- Updated mocks in `components` to work with updated question JSON [#322](https://github.com/CDLUC3/dmsp_backend_prototype/issues/322)
- Updated the funding-search page on the create project step to link to the new page to add the funder manually [#497]
- Removed research outputs, including related pages and routes, from the demp overview [#764](https://github.com/CDLUC3/dmsp_frontend_prototype/issues/764)

### Fixed

- Update middleware to redirect back to same URL when tokens have been refreshed [#848]
- Updated `ResearchDomainCascadingDropdown` to not require Research domain fields [#763]
- Added missing `relatedWorks` translation keys since it was breaking the pages when locale=pt-BR.
- Returned changes that were initially part of PR `#816` related to `/template` pagination [#812]
- Fixed issue in `Dockerfile.dev` where `package-lock.json` was not being copied over and breaking build.
- Moved `sanitize-html` to `dependencies` now that we're removing the devDependencies in build pipeline [#823]
- Updated `package-lock.json` to fix an issue where `npm install` was broken due to newly `pegged` packages: [#823]
  - Ran `npm install @apollo/experimental-nextjs-app-support@0.12.2 react@19 react-dom@19` to fix
  - Removed unused `@fontsource/material-symbols-outlined`
  - Added a fix for a bug I discovered while on the `Add Section` page. Trying to select a pre-existing `Section` to create a new one from was broken due to `error handling` logic.
- Fixed middleware issue to add `dmspt` token cookie when a refreshToken is implemented [#676]
- Fixed some new errors related to an update in how data is passed to `logger` using `@elastic/ecs-pino-format`. Also, deleted `package-lock.json` and re-ran `npm install` to get clean packages after the npm debug and chalk compromise.
- Make `Tab` use `cursor: pointer`.
- Fix styling of `Toggle Switch` as toggle button was vertically off-centre.
- Fix styling of `Select` by setting `overflow: auto` on `ListBox` so that the list can scroll, and make `ListBoxItem` use `cursor: pointer`.
- Updated `Add Funder` page to use an `affiliationSearch` for the `funder name`. Updated `Edit Funding Details` page to disable the `funder name` on the form, and to add the `Add another` and `Remove funder` buttons [#656]
- Fixed issue where publishing a template with visibility `ORGANIZATION` was breaking because frontend is passing the invalid enum of `PRIVATE` instead of `ORGANIZATION` [#715]
- Fixed `sass` errors resulting from latest version updates [#751]
- Fixed issue with some breaking unit tests due to different timezones [#739]
- Fixed some issues on the `Project details` page [#734]
- Fixed issue with entered Affiliation `label` and `help` text not displaying on the `Question Preview` page
- Update `PlanOverviewQuestionPage` to make sure that `sample text` displays initially when it is present and `useSampleTextAsDefault` is set to true [#677]
- Updated `SectionTypeSelectPage` to only show the `Org section` and `best Practice section` headers if there are any to display [#702]
- Fixed issue with saved data not loading on the `Funding Detail` page after saving [#659]
- Flapping test `should render PlanCreate component with funder checkbox` required additional clearing of mocks to perform consistently.
- Bad test on DateRangeQuestionComponent tests that were consistently failing because of multiple matches in my environment.
- Fixed a bug on `Section` page where `question` text was used, when we should be referring to `section` instead [#666]
- Updated the `stripHtmlTags` function to include an option to strip only specific tags [#662]
- Updated the `Question details` page to strip the `questionText` of `HTML` tags [#662]
- Added `Load more` functionality for `/projects` page, using the new pagination [#647]
- Addressed issue where templates on `/projects/7/dmp/create` were showing `Not published`. They are all `versionedTemplates` so they are `published` [#646] d
- Fixed bug when hovering over the `Back` button turns text white (essentially invisible) [#651]
- Fixed inconsistent naming of question type `Affiliation Search` [#645]
- Fixed bugs related to the `Project Funding` page [#643,650]
  - Updated `Project Funding` page to use correct `projectFundingId` when clicking `edit` and changed the `fetchPolicy` to make sure it always grabs latest list of `funding` when the user arrives at the page
  - Added `commas` in between `funder` names on the `Project Overview` page
  - Updated the `Project Funding Search` page to use same `max-widths` for the funder lists
- Updated `ProjectsProjectPlanAdjustFunding` component to use `checkboxes` instead of `radiobuttons` for funders [#631]
  - Also, made sure to redirect users to the `Project Overview` page after saving `funding` selection
  - Added toast message
  - Made updates to assure that funder appears on the `Plan Overview` page after selecting it
  - Made sure that `funding` was saved correctly so that the saved selection displays when user returns
- Added the missing expanding/collapsing `Best Practices` to the sidebar of the `Question Details` page [#638]
- Removed errors that were being observed due to missing projectFundingId in mocks [#641]
- Fixed the contrast for the `Date Picker` on the `/projects/[projectId]/project` page by implementing the shared `Date Component` there [#597]
- Fixed bug where links in `Plan Overview` sidebar were of different sizes [#634]
- Fixed the bug where `Plan Status` was displayed in all caps in the sidebar for the `Plan Overview` page [#634]
- Make `plan` and `template` title changes more smooth by optimistically updating title [#625]
- Made the project title change smoother by optimistically updated title [#608]
- Updated the `Plan Overview` page so that it uses the `Plan` title instead of the `template` title [#303]
- Added the apiTarget to the funder search and popular funders queries, and make sure that we redirect to the correct page, depending on the apiTarget availability. [#596]
- Fixed a bug on the funding-search page, to make sure that popular funders are hidden when the user actions a search. [#596]
- Allow for tags in the checkbox group to wrap when the screen size is small. [#489]
- Changed the create-project flow [#681]
- Creating a new DMP should pre-select all project funders for the project. [#683]

### Removed

- Remove `QuestionTypeMap` from the `utils/questionTypeHandler` because it is now provided by `@dmptool/types` [#322](https://github.com/CDLUC3/dmsp_backend_prototype/issues/322)
- Remove the old QuestinType` graphQL query [#322](https://github.com/CDLUC3/dmsp_backend_prototype/issues/322)
- Deleted `__mocks__/mockQuestionTypes.json` as it is no longer needed [#322](https://github.com/CDLUC3/dmsp_backend_prototype/issues/322)

### Chore
- Fixed type error in `FormSelect` due to a change in `@types/react` versions when merging `stage` into `development`
- Addressed `fast-redact` but upgrading `pino` version
- Upgraded to `NextJS v15.5.2` to remove vulnerability and added `next-env.d.ts` to the ignore list for linting. [#751]

====================================================================================================================================

## All changes above the line happened after the merge to the main branch on July 21, 2025

### Added

- Added the `Mark as required` radio buttons on the `QuestionAdd` and `QuestionEdit` pages and updated unit tests [#562]
- Added three more `icons` for solid down, left and right arrows for the Date Picker [#597]
- Added a new `ExpandableContentSection` component that allows use to `expand` and `collapse` content, especially for the `Best Practices` right sidebar, but can be used for any content [#578]
- Added the `Question details` page that allows users to answer a question [#320]
- Added, or moved, the `question details` page from `projects/[projectId]/dmp/[dmpid]/q/[qid]` to `projects/[projectId]/dmp/[dmpid]/s/[sid]/q/[qid]` [#320]
- Added a new `useRenderQuestionField` hook to render different questions on the `Question details` page [#320]
- Added a test in `jest.setup.ts` to catch extraneous errors that are not tested or in a unit test.
- Added delete section functionality to template builder with confirmation modal, including translations, and tests
- Implemented a "Delete Question" feature on the question editing page with extra dialog and with tests
- Hook up the Plan Funder page with actual data so that the user can manage funders on their plan. [#363]
- Added popular funders to the funder search page when creating a new project. [#380]

### Updated

- Implement GraphQL integration for plan section questions page [#366]
- Add `PlanSectionQuestions` query to fetch questions by section ID

### Updated

- Updated `routePath` with route `projects.share.index` and updated unit test for `ProjectsProjectMembers` [#589]
- Updated `QuestionView` to use the new `ExpandableContentSection` for the `Best Practices` right sidebar [#578]
- Updated `graphqlHelper.ts` file to be more robust and correctly refresh tokens and refresh content when there is an `UNAUTHENTICATED` error [#320]
- Clean up connections page and buttons [#516]
- Added spacing on the `Account Profile` for the demo [#509]
- Updated `Account Profile` to use routePath() instead of hardcoded paths
- fix translation string to use the correct tags for the `Account Profile` [#515]

### Fixed

- Fixed the `Plan Overview` breadcrumb so that it includes a link to previous `Project Overview` page, as well as updating them to use `routePath` [#592]
- Fixed the `Edit` link in the `Project Funding` page so that it includes correct `projectFundingId` in path, and added missing translation keys and updated routes to use `routePath`, and updated unit test [#592]
- Added error message when the user clicks `Edit` for a funder that has no `funderProjectNumber` [#592]
- Adjusted field-level errors on `Edit Funding Details` page, and switched to using `routePath` for breadcrumbs and updated unit test [#592]
- Improved the spacing on the `projects/create-project` page. Set the standard `line-height` for `#App` to 1.5. Added a little bit of margin above a checkbox to make it align better with text [#595]
- Added another unit test for the `projects/create-project` page. Updated the routePath for that page to be correct [#595]
- Updated `Update` link for each section on `projects/[projectId]/dmp/[dmpid]` to `Start` if no questions have been answered yet in that section [#594]
- Improved color contrast on date picker [#597]
- Updated `projects/[projectId]/members` page to have consistent breadcrumbs as the `Project overview` page [#589]
- Prevent the project date from displaying if either `startDate` or `endDate` are not available [#588]
- Fixed broken links on the `Project overview` page that go to the individual plans [#575]
- Removed the `Sample text` field from the Question Add/Edit forms for all question types except for `textArea` [#564]

## v0.0.1

- Plan Manage Access [#299]
- Plan Publish [#299]
- Plan Downloads [#299]
-

### Added

- Added new `SectionEditContainer` component, for use in `QuestionEditCard`, to make reordering of questions more smooth [#207]
- Added new `updateQuestionDisplayorder` and `updateSectionDisplayOrder` server actions to update question and section order when users click the `onMoveUp` and `onMoveDown` arrows [#207]
- Added question type components to the components/Form/QuestionComponents directory [#157]
  - Updated the `QuestionAdd` and `QuestionEdit` components to allow for the adding and editing of the new question types [#157]
  - Updated `QuestionView` component, which is used to show a Preview of the Question that is being added or edited. Added handlers to allows users to interact with the questions in the Preview mode.
  - Built a `MultiSelect` component using an accessible approach [#157]
  - Created the `Number` and `Currency` components using React Aria Component's `NumberField`. This allows users to increment and decrement the field using buttons.[#157]
- Added support for question type JSON objects [#535]
- Added TinyMCE Editor component and added it to the styleguide [#462]
- Added a Load more button to the Add new section page [#450]
- PublishedSections graphQL query [#448]
- Added new Server Actions `addCollaboratorAction` [#381]
- Added `addProjectCollaborator` mutations [#381]
- Added help text to Section fields from the wireframe [#281]
- Added new serverAuthHelper.ts to work with Server Actions [#364]
- Added type check to pre-commit hook and fixed some issues in the app [#391]
- Add central "named routes" and helper function
- Project Create Flow [#299]
- Project Upload [#299]
- Project Funder [#299]
- Project Details [#299]
- Project Funders [#299]
- Project Members [#299]
- Project Research outputs [#299]
- Plan Adjust Funders [#299]
- PLan Adjust Members [#299]
- Plan Adjust Research outputs [#299]
- Projects dashboard [#175]
- Project Overview [#175]
- Plan Overview [#178]
- Plan Section and boilerplate tests [#178]
- Plan Question and boilerplate tests [#178]
- QuestionPreview component [#224]

### Updated

- Updated the template cards in `TemplateListPage` and `PlanCreate` components to use the `TemplateSelectListItem` component, which was updated to correctly display `ownerDisplayName`, `publish status` and `visibility` [#470]
- Updated the templates cards on `/template` page to match the look of the cards on the `/template/create` page [#470]
- Switched out all occurrences of Remirror/DMPEditor rich text editor with TinyMCE [#496]
- Convert all references to the old `Contributor` to `Member` and `Project/PlanFunder` to `Project/PlanFunding` to mimic language used in UI
- Added the `Account Profile` link on the home page for the demo and fixed the success message when updating profile [#508] [#512]
- Updated the "add new section" page to properly split our the affiliation's sections from best practice sections [#451]
- Changed all instances of TemplateVisibility.PRIVATE to TemplateVisibility.ORGANIZATION to accomodate backend changes and also made update to `template/[templateId]` so that the `Version` and `Last updated` titles don't show in `description` when values are undefined [#466]
- Updated `affiliations`, `myTemplates`, `publishedTemplates`, `myProjects` queries to handle the new pagination format. Updated the corresponding pages and components only enough to keep them working as-is [#180](https://github.com/CDLUC3/dmsp_backend_prototype/issues/180)
- Updated `templates/[templateId]/sections/new` to use the new PublishedSections query and to use the addSection mutation when the user selects a section to copy
- Hooked up `projects/[projectId]/dmp/[dmpId]/feedback/invite` page to backend data [#381]
- Removed from from the modal on `projects/[projectId]/dmp/[dmpId]/feedback/invite` to add a project member, since we don't have user data at that point [#381]
- Updated `Template` and `Projects` pages to work with the new pared down search result responses from GraphQL [#223] and [#218](https://github.com/CDLUC3/dmsp_backend_prototype/issues/218)
- Updated `Plan Members` page. Added mutation and queries, and a server action for handling addPlanContributors mutation [#364]
- Explicitly updated nextJS version to 14.2.25 due to an Authorization Bypass vulnerability in middleware (CVE-2025-29927) [#388]
- Added `white-space: pre-wrap` for Prosemirror due to warnings [#388]
- Update `Edit Member Details` page. Added mutation and queries, translations, and unit test [#367]
- Updated `PlanCreate` component so that it hooks up to real data. The functionality of the page is a little complicated, so I added a `CreatePlan.md` file to summarize what functionality is expected in the page. [#361]
- Updated the `Project Members` page with real data [#360]
- Updated `ProjectsProjectFundingEdit` component and moved the page under a new `[projectFunderId]` directory at `/projects/[projectId]/funder/[projectFunderId]/edit` [#357]
- Updated the `Project Overview` page [#339]
- Updated `/projects/[projectId]/project` page to hook it up to data [#351]
- Moved some shared test utils to jest.setup.ts or `__mocks__/common.ts` [#351]
- Updated translation content to use sentence-case rather than title case [#351]
- Made updates throughout the Template Builder flow to make the experience more consistent across pages, and fixed some bugs [#347]
- Updated `/projects/create-project` and added new shared RadioGroup and CheckboxGroup components [#332]
- Made updates to get Dockerfile.prod to work.
  - Updated Dockerfile.prod
  - Updated next.config.mjs to include output `standalone`
  - Updated `docker-compose.yml`
  - Fixed lint issues introduced with changes to field-level errors
- Updated `buildspec` to use the `Docker.prod` file
- Updated `/projects/page.tsx` to use real data and have search capabilities [#4]
- Updated `/template/[templateId]/access` page to hook it up to real data [#223]
- Updated the Edit Question `template/[templateId]/q/[q_slug]/page.tsx` with actual data from backend and added functionality for `options` question types [#188]
- Updated the Add Question`template/[templateId]/q/new/page.tsx` page with actual data from backend and added functionality to accomodate `option` question types. [#188]
- Updated shared FormInput component [#188]
- Updated `/template/create/page.tsx`[#186]
- Removed select-template page, since we are using `SelectExistingTemplate` in place of it [#186]
- Updated existing Templates graphql query with more fields [#186]
- Updated shared `FormInput` component to pass ‘ariaDescribedBy’ [#186]
- Updated `TemplateSelectListItem` [#186]
- Updated `/graphql/apollo-wrapper.tsx` since `@apollo/experimental-nextjs-app-support/ssr` was deprecated [#186]
- Updated `/graphql/graphqlHelper.ts` with a call to `client.resetStore’` This should refetch user’s data when refreshAuthTokens() is called [#186]
- Updated `refreshAuthTokens` function with ability to pass in cookies [#186]
- Updated `middleware` to call refreshAuthTokens when there is no auth token cookie [#186]
- Updated `QuestionTypeSelectPage`- hooked up to real data and updated code [#220]
- Renamed previous `QuestionEdit` component to `QuestionEditCard` for more specificity [#220]
- Added the `QuestionView` component which will render the question fields based on the question type. [#379]
- Integrated the `QuestionPreview` and `QuestionView` components on the add and edit question pages. [#379]
- Removed unused component `EditQuestionPage` to avoid confusion with other components. This is a legacy component. [#379]
- Added a FunderSearch component that performs a funder search, and returns the
  results. [#335]
- Added a the `LoggedError` custom error type to simplify logging of errors by. [#335]
- Updated the funding-search page under create project to use the new funder
  search component. Also hooked up the capability to select a funder and
  associate it with the project. [#335]
- Updated some of the other Funder pages under create project so that they link
  and redirect to the correct named urls for the funder search page. [#335]

### Fixed

- Fixed type error related to `confirm-email` page that was breaking build
- Fixed issue with search fields not looking good on smaller devices. Made updates to get the `Search` button to wrap for mobile [#488]
- Fixed breaking build by addressing a type error
- Fixed missing translations on User Profile page [#488]
- Fixed issue with TypeAheadWithOther dropdown menu displaying when user clicks the `Edit` button on `User profile` page [#511]
- Fixed issue with Template not refreshing after published [#455]
  - Added a server endpoint env variable for graphqlServerActionHandler.ts since env variables prefixed with NEXT_PUBLIC do not work on the server side [#455]
- Added Rich Text Editor for Sample Text in the Question forms [#456]
  - Adjusted widths of Edit template title to accomodate for very long titles [#456]
- Fixed bugs related to the template builder flow
  - Fixed Preview page to not display HTML at top for Requirements [#449]
  - Added redirect back to Edit Template page when user creates a new Section [#452]
  - On `/template` page, fixed the `published` and `unpublished` labels on the list items because they were reversed [#453]
  - Replaced hard-coded org names with the actual org names in text on `Manage access` page, and fixed archive modal title to `Confirm removal` [#454]
  - Changed `Published` to `Last updated` on `/template/[templateId]` page and fixed missing translation for `Load 3 more`. Also when adding a new `Question`, the button should say `Save and add` and when editing an existing question, the form button should say `Save and update`. [#455]
  - Added missing space after `Guidance by` and `These are requirements by` in the Preview page [#455]
- Fix logger path issue in auth.ts [#441]
- Added handling of scenario where no jwt payload is returned when getting languageId in middleware [#441]
- Fixed ordering issue for Sections on the Edit Templates page [#436]
- Fixed missing `as deps` in `Dockerfile.prod`.
- Fixed wrong node image in `Dockerfile.prd`. Also fixed a number of linting issues.
- Fixed bug in `/projects/[projectId]/dmp/[dmpId]/download` because of unused `FileIcon` [#376]
- Fixed bug where `/template` page was continuosly refreshed when no data was returned [#351]
- Fixed that didn't show the current title when editing a template name [#475]
- Added the missing button to create a new template from scratch [#474]
- Fixed typo and ensure that correct visibility text displays when changing the
  Private/Public status in the Template Publish Modal [#483]

### Chore

- Updated a number of packages, such as next, react-aria-components, eslint, next-intl, etc [#529]
- Updated a number of unit tests to address the reduced coverage of branch tests [#529]
- Fixed sass warnings and errors introduced with latest updates to packages [#529]
- Updated and added unit tests to increase coverage in the app [#490]
- Updated and improved the cypress functional tests to fix them and updated some cypress documentation in the README.md file [#490]
- # Updated NodeJS version to v22 [#144]

### Added

- Added real data and functionality to the PlanOverviewPage, `/projects/[projectId]/dmp/[dmpId]` [#362]
- Added new right sidebar with new multi-page Publish modal with checklist data, and `status` select [#362]
- Added `/projects/[projectId]/project-funding`, copying over the static code from `/projects/[projectId]/create-project/funding`. Updated
  page to use shared RadioGroupComponent, and updated RadioGroupComponent to use description [#336]
- Added new `QuestionEdit` and `QuestionTypeCard` components [#220]
- Added new Question and QuestionOption types [#188]
- Added a new FormTextArea component [#188]
- Added new QuestionOptionsComponent for handling the `options` question types in the form [#188]
- Added new QuestionAdd component for adding a new question [#188]
- Added new `QuestionsDisplayOrder` and `Question` queries and `AddQuestion` and `UpdateQuestion` mutations [#188]
- Added useSampleTextAsDefault checkbox for text field question types [#188]

### Fixed

- Fixed `EvalError: Code generation from strings ` bug that was occurring because I set the environment in docker-compose.yml to production

====================================================================================================





### Update
- Update main branch with latest development branch

===============================================================================================================
### Updated

- Updated `/graphql` files to include new backend error objects [#308]
- Updated `/account/profile/page.tsx` to display the new backend field level errors [#308]
- Updated `/template/[templateid]/page.tsx` to display the new backend field level errors [#308]
- Updated `/template/[templateid]/section/page.tsx` to display the new backend field level errors [#308]
- Updated `/template/[templateid]/section/create/page.tsx` to display the new backend field level errors [#308]
- Updated `/template/[templateid]/section/[section_slug]/page.tsx` to display the new backend field level errors [#308]
- Updated `/template/create/page.tsx`[#186]
- Removed select-template page, since we are using `SelectExistingTemplate` in place of it [#186]
- Updated existing Templates graphql query with more fields [#186]
- Updated shared `FormInput` component to pass ‘ariaDescribedBy’ [#186]
- Updated `TemplateSelectListItem` [#186]
- Updated `/graphql/apollo-wrapper.tsx` since `@apollo/experimental-nextjs-app-support/ssr` was deprecated [#186]
- Updated `/graphql/graphqlHelper.ts` with a call to `client.resetStore’` This should refetch user’s data when refreshAuthTokens() is called [#186]
- Updated `refreshAuthTokens` function with ability to pass in cookies [#186]
- Updated `middleware` to call refreshAuthTokens when there is no auth token cookie [#186]
- Updated some pages with toast messages, and updated toast files [#231]
- Added Portuguese translations for newly added translation keys [#231]
- Updated version of `next` to `14.2.22` [#231]
- Updated app/template/[templateId]/section/[section_slug] to hook it into backend data [#217]
- Updated app/template/[templateId]/section/create page to use Remirror text editors, and checkboxes with info popovers [#187]
- Updated DMPEditor to use a skeleton while the text editors are loading, since it can be slow [#187]
- Updated app/template/[templateId]/section/new page to hook it up to backend data, handle errors, and add translations [#189]
- Updated app/template/[templateId] page to hook it up to the backend and handle errors and translations[#206]
- Updated app/[locale]/template page to hook it up to backend and handle errors and translations[#82]
- Updated account/profile, email/email-confirmed, email/verification-failed, and account/connections to use new, shared layout containers [#185]
- Refactored font family usage for consistency.
- Updated the Login and Signup pages to function as the wireframes. [#117]
- Updated TypeAheadWithOther component to be a bit more generic [#117]
- Cleaned up some of the error handling code so that it's easier to debug and
  trace issues. [#117]

### Added

- Added `MyVersionedTemplates` and `PublishedTemplates` graphql queries and `addTemplateMutation` graphql mutation [#186]
- Created the `SelectExistingTemplate` component which displays the publishedTemplates and allows user to filter view [#186]
- Created `TemplateList` component used by `SelectExistingTemplate`[#186]
- Added Toast Message capabilities using **React Aria Component's use Toast**. [#211]
- Project overview page [#175]
  - Moved pages under [locale] folder
  - dummy portuguese brazilian translation
- New translation updates [#160]
  - Installed next-intl, and created a /messages directory for content, and /i18n directory for next-intl request and routing
  - Moved pages under dynamic folder [locale]
  - Updated middleware to add correct locale based on path, token, browser preference, or default to english
  - Added provider NextIntlClientProvider to layout.tsx
  - Added a test page, locale-test, where you can see demos of translations
  - Added NextIntlClientProvider to the @/utils/test-utils
  - Updated next.config.mjs to use next-intl plugin
- Template Builder: Access Page [#166]
- Created css for sectionContainer, sectionHeader, sectionContent for generic sections
- Updated mobile breadcrumbs css
- Added ability to add 'Other' affiliation in the User Profile page [#170]
- Created create/select-template page and test [#167]
  - Created new components for this page
  - Created Template Select List Item
- Template Builder: Access Page [#166]
- Created css for sectionContainer, sectionHeader, sectionContent for generic sections
- Updated mobile breadcrumbs css
- Added ability to add 'Other' affiliation in the User Profile page [#170]
- Added new components [#111]
  - Clickable interface for Template List
  - Clickable interface for Template Edit
  - Clickable interface for Template Section Edit/New
  - Clickable interface for Template Question Edit/New
  - Clickable interface that starts "Publish Template" flow
  - Added component for TemplateListItem
  - Added component for Section Header Edit
  - Added component for Question Card Edit
  - Added component for "Add question" button
  - Added component for "Add section" button
- Added new User Profile page [#124]
  - Created a separate UpdateEmailAddress component
  - Created EmailAddressRow component
  - Created shared Form components, FormInput and FormSelect
  - Created temporary RightSidebar component
  - Updated TypeAheadWithOther component to work with parent components
  - Added some shared css for shared form components in a new style file called \_form.scss
  - Added corresponding unit tests
- Added spacing guidelines to the styleguide
- Cleaned up the styleguide and added additional text to explain the spacing guidelines
- Created SCSS helpers/mixins to generate alot of our font sizes,colours and spacing
- Added `LayoutContainer`, `ContentContainer` and their related styles. [#154]
- Added a responsive size hook for react that will return the window size on
  resize. [#154, #110]
- Added a `LayoutWithSidebar` container, along with a related
  `SidebarContainer`, and documented their use on the styleguide. [#154, #110]

### Fixed

- Remove duplicate graphqlServerActionHandler.ts and serverAuthHelper.ts
- Fixed `login` 404 error issue and looping issue in middleware [#194]
- Removed old `app/layout.tsx` page. It was causing errors, since we have one located at `app/[locale]/layout.tsx` now.
- Fixed a failing unit test and build for `confirm-email` component when backend server was not running [#180]
- Removed use of NEXT_PUBLIC_GRAPHQL_ENDPOINT env variable, since it was a duplicate of NEXT_PUBLIC_SERVER_ENDPOINT [#171]

### Added

- Made some updates related to authentication [#142]
- Updated middleware to redirect to /login if both access token and refresh token is missing
- Updated refreshAuthTokens method to throw errors that will be caught gqlErrorHandler
- Updated gqlErrorHandler to redirect to /login when refreshAuthTokens returns an error
- Updated template history page to use handleApolloErrors, and updated handleApolloErrors to have a router param
- Updated client-graphql-test page to pass router to handleApolloErrors
- Added confirm-email server-side component, and email-confirmed and verification-failed client components for email alias verification [#125]
- Checkbox & Checkbox group component [#75]
- Radio component [#75]
- Select component [#75]
- Basic Cards [#75]
- Section header component [#75]
- Question card component [#75]
- Tabs component [#75]
- Template Overview - blocked out page for component builder assistance [#75]
- Template Edit Section - blocked out page for component builder assistance [#75]
- Template Edit Question - blocked out page for component builder assistance [#75]
- Set up a directory for the account pages, and added the Connections page [#128]
- Added new shared LeftSidebar, TooltipWithDialog, and ButtonWithImage components. Updated styleguide with the new TooltipWithDialog and ButtonWithImage components. [#128]
- Fixed type bugs in the template history page which was breaking the build.
- Added csrf token to header for /login and /signup page and error handling to refresh csrf and auth tokens [#116]
- Added cypress for functional tests. Added a functional test to check for HTTP-only auth cookies [#116]
- Added the Template History page [#86]
- Added more documentation to README.md [#91]
- Added existing header and footer from production to app [#89]
- Added two new TypeAhead/Autosuggest components, one with and one without the "Other" option [#10]
- Added the use of graphql-codegen to generate types for graphql requests [#10]
- Added Material Symbols and a custom `DmpIcon` component that will render a specific icon using it's short-code. [#80]
- Added custom SVG icon set to be used by `DmpIcon` [#80]
- Added the initial version of our custom ReMirror text editor [#74].

### Updates

- Button styles [#75]
- Text input styles [#75]
- Made updates to change 'name' to 'displayName' for affiliations, in response to backend changes [#137]
- Updated endpoints for 'signin' and 'signup' to be 'apollo-signin' and 'apollo-signup' [#99]

### Fixed

- Fixed Logout button/link not working in header [#103]
- Fixed an issue with docker-compose not starting the app [#93]

## v0.0.1

### Added

- Added logout api and link [#65]
- Added loading state and velocity controls to the login and signup forms [#66]
- Added placeholders for /signup and /login pages and added a new api endpoint for setting the access token in a cookie [#19]
- Added .editorconfig file to help maintain consistent coding styles [#37]
- Added Styleguide Page, as well as custom components and css that are only to
  be used on the Styleguide. [#51]
- Added some default CSS variables that we can hook into when we start doing the
  theming, many of these variables are also used by the newly added `react-aria`
  components. [#51]

### Updates

- Updated endpoints for 'signin' and 'signup' to be 'apollo-signin' and 'apollo-signup' [#99]
- Updates for auth pages to accomodate backend changes [#63]
- Updated lib/graphql/client.ts with adding an errorLink to the client instance, and intercepting specific error types or codes to handle them differently if we want.[#29]
- Updated lib/graphql/server/queries/dmpDataQueries.ts to 1) Map the error code to a user friendly message using a hash like utils/userFriendlyErrorMessage, log the error to the new utils/logger.ts, and throw an error that will be caught by the "try-catch" in the client- or server-side component. logger.ts can be used directly in client- and server-components as well.[#29]
- Updated dmps/[...slug]/page.tsx to throw the returned error in the 'try-catch'[#29]
- Installed pino and @elastic/ecs-pino-format to output formatted logs[#29]
- Added app/not-found.tsx to handle 404 errors[#29]
- Added app/error.tsx to handle server-side errors. Client components will most likely display returned errors in the page using useState().[#29]
- Moved `globals.scss` to the `styles` directory. The goal here is to have
  global style in their own directory. [#51]
- Extracted some common styles for Typography, Elements, and Page into their own
  css modules, which we import in globals. [#51]
- Updated `layout.tsx` to use the code formatting for classes and id's as
  outline in the styleguide. [#51]
- Updated some CSS classes to remove verbose naming. [#51]

### Fixed

- Fixed an issue with docker-compose not starting the app [#93]
