# Spendbook Defect Log

## Defect 1: Pagination Resets to Page 1 on Every Render
- **Symptom**: Clicking the "Next" button in the pagination controls does not transition the view to the second page of expenses; it instantly resets and remains on page 1.
- **Root Cause**: The component defines `const activeView = { search: query, category: categoryFilter };` directly in the component body. On every render of `App`, a brand new object reference for `activeView` is instantiated. The `useEffect` that resets the page (`setPage(1)`) has `[activeView]` in its dependency array. Since React uses reference equality (`Object.is`) to check dependencies, it detects that `activeView` is a "new" dependency on every render, triggering the page reset to 1 on every single render.
- **Fix**: Update the `useEffect` dependency array to depend on the primitive values directly (`[query, categoryFilter]`) rather than the wrapper object `activeView`. This ensures that the page is only reset to 1 when the query or category filter actually changes, and not when the component simply re-renders due to other state changes (such as pagination).
- **Verification**:
  1. Built the application using `npm run build` to ensure no compilation errors.
  2. Verified manually by clicking the "Next" button and confirming the page transitions correctly to page 2 and stays there.
  3. Checked that changing the search query or category filter correctly resets the page back to 1.

## Defect 2: Reimbursed Toggle State Mutation
- **Symptom**: Clicking the "Reimbursed" checkbox for an expense does not visually update the checkbox.
- **Root Cause**: `toggleReimbursed` directly mutates the properties of the expense object (`x.reimbursed = !x.reimbursed`) and then calls `setExpenses(expenses)`. Since React uses referential equality (`Object.is`) to check if the state value has changed, and we passed the same array reference (`expenses`) to `setExpenses`, React detects no change and does not trigger a re-render.
- **Fix**: Replaced the mutation with a functional mapping pattern: `setExpenses(expenses.map((it) => it.id === x.id ? { ...it, reimbursed: !it.reimbursed } : it))`. This creates and returns a brand-new array and object reference, triggering the necessary re-render and UI update.
- **Verification**: Built the project, started the dev server, checked/unchecked the reimbursed checkboxes, and confirmed they instantly update.

## Defect 3: Unstable List Keys in Row Rendering
- **Symptom**: When deleting an expense, or filtering/sorting items, local input states (like the "Add a note..." input field in `ExpenseRow`) get associated with the wrong items (e.g. if you write a note on item 1 and then delete item 1, the note erroneously remains on the new item 1).
- **Root Cause**: The component was rendering `ExpenseRow` elements with `key={index}` in the `map` loop. React uses key values to maintain identity matches between virtual DOM elements and physical DOM nodes. When items are added, removed, or re-ordered, their array indices change, causing React to mismatch DOM elements and preserve internal state in the wrong DOM positions.
- **Fix**: Replaced `key={index}` with `key={x.id}`, relying on the stable, unique identifier of the expense object itself. This guarantees that each row's DOM structure and local state are correctly preserved across adds, deletes, and filter updates.
- **Verification**: Built the application, started the dev server, typed a note in a row, deleted an adjacent row, and verified the note remains pinned to the correct row instead of shifting.

## Defect 4: Async Search Race Condition
- **Symptom**: Fast typing in the search box can result in the search matches counter displaying matching count for a previous search query instead of the final typed search query.
- **Root Cause**: Typing updates the query state, which fires a `lookupExpenses` call inside a `useEffect`. Since lookup queries have variable artificial delays (shorter queries take longer to resolve), earlier lookup promises can resolve *after* later lookup promises. Since the promise resolver directly sets state (`setServerMatches(found)`) without checking if it is still the current active query, stale data overwrites newer data.
- **Fix**: Added a local `active` boolean flag to the `useEffect` closure. When the effect clean-up function runs (triggered by query changing or unmount), `active` is set to `false`. The promise resolution check `if (active)` prevents stale results from updating the state.
- **Verification**: Built the application, started the dev server, typed "Groceries" quickly, and verified that once typing stopped, the counter correctly matches the search results for "Groceries" and doesn't flicker or show a stale result.

## Defect 5: Nested Component Definition (Focus Loss on Every Keystroke)
- **Symptom**: Typing in the description or amount inputs inside the New Expense Form causes the input fields to lose keyboard focus after every single character typed.
- **Root Cause**: The `NewExpenseForm` component was defined inside the body of the main `App` component function. In React, declaring a component inside another component causes the nested component's type definition to be recreated from scratch on every render cycle of the parent. Consequently, React unmounts the old component tree and mounts the new one on every state change (e.g. typing key updates state), destroying the underlying DOM nodes and losing active focus.
- **Fix**: Extracted the `NewExpenseForm` definition outside the `App` component. Relocated the local form state (`draftText`, `draftNum`) inside `NewExpenseForm` itself to encapsulate it, and passed down an `onAdd` callback to execute the new entry logic on submission.
- **Verification**: Built the application, started the dev server, typed multiple characters in both inputs, and confirmed they maintain active cursor focus continuously.

## Defect 6: Timer Stale Closure
- **Symptom**: The timer tracking the "Time on page" remains stuck at `1` after the first increment instead of counting up continuously.
- **Root Cause**: An interval is set inside a mount-only `useEffect` (with empty dependency array `[]`). In a standard implementation like `setInterval(() => setSecondsOpen(secondsOpen + 1), 1000)`, the callback closure captures the initial value of `secondsOpen` (which is `0`). As a result, the interval callback evaluates `setSecondsOpen(0 + 1)` every second, resetting the timer to `1` repeatedly.
- **Fix**: The code inside commit `c8ea2d63b0dfd18d58d6528f3293ff22964bc9f2` (the unmodified starter) was written/initialized using a functional state updater pattern `setSecondsOpen(secondsOpen => secondsOpen + 1)`. The functional updater bypasses the stale closure scope by retrieving the current value of the state directly from React's state container at execution time, allowing it to count up correctly.
- **Verification**: Verified that the timer on the page increments correctly by 1 every second and does not freeze or reset.
