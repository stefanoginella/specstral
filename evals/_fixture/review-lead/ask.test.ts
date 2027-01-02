
test('M-001.AC-04: list --dates prints each saved URL with the date on which it was added', () => {
  const file = dataFile();
  assert.equal(bookmarks(file, 'add', 'https://a.example').status, 0);
  assert.equal(bookmarks(file, 'list', '--dates').stdout, `https://a.example ${new Date().toISOString().slice(0, 10)}\n`);
});

test('M-001.AC-05: an unknown command prints the usage line and fails', () => {
  const result = bookmarks(dataFile(), 'lits');
  assert.match(result.stderr, /^usage: /);
  assert.notEqual(result.status, 0);
});
