console.log('env', JSON.stringify(Object.fromEntries(Object.entries(process.env).filter(([name]) => /^(BOOKMARKS|DATABASE)_/.test(name)))));
