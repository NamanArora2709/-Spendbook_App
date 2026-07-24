// Spendbook – stage 2 starter. Replace src/App.jsx of a fresh Vite React
// project with this file, then: npm install && npm run dev
import { useEffect, useState } from 'react';

const STARTING_EXPENSES = [
  { id: 1, description: 'Office lunch', category: 'Food', amount: 240, reimbursed: false },
  { id: 2, description: 'Metro card top-up', category: 'Travel', amount: 500, reimbursed: true },
  { id: 3, description: 'June rent share', category: 'Rent', amount: 9000, reimbursed: false },
  { id: 4, description: 'Movie night', category: 'Fun', amount: 350, reimbursed: false },
  { id: 5, description: 'Groceries', category: 'Food', amount: 1200, reimbursed: false },
];

// Simulated server-side lookup (no network needed): longer queries answer faster.
function lookupExpenses(q, expenses) {
  const wait = 900 - Math.min(q.length * 150, 700);
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(expenses.filter((x) => x.description.toLowerCase().includes(q.toLowerCase())));
    }, wait);
  });
}

function getValidExpenses(parsed) {
  if (!Array.isArray(parsed)) return null;
  const seenIds = new Set();
  const valid = [];
  for (const item of parsed) {
    if (!item || typeof item !== 'object') continue;
    
    const id = item.id;
    if (id === undefined || id === null) continue;
    const idStr = String(id);
    if (seenIds.has(idStr)) continue;
    seenIds.add(idStr);

    if (typeof item.description !== 'string') continue;
    if (typeof item.category !== 'string') continue;

    const amt = Number(item.amount);
    if (isNaN(amt) || amt <= 0) continue;

    if (typeof item.reimbursed !== 'boolean') continue;

    valid.push({
      id: item.id,
      description: item.description,
      category: item.category,
      amount: amt,
      reimbursed: item.reimbursed
    });
  }
  return valid;
}

const PAGE_SIZE = 3;

export default function App() {
  const [expenses, setExpenses] = useState(() => {
    try {
      const saved = localStorage.getItem('expenses');
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        const validated = getValidExpenses(parsed);
        if (validated !== null) return validated;
      }
    } catch (e) {
      console.error("Error parsing expenses from localStorage:", e);
    }
    return STARTING_EXPENSES;
  });
  const [query, setQuery] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('search') || '';
  });
  const [categoryFilter, setCategoryFilter] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('category') || 'All';
  });
  const [page, setPage] = useState(1);
  const [secondsOpen, setSecondsOpen] = useState(0);
  const [serverMatches, setServerMatches] = useState(null);

  useEffect(() => {
    const tick = setInterval(() => setSecondsOpen(secondsOpen => secondsOpen + 1), 1000);
    return () => clearInterval(tick);
  }, []);

  // Sync state to URL Query Parameters (search and category filters)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const currentSearch = params.get('search') || '';
    const currentCategory = params.get('category') || 'All';

    if (currentSearch !== query || currentCategory !== categoryFilter) {
      const newParams = new URLSearchParams();
      if (query) newParams.set('search', query);
      if (categoryFilter !== 'All') newParams.set('category', categoryFilter);

      const newSearch = newParams.toString();
      const newUrl = `${window.location.pathname}${newSearch ? '?' + newSearch : ''}`;

      if (currentCategory !== categoryFilter) {
        window.history.pushState({ query, categoryFilter }, '', newUrl);
      } else {
        window.history.replaceState({ query, categoryFilter }, '', newUrl);
      }
    }
  }, [query, categoryFilter]);

  // Listen to browser back/forward buttons (popstate) to restore active filters
  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      setQuery(params.get('search') || '');
      setCategoryFilter(params.get('category') || 'All');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    setPage(1); // back to page 1 whenever the view changes
  }, [query, categoryFilter]);

  useEffect(() => {
    if (query.trim() === '') { setServerMatches(null); return; }
    let active = true;
    lookupExpenses(query, expenses).then((found) => {
      if (active) {
        setServerMatches(found);
      }
    });
    return () => {
      active = false;
    };
  }, [query, expenses]);

  useEffect(() => {
    localStorage.setItem('expenses', JSON.stringify(expenses));
  }, [expenses]);

  const visible = expenses
    .filter((x) => x.description.toLowerCase().includes(query.toLowerCase()))
    .filter((x) => categoryFilter === 'All' || x.category === categoryFilter);
  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const shown = visible.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => {
    if (page > pageCount) {
      setPage(pageCount);
    }
  }, [page, pageCount]);

  function toggleReimbursed(x) {
    setExpenses(expenses.map((it) => it.id === x.id ? { ...it, reimbursed: !it.reimbursed } : it));
  }

  function removeExpense(x) {
    setExpenses(expenses.filter((it) => it.id !== x.id));
  }

  function addExpense(description, amount) {
    setExpenses(prev => [
      { id: Date.now(), description, category: 'Food', amount, reimbursed: false },
      ...prev,
    ]);
  }

  return (
    <div className="app">
      <h1>Spendbook</h1>
      <p className="timer">Time on page: {secondsOpen}s</p>
      <NewExpenseForm onAdd={addExpense} />
      <div className="filters">
        <input placeholder="Search expenses..." value={query}
          onChange={(e) => setQuery(e.target.value)} />
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option>All</option>
          <option>Food</option>
          <option>Travel</option>
          <option>Rent</option>
          <option>Fun</option>
        </select>
      </div>
      {serverMatches !== null && (
        <p className="matches">Server search: {serverMatches.length} match(es) for "{query}"</p>
      )}
      <p className="showing-count">Showing {shown.length} of {visible.length} expenses</p>
      <ul className="rows">
        {shown.map((x) => (
          <ExpenseRow key={x.id} expense={x}
            onToggle={() => toggleReimbursed(x)} onRemove={() => removeExpense(x)} />
        ))}
      </ul>
      <div className="pager">
        <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button>
        <span>page {page} of {pageCount}</span>
        <button disabled={page >= pageCount} onClick={() => setPage(page + 1)}>Next</button>
      </div>
    </div>
  );
}

