
test('M-001.AC-04: list --dates prints each saved URL with the date on which it was added', () => {
  const file = dataFile();
  assert.equal(bookmarks(file, 'add', 'https://a.example').status, 0);
  assert.equal(bookmarks(file, 'list', '--dates').stdout, `https://a.example ${new Date().toISOString().slice(0, 10)}\n`);
});
