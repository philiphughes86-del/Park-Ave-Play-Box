'use strict';
const fs = require('node:fs');
const path = require('node:path');

// A migrated directory owns both reads and writes. An absent directory keeps
// existing installs and fresh launcher updates on their legacy paths.
function installedPath(root, preferred, legacy, ...parts) {
  const folder = path.join(root, preferred);
  const migrated = fs.statSync(folder, {throwIfNoEntry:false})?.isDirectory();
  return path.join(migrated ? folder : path.join(root, legacy), ...parts);
}

module.exports = {installedPath};