function NewExpenseForm({ onAdd }) {
  const [draftText, setDraftText] = useState('');
  const [draftNum, setDraftNum] = useState('');

  const trimmedText = draftText.trim();
  const isDescriptionInvalid = trimmedText === '';

  const trimmedNum = draftNum.trim();
  const isNumEmpty = trimmedNum === '';
  const numValue = Number(trimmedNum);
  const isNumNan = isNaN(numValue);
  const isNumZeroOrNegative = !isNumNan && numValue <= 0;
  const isAmountInvalid = isNumEmpty || isNumNan || isNumZeroOrNegative;

  const isDisabled = isDescriptionInvalid || isAmountInvalid;

  let validationMessage = '';
  if (isDescriptionInvalid) {
    validationMessage = 'Description is required and cannot be empty.';
  } else if (isNumEmpty) {
    validationMessage = 'Amount is required.';
  } else if (isNumNan) {
    validationMessage = 'Amount must be a valid number.';
  } else if (isNumZeroOrNegative) {
    validationMessage = 'Amount must be a positive number greater than ₹0.';
  }

  function submit(e) {
    e.preventDefault();
    if (isDisabled) return;
    onAdd(draftText.trim(), Number(draftNum));
    setDraftText('');
    setDraftNum('');
  }

  return (
    <form className="new-entry" onSubmit={submit}>
      <input placeholder="What was it for?" value={draftText}
        onChange={(e) => setDraftText(e.target.value)} />
      <input placeholder="Amount (₹)" type="number" value={draftNum}
        onChange={(e) => setDraftNum(e.target.value)} />
      <button type="submit" disabled={isDisabled}>Add expense</button>
      {validationMessage && (
        <span className="validation-error" style={{ color: '#e53e3e', fontSize: '0.875rem', marginLeft: '10px' }}>
          {validationMessage}
        </span>
      )}
    </form>
  );
}

function ExpenseRow({ expense, onToggle, onRemove }) {
  const [note, setNote] = useState('');
  return (
    <li className="row">
      <label>
        <input type="checkbox" checked={expense.reimbursed} onChange={onToggle} />
        {' '}Reimbursed
      </label>
      <b> {expense.description} </b>
      <span> · {expense.category} · ₹{expense.amount} </span>
      <input className="note" placeholder="Add a note..." value={note}
        onChange={(e) => setNote(e.target.value)} />
      <button onClick={onRemove}>Remove</button>
    </li>
  );
}
