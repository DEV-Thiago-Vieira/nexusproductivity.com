# Changelog

**English** · [Português](CHANGELOG.pt-BR.md) · [Español](CHANGELOG.es.md)

## v2.1.5 — Tomorrow's summary and hidden history

### What changed

- **Summary of tomorrow's tasks:** at 8 pm, if there are tasks scheduled for the next day, Nexus says how many there are and lists the first three, in time order. It arrives by push with the app closed (with an account and reminders on) and also with the app open.
- **Hide the goal history:** the History section of the Goals tab has a button to hide or show closed goals. The choice applies to the device.
- **New column:** `push_subscriptions.locale` (migration `20261203000000_push_subscription_locale`; run `pnpm db:deploy`).

### Technical decisions

**A single rule.** The app and the server use the same functions (`tomorrowScheduled`, `eveSummary`) and the same tag per day, so the phone shows a single notice even when both arrive.

**Device language.** To write the summary, the server now stores the language with the subscription. It is sent again whenever the app opens, and the privacy policy was updated.

**Sent once.** The summary uses the same claim as reminder deliveries, with a fixed id in place of the task id, and is never sent twice on the same day.

## v2.1.4 — Back to Settings

### What changed

- **Back to Settings:** Terms, Privacy, Status, Support and What's new, when opened from Settings, now go back to Settings instead of the home screen. Opened from anywhere else, they still go back home.

### Technical decisions

**Origin kept in memory only.** The app keeps in the tab's memory whether the page was opened from Settings, without using `localStorage`. Moving between those pages keeps the way back; going home, to Settings or to sign-in forgets it.

## v2.1.3 — Version and what's new in the app

### What changed

- **Version in Settings:** the App section shows the installed version, with a "See what's new" link.
- **What's new page** (`/changelog`) with the release history in the user's language, also available offline.
- **Changelog in three languages:** English, Portuguese and Spanish.

### Technical decisions

**A single source.** The page is generated at build time from the `CHANGELOG*.md` files, with no duplicated text. A test makes sure the three files have the same versions and start with the version in `package.json`.

**No external links.** What's new opens inside the app, which still doesn't send the user or any data to other services.

## v2.1.2 — Past dates, round icon and Google picture

### What changed

- **No scheduling in the past:** scheduled tasks no longer accept a date that has passed or, for today, a time that has passed. Periodic and "every X days" tasks no longer accept a start date in the past. The date pickers don't offer past days and the form explains what to fix.
- **Round icon:** the app icon, the favicon and the share image are now circular, with rounded flame tips. The icon also appears in the install section of Settings.
- **Google picture after linking:** people who create an account with email and password and then link Google now see their profile picture.

### Technical decisions

**Only what changed is checked.** When editing, the date and time are only checked if they were changed, so an overdue task can still have its text or priority edited.

**Icons per platform.** The Android maskable icon (`/icon/maskable`) and the iPhone icon stay square: Android crops the shape itself and iOS paints transparent areas black.

**Picture only when missing.** On a Google sign-in, the profile picture is saved only if the account doesn't have one yet, and only `https` addresses are accepted.

**Code and tests.** Comments were removed from the code and the tests were rewritten in English.

## v2.1.1 — Toggles, reminders when creating tasks and time order

### What changed

- **Toggles in Settings:** "Dark mode" and "Reminders on this device" are now switches instead of buttons.
- **Reminders when creating timed tasks:** when a task with a time is saved, the app asks for notification permission and, with an account, turns on reminders with the app closed on this device. People who turned reminders off in Settings are not turned back on without asking; without an account, the app only asks for permission for the reminders shown while the app is open.
- **Tasks with a date or time in order:** when a scheduled task, or a periodic one with a time, is created or edited, it goes to its chronological position among the other scheduled tasks (8 am before 9 am). The list can still be rearranged by dragging.

### Technical decisions

**Placed only when created or edited.** The chronological position is computed when the task is created or when its date or time changes, comparing only with tasks that have a schedule; the others stay where they are. This way the manual order set by dragging is kept until the next schedule change. Periodic tasks use their next occurrence from today.

