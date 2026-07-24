// 3 core breakages exist:
//
// (1) URL search filter persistence broken – in the URL-syncing useEffect, dependency array is [categoryFilter], missing 'query'. So after typing a search, unless category changes, the ?search=... part of the URL doesn't update.
//
// (2) Expenses do not persist after edits – the effect that saves to localStorage has an empty dep array [], so it only runs on mount, not after changes. Edits are lost after reload.
//
// (3) Pagination can be broken after deletes – the useEffect that clamps page relies only on [page], not [page, pageCount]. If deletions reduce total pages, UI can be left at an invalid page, e.g. "page 2 of 1" with no rows.