const fs = require('fs');
const path = require('path');
const { NtExecutable, NtExecutableResource, Data, Resource } = require('resedit');

exports.default = async ({ electronPlatformName, appOutDir, packager }) => {
  if (electronPlatformName !== 'win32') return;
  const { appInfo } = packager;
  const file = path.join(appOutDir, `${appInfo.productFilename}.exe`);
  const exe = NtExecutable.from(fs.readFileSync(file));
  const res = NtExecutableResource.from(exe);

  const icon = Data.IconFile.from(fs.readFileSync(path.join(__dirname, '..', 'resources', 'icon.ico')));
  const group = Resource.IconGroupEntry.fromEntries(res.entries)[0];
  Resource.IconGroupEntry.replaceIconsForResource(res.entries, group.id, group.lang, icon.icons.map((i) => i.data));

  const version = Resource.VersionInfo.fromEntries(res.entries)[0];
  const [major, minor, patch] = appInfo.version.split(/[.-]/).map(Number);
  version.setFileVersion(major, minor, patch, 0);
  version.setProductVersion(major, minor, patch, 0);
  version.setStringValues(version.getAvailableLanguages()[0], {
    FileDescription: appInfo.productName,
    ProductName: appInfo.productName,
    CompanyName: appInfo.productName,
    InternalName: appInfo.productName,
    OriginalFilename: `${appInfo.productFilename}.exe`,
    LegalCopyright: ''
  });
  version.outputToResourceEntries(res.entries);
  res.outputResource(exe);
  fs.writeFileSync(file, Buffer.from(exe.generate()));
};