**Permission within the user's gesture.** The permission request happens synchronously when the form is submitted, so the user's gesture isn't lost on Safari. Turning on push reuses the same flow as the Settings toggle.

## v2.1.0 — Offline and reminders with the app closed

### What changed

- **Really offline:** without signal, reloading the page opens the app with the data on the device, instead of the browser's error page. Sync and the session come back by themselves when the connection returns.
- **Reminders with the app closed in Settings → Reminders**, per device and only with an account. The section warns when permission was denied, when the browser has no support, when the app still needs to be installed on iPhone and when the server has no push configured. Signing out cancels the device's subscription before ending the session.
- **Privacy:** the policy explains what is stored for reminders and where they go through.
- **Web Push server:** with an account, reminders for timed tasks can arrive even with the app closed.
- **New routes:** `GET /api/push/key`, `POST` and `DELETE /api/push/subscribe` and `GET`/`POST /api/push/dispatch` (protected by `CRON_SECRET`).
- **New tables:** `push_subscriptions` and `push_deliveries` (migration `20261202000000_push_subscriptions`; run `pnpm db:deploy`).

### Technical decisions

**Same rules as the app, in the user's time zone.** The dispatcher converts the current time to the IANA time zone saved with the subscription and reuses `remindersAt`, without a second scheduling rule. It looks at the last 5 minutes to tolerate scheduler delays and only fetches from the database the tasks with a time in that window.

**Delivered once.** Each reminder is claimed with the unique key `(subscription, task, day, time)` before sending and confirmed afterwards. An unconfirmed claim expires in 2 minutes, so the reminder isn't lost if the function dies midway. Errors 400, 401, 403, 404 and 410 delete the subscription; 429 and 5xx are retried. Sends run with at most 5 subscriptions at the same time.

**No `vercel.json`.** On Vercel Hobby, Cron runs at most once a day and a per-minute schedule makes the deploy fail. The chosen scheduler is cron-job.org, calling `/api/push/dispatch` every minute with the secret (step by step in the README).

**Cache per deploy.** The service worker is registered as `/sw.js?v=<version>`, with the version coming from `VERCEL_DEPLOYMENT_ID`, from `VERCEL_GIT_COMMIT_SHA` or from a random id per build. Each deploy installs a new worker, with its own pages and shell, and deletes the old caches when it activates. The previous shell's files move to the runtime cache, so an open tab doesn't lose its chunks.

**Network first, cache only without network.** Navigations always wait for the server and only use the cache when the network really fails, so old HTML doesn't run with chunks from another deploy. Without a copy of the page, the app opens the shell in the user's language, read from the `NEXUS_LOCALE` cookie when the browser allows it or from the last language browsed. `/api/*`, RSC requests and error responses never go into the cache.

**Subscription always up to date.** With an account and reminders on, the app resends the subscription when it opens (the server upserts it), which also updates the time zone. If the server's public key changed, the subscription is redone with the new key. The service worker's `pushsubscriptionchange` event also resends it when the browser replaces the subscription.

**Optional.** Without the VAPID keys and `CRON_SECRET`, the push routes respond 503 and the rest of the app works the same.

## v2.0.2 — Install the app, sticky headers and theme in the menu

### What changed

- **Install the app from Settings**, on a computer or phone. On Chrome, Edge and Android the "Install Nexus" button appears; on iPhone, the Safari steps; on other browsers, how to install from the menu. If the app is already installed, the section says so.
- **Sticky header** in Settings, Support, Privacy, Terms and Status, with the title and "Back" always at hand.
- **Faster support page on phones:** the donate button appears right at the top, and the end of the page has "Back to the app".
- **Theme in the account menu:** a discreet sun or moon icon next to the name and email.

### Technical decisions

**Sticky header and scrolling.** When navigating, Next scrolls to the first element of the page but skips `sticky` elements. With the sticky header as the first element, the top of the content was hidden behind it. The header and the content are now in a shared container that isn't `sticky`, and the page really opens at the top.

