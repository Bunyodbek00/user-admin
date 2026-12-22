document.querySelectorAll('[data-bs-toggle="tooltip"]').forEach(el => {
  new bootstrap.Tooltip(el, { animation: false, trigger: 'hover' });
});

const selectAll = document.getElementById('selectAll');
const rowChecks = [...document.querySelectorAll('.row-check')];
const selectionButtons = [...document.querySelectorAll('.needs-selection')];
const selectionInfo = document.getElementById('selectionInfo');

function updateSelectionState() {
  const selected = rowChecks.filter(c => c.checked).length;

  selectAll.checked = rowChecks.length > 0 && selected === rowChecks.length;
  selectAll.indeterminate = selected > 0 && selected < rowChecks.length;
  selectAll.disabled = rowChecks.length === 0;

  selectionButtons.forEach(button => { button.disabled = selected === 0; });
  selectionInfo.textContent = selected === 0
    ? 'No users selected'
    : `${selected} of ${rowChecks.length} selected`;
}

selectAll.addEventListener('change', () => {
  rowChecks.forEach(c => { c.checked = selectAll.checked; });
  updateSelectionState();
});
rowChecks.forEach(c => c.addEventListener('change', updateSelectionState));

updateSelectionState();
