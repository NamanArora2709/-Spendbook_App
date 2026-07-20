# Spendbook Defect Log

## Defect 1: Pagination Resets to Page 1 on Every Render
- **Symptom**: Clicking the "Next" button in the pagination controls does not transition the view to the second page of expenses; it instantly resets and remains on page 1.
- **Root Cause**: The component defines `const activeView = { search: query, category: categoryFilter };` directly in the component body. On every render of `App`, a brand new object reference for `activeView` is instantiated. The `useEffect` that resets the page (`setPage(1)`) has `[activeView]` in its dependency array. Since React uses reference equality (`Object.is`) to check dependencies, it detects that `activeView` is a "new" dependency on every render, triggering the page reset to 1 on every single render.
- **Fix**: Update the `useEffect` dependency array to depend on the primitive values directly (`[query, categoryFilter]`) rather than the wrapper object `activeView`. This ensures that the page is only reset to 1 when the query or category filter actually changes, and not when the component simply re-renders due to other state changes (such as pagination).
- **Verification**:
  1. Built the application using `npm run build` to ensure no compilation errors.
  2. Verified manually by clicking the "Next" button and confirming the page transitions correctly to page 2 and stays there.
  3. Checked that changing the search query or category filter correctly resets the page back to 1.