**Installation.** The install invitation on the Today tab and the new Settings section use the same logic: the `beforeinstallprompt` event, iPhone detection and detection of the already installed app.

## v2.0.1 — Data backup

### What changed

- **Export and import data** in Settings → Backup, with or without an account. Exporting downloads a `nexus-backup-YYYY-MM-DD.json` file with tasks, goals, completions, history and streak. Importing shows how many tasks and goals the file has and only replaces the data on the device after confirmation.

### Technical decisions

**File treated as untrusted.** The backup must come from Nexus and be in a known format, goes through the same validation as `localStorage` (`validateState`) and is rejected above 5 MB before being read. Old ids are converted to UUIDs. Nothing is sent to a server when exporting or importing.

**Importing with an account.** The imported data is marked as pending and is uploaded on the next sync, going through the same three-way merge used between devices.

## v2.0.0 — Account, sync and languages

### What changed

- **Optional account** with email and password or Google. Without an account, everything stays in the browser only; with an account, the data shows up on every device.
- **Sync between phone and computer** when opening the app, when returning to it and when reconnecting. Changes made offline are merged with those from other devices, and the app warns when the same item was changed on both.
- **Migration on first sign-in:** the device's data becomes the account's data, or the app asks which to keep if both sides have data.
- **Settings:** account name, link and unlink Google, sign out, theme, language, privacy, terms, status, support and deleting the account with all its data.
- **Three languages** (Portuguese, English and Spanish), with translated addresses and no language prefix.
- **Simpler header:** greeting with the first name, streak, support and account. The theme moved to Settings.
- **Notice for people without an account** that their data stays only on the device.
- **Password strength meter** and a button to show the password on sign-up.
- **Privacy, Terms, Status and Support pages**, plus a translated 404 page.
- **SEO and sharing:** `robots.txt`, `sitemap.xml`, `hreflang`, Open Graph and a share image per language.
- **Discreet support invitation** when creating the account and when reaching 7, 30, 100 and 365 days in a row.
- **README in three languages** with new screenshots.

### Technical decisions

**Database and sign-in.** MySQL with Prisma 7 (a single `PrismaClient` per instance and a small pool, because of Vercel) and Auth.js v5 with JWT sessions. Passwords stored with bcrypt. Accounts aren't linked automatically by email, so nobody can take over someone else's account; Google is linked from inside Settings.

**Sync.** The device sends the whole state with a revision number. If another device wrote first, the server rejects it (409) and the client does a three-way merge between the last synced version, the device's and the account's.

**Routes and languages.** `proxy.ts` picks the language from the cookie, then from the browser and finally English, and rewrites the translated address to `src/app/[lang]/`, keeping the pages static.

**Organization.** The code is now organized by feature (`features/`, `i18n/`, `server/`, `shared/`), with the pure rules next to the components.

## v1.3.1 — Navigation and Tasks tab adjustments

### What changed

- **Each tab opens at the top.** Before, after scrolling a tab and switching to another, the page stayed at the same position. Now the newly opened tab starts at the top, without animation, and returning to a tab restores the position where it was left. On the Tasks tab, the filter and the search also stay as they were.
- **Drag to reorder on the Tasks tab**, like on the Today tab. The order is the same on both tabs.
- **Simpler rows on the Tasks tab.** Each task shows the title and a single gray line with the rule and the time (e.g. "Mon, Wed, Fri · 19:00", "Every 3 days · since Nov 25", "Dec 12 · 14:30", "Until done"). Priority appears only as a small flag, and the goal with the same discreet badge as on the Today tab. Overdue scheduled tasks are still highlighted, except when they're already done.
- **Tasks done today are struck through on the Tasks tab**, with the same style as on the Today tab. Normal and scheduled tasks stay struck through until the day turns, when they leave the list as before; periodic and "every X days" tasks are struck through only on the day they were done. The Tasks tab doesn't check or uncheck and always shows all tasks, without the Today tab's button to hide completed ones. For screen readers, the task is announced as done today. The title, search, filters and the single list stayed as they were.
- **Faded priority flag on completed tasks**, on the Today and Tasks tabs, matching the struck-through text.
- **Full-width text on computers.** On screens with a mouse, the edit and remove buttons appear over the row on hover or focus, instead of reserving empty space on the right. On phones they're still always visible.
- **Screenshots of every tab** in the README.

