// На Linux деинсталлятор извлекается без wine, тем же способом, что и на macOS.
if (process.platform === 'linux') require('app-builder-lib/out/util/macosVersion').isMacOsCatalina = () => true;
const { build, Platform, Arch } = require('electron-builder');

build({ targets: Platform.WINDOWS.createTarget('nsis', Arch.x64), publish: 'never' })
  .then((files) => console.log(files.join('\n')))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