### Technical decisions

**Scroll position per tab.** Each tab's position is kept in memory when leaving it (it isn't saved to `localStorage`). On entering, the tab returns to that position or to the top if it hasn't been visited yet, with `window.scrollTo` without animation, in a `useLayoutEffect` so a frame at the wrong position doesn't show. Before scrolling, the footer height is measured right away (`--footer-height`): when going back from Goals or Progress to Today or Tasks, the new task form reappears, and without this the bottom space would still be the old one and a position saved near the end would be cut off.

**Reordering with an active filter or search.** The visible list uses `SortableList` and `moveTask`, like the Today tab, which already reorders partial lists (only the day's tasks, split by type). The dragged task goes to the position of the task it was dropped on in the full order, and the others keep their relative order, including those hidden by the filter. So the result is the same with or without a filter, and dragging didn't need to be blocked during a search.

**Tasks tab filter and search.** They live in the app state, in memory (no `localStorage`), like the scroll position and the new task's text. Before, they were cleared when switching tabs, and the restored scroll could land somewhere unrelated to the list. Lifting the state was simpler than keeping the panel mounted and hidden: the panel is still unmounted and doesn't keep rendering the whole list out of view.

**Rule summary.** `describeSchedule` now generates the short text of the row, already with the time, and the day names are capitalized. The type no longer has its own label on the row and is implied by the summary.

## v1.3.0 — Tasks, progress and history

### What changed

- **Bottom navigation bar** with icon and label: Today · Tasks · Goals · Progress. The header keeps the name, the streak and the theme toggle.
- **Tasks tab**: a list of every registered task, whether it shows today or not (normal, periodic, every X days and scheduled, including future ones). Each one shows the type, the scheduling rule, the time, whether it's a priority and the goal. There's a filter by type, text search, editing and removal with confirmation.
- **Progress tab**: totals (days completed, current streak, best streak, complete cycles and goals completed) and a **heat map of the last year**, one square per day. The color gets stronger with the number of tasks completed: days that counted for the streak are red and other days with completions are green (the same 4 intensity levels in both colors). Tapping a day shows its details. The map can also be navigated with the keyboard.
- **Goal history**: completed and missed goals leave the active list and go to the History section, with the closing date. They can be **reopened**. On closing, linked tasks are unlinked and the goal loses its highlight; on reopening, the tasks are linked again (the highlight doesn't come back by itself). The form warns when the chosen end date has already passed, because saving will close the goal.
- **Weekday periodic tasks have an optional start date** ("Starting"), prefilled with the day of creation. Before it, the task doesn't show or count.
- **The first 3 days count toward the first cycle.** When reaching 3/3, the meter goes on to 3/7 (it used to go back to 0/7). Cycles close every 7 days in a row (day 7, 14, 21…), and no longer at 10, 17, 24….
- The stats that expanded in the header were removed, because they duplicated the Progress tab.
- **Removing a task on the Today tab always asks for confirmation**, like on the Tasks tab (before, only priority tasks asked). For priority tasks, the warning reminds that it stops counting for the streak.
- The text typed in a new task stays there when switching tabs.

### Technical decisions

**Navigation.** Four tabs didn't fit in the top selector on 360 px screens, next to the theme button. So navigation became a fixed bottom bar, like in phone apps, within thumb reach. Each item has an icon and a label, a 56 px touch target and `aria-current` on the active tab. The bar respects the iPhone safe area (`env(safe-area-inset-bottom)`), and the content gets bottom space equal to the footer's real height (measured with `ResizeObserver` into the CSS variable `--footer-height`), so it isn't hidden, even with the new task form expanded. The same value becomes `scroll-padding-bottom`, so a focused field scrolls above the footer. The sticky header is measured the same way (`--header-height`) and becomes `scroll-padding-top`. On touch screens (`pointer: coarse`), the navigation bar hides while the new task field is focused and the keyboard is open, to leave room above it; on computers it stays. The keyboard is detected by the `visualViewport` height (pure functions in `lib/viewport.ts`), so the bar comes back as soon as the keyboard closes, even if the field stays focused (Android back button). The new task form stays mounted (only hidden) on tabs without it, so the draft isn't lost when switching tabs. In the header, the streak and theme group doesn't shrink and the pill doesn't wrap; what shrinks is the name and date block, which is truncated. On wide screens the bar stays at the bottom, centered at the same width as the content, which is the simplest and most consistent option. The add task bar appears above it on Today and Tasks. Goals has its own tab (active list and History), and Progress shows only the totals and the heat map. The active tab isn't saved: the app always opens on Today.

**Daily history (`history`).** Before, there was no record of which days "were done". Now each day closed by the streak evaluation (`rollover`, including the retroactive evaluation of days without opening the app) records `{ day, count, done }`: the date, the number of completions recorded that day and whether it counted for the streak. The record starts empty and only grows from v1.3 on.

**Heat map.**
- Keyboard navigation with *roving tabindex*: only one day receives Tab. The arrows move one day (up and down) or one week (sideways), Home and End go to the first day and to today, and the selection follows focus. The map uses the `listbox` pattern: each day is an `option` with `aria-selected`, and today has `aria-current="date"`. Before, the days were buttons with `aria-pressed`, which indicates a toggle button and doesn't fit picking one item among many. A `grid` would require rows (`row`), and in the map the weeks are columns. The empty squares (future days) are hidden from assistive technology. Besides that, the description line below the map shows the focused day. That line isn't `aria-live`, because each square's label is already read when it receives focus, so nothing is announced twice. Movement is a tested pure function (`heatmapMove`), which doesn't leave the map or go to future days.
- It covers 53 weeks, Sunday to Saturday, ending on the current week. Future days are empty.
- The count comes from the history; on days without history (before v1.3), it comes from the completions record (`completions`).
- The intensity has 5 levels, proportional to the day with the most completions in the period.
- The "counted for the streak" red only appears where there is history: old days aren't rebuilt and stay green. Today is red only when the day is already secured (the same preview as the meter). Each day's color comes from a pure function (`heatShade`). The legend shows the green scale ("Less … More") and a red square for "Counted for the streak".
- On phones, the map scrolls horizontally inside the card and opens showing the current week. The page doesn't scroll horizontally. Month labels start at the first fully visible week (recomputed on scroll and resize), so the first month never appears cut off.

**Reopening a goal.**
- Reopening clears `completedOn` and records `reopenedOn` with today's date.
- If the end date has already passed, a new end date must be picked, from today on. If it hasn't passed, the goal is reopened with the same end.
- A reopened goal doesn't complete itself again before the end date, even if all linked tasks are already done. Without this rule, a goal of single tasks already completed would go straight back to history, and new tasks couldn't be linked to it. It can be marked as completed at any time; after the end, with everything done, it counts as completed.
- Closing date in the history: the day it was marked as completed; for missed goals, the end date; for goals completed automatically, the day of the last linked completion (or the end, if it was reopened).

**Closing goals: frozen result and unlinked tasks.**
- Each goal got `closed: { on, state, progress, taskIds } | null`. "Completed" (manual or automatic) and "missed" depend on time and progress, so they aren't events: `closeFinishedGoals(state, today)` detects the goals that became closed, stores the date, the state, the progress at that moment and the ids of the linked tasks, and then unlinks those tasks (`goalId` and `linkedOn` become `null`).
- It's idempotent and runs on load, when the day turns and after any change in the state (checking a task, completing a goal, editing the end date…).
- A goal with `closed` always uses the stored values for progress, state, History, totals and the success message; nothing is recomputed. That's why unlinking the tasks doesn't change the result shown.
- The completions record still stores the goal of each completion.
- Closed goals don't appear as a link option in the task form.
- Closing removes the highlight (`featured = false`), so the success message goes back to the default sentence. Reopening doesn't give it back. Saved data with a closed goal highlighted loses the highlight on load.
- The goal form shows a warning when the chosen end is before today (`endsBeforeToday`): on saving, the goal will be closed and the tasks unlinked.
- Reopening clears `closed` and relinks, with `linkedOn` = today, the tasks in `taskIds` that still exist and have no goal. A task that was linked to another goal in the meantime isn't taken from it. From then on progress is recomputed normally: single completions already recorded for the goal still count, and recurring ones count from the reopening.
- Automatic completion (all tasks done before the end) is only frozen when the day turns. On the same day the goal already appears in History, but the tasks stay linked, and unchecking the last task (for example, after an accidental tap) brings it back to the active list. Marking as completed and reaching the end close it right away.

**Start date for periodic tasks.** The periodic type got an optional `start?`. Without it (old data) the task applies since always, as before. `appliesOn` only considers days from `start` on, so the day's list, the done-day rule (including the retroactive evaluation), reminders and the goals' expected occurrences follow the date without extra code; in the goal's progress, the effective start is the latest of the goal's start, the link and the task's start. The form reuses the date field of "every X days": the date carries from one mode to the other, a new task comes with today, and it can be cleared ("No date"). On the Tasks tab, the rule shows "starting …" when the date is in the future.

**New cycle rule.** `completesCycle` becomes `length % 7 === 0` and `cyclesIn`, `floor(length / 7)`. The cycle total already stored (`streak.totalCycles`) isn't recomputed, because there's no reliable history for that; the new rule applies from now on. The cycles of the current streak and of the best streak are derived from the length and change automatically.

**Shared edit form.** The task edit form moved from `TaskItem` to `TaskEditor`, used by the day's list and by the Tasks tab. Since it's mounted with the task's values, the `reset` of the scheduling draft was no longer needed and was removed. `Kind`, `KIND_LABELS` and `kindOf` moved to `lib/schedule.ts`, so the filter logic can use them.

**`localStorage` migration (v1.2 → v1.3).** The key is still `nexus:v1`.
- Data without `history` is read with an empty history.
- Goals without `reopenedOn` or `closed` (or with an invalid value) get `null`. Goals already closed and still with linked tasks are frozen and unlinked on the first run.
- Periodic tasks without `start` stay without it; an invalid start date is removed, without deleting the task.
- History records are validated (valid date, non-negative integer count, boolean `done`), sorted by date and without repeated days. Invalid records or records of days not yet closed are dropped one by one; an invalid history never deletes tasks, goals or the streak.
- There's a test with a real v1.2 payload.

### Tests

- `progress.test.ts`: heat map, month labels, day description and totals.
- `goals.test.ts`: goal history, reopening and the state of a reopened goal.
- `tasks.test.ts` and `schedule.test.ts`: filter by type and text, rule description.
- `streak.test.ts`: recording the daily history and the new cycle rule.
- `storage.test.ts`: v1.2 migration and history validation.

## v1.2.0 — Goals and dark mode

### What changed

- **Goals** with a title, a start date and an end date. One of them can be marked as the **featured goal**.
- Goals can be **reordered by dragging**, like tasks.
- **Linking tasks to goals** (optional), in the create and edit forms. The day's list shows the linked goal discreetly.
- **Goal progress** computed from the linked tasks.
- **Success message**: when the day is completed, it shows the featured goal with its progress and the time left; without one, the sentence *"Doing the minimum every day is better than doing a lot and finishing nothing."*
- **Optional time** on scheduled and periodic tasks. The task still shows from the start of the day; the time is used to **notify** with a browser notification.
- **Today / Goals tabs**, to keep the main screen uncluttered.
- **Dark mode** with a manual toggle; on the first visit it follows the system theme.

### Technical decisions

**Habits were removed from scope.** The first version of v1.2 had habits as a separate entity. In practice they duplicated the role of periodic tasks, so linking stayed only between task and goal.

**Progress = completed occurrences ÷ expected occurrences over the whole period.**
- Periodic and "every X days": each day the task applies, between the goal's start and end, is one occurrence.
- Normal and scheduled: one occurrence each (scheduled tasks only count if the date falls before the goal's end).
- A recurring task's count starts on the day it was linked (`linkedOn`), not on the goal's start. Linking midway doesn't create retroactive misses. Changing a task's goal restarts the count.
- Progress considers the whole period, so it only reaches 100% if everything is done by the end date.

**Goal states.**
- Completed: all occurrences were done or the user marked it as completed.
- Missed: the end date passed without it being completed.
- In progress: otherwise.
- The end date can be edited to extend the deadline.

**Completions record (`completions`).** Before, each task stored only the date of its last completion (`doneOn`), and completed normal and scheduled tasks were removed when the day turned. That isn't enough to measure progress. Now each completion becomes a record `{ taskId, goalId, day, once }`, added when checking and removed when unchecking on the same day. The record survives the task's removal from the list, which allows counting single tasks already completed. It also prepares the history of the progress tab (v1.3).

**Time and reminders without a server.**
- The time (`time`, in local `HH:MM` format) is optional and only exists on scheduled and periodic tasks.
- The app has no server and doesn't send data out. So the reminder is scheduled in the browser itself: a timer fires at the next time of today's pending tasks.
- With this, the reminder works while the app is open, in the foreground or in another tab. With the app closed there's no reminder; that depends on push with a server, planned for v2.3.
- Notification permission is only requested when the user saves a task with a time.
- Choosing which tasks to notify and when (`nextReminderTime`, `remindersAt`) is a tested pure function. Tasks already done don't notify.

**Minimal service worker.** On Android, Chrome only shows notifications from a page through a service worker. `public/sw.js` does only that: when the notification is tapped, it focuses the app or opens it. There's no offline cache or push. It's served without cache (`Cache-Control: no-cache`), as the Next.js PWA guide recommends, so updates arrive right away.

**Removing a goal.** Linked tasks keep existing, they only lose the link.

**`localStorage` migration (v1.1 → v1.2).** The key is still `nexus:v1`.
- Data without `goals` and `completions` is read with an empty list of goals and tasks without links.
- The completions record starts with the completions that were already on the tasks (`doneOn`), so the current day isn't lost.
- The streak and the stats don't change.
- Completions before v1.2 weren't stored by the old version, so they don't count toward progress.

**Validation on load.**
- Goals and completion records are validated like tasks. If any data is invalid, the state goes back to the initial one, keeping the behavior of previous versions.
- On load, the data is also made consistent: only one featured goal and no link to a goal that doesn't exist.

**Dark mode without "flashing".**
- An inline script in `<head>` applies `data-theme` before the first paint, as recommended by the Next.js guide *Preventing flash before hydration*. The script is a constant in the code, with no user content.
- The preference is stored in `nexus:theme`. Without it, `prefers-color-scheme` applies.
- The script is tested: it runs with mocked `localStorage` and `matchMedia` and must give the same result as `resolveTheme`.

**Dark palette through variables.** Instead of spreading `dark:` across every component, the dark theme redefines Tailwind's color variables (`--color-stone-*`, `--color-white`, `--color-red-*`, `--color-emerald-*`) under `[data-theme="dark"]`. The illustrations now use color classes instead of fixed hex values for neutral tones.

**Shared drag to reorder.** The drag setup (touch, mouse and keyboard sensors, and screen reader announcements) moved from the task list to `SortableList`, used by tasks and goals. The reordering itself is a pure function (`moveById`). With manual order, the featured goal is no longer pinned to the top.

**Shared components.** The round checkbox, item actions, form buttons, removal confirmation and card styles were extracted to `ui.tsx` and are used by tasks and goals.

**Line endings.** The repository now has `.gitattributes` with `eol=lf`, because edits on Windows were mixing CRLF and LF and producing false diffs.

### Tests

Pure logic tested with `node:test`:
- `goals.test.ts`: progress, states, labels, highlight, removal and success message.
- `tasks.test.ts`: linking and completions record.
- `storage.test.ts`: migration and validation.
- `theme.test.ts`: theme and inline script.
- `reminders.test.ts` and `dates.test.ts`: next reminders and time utilities.
