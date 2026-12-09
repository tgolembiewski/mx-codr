// The mxcli release this bundle is pinned to, and the bundle's own version (YYYY.MM.DD.N).
export const PIN = '0.35.0';
export const BUNDLE = '2026.12.04.1';
// sha256 of each release asset of PIN (GitHub's asset digests, mendixlabs/mxcli v0.35.0). The Studio Pro extension's
// setup downloads mxcli itself and checks it against this table; the file-mode installer does not read it yet.
export const PIN_SHA256 = {
  'mxcli-darwin-amd64': '5166de1b4e40e1e50d537e32724ffd2ed114edbf2d025864b7a1fdbc6cd478ea',
  'mxcli-darwin-arm64': 'a0c8f4716cee3821bbce014cf99f41d393d92fe98cd680c7d74db09498d61fd0',
  'mxcli-linux-amd64': 'f781abf05142144999dda97fc75a41af4c98c379d7b4adcd1f235de7607f195b',
  'mxcli-linux-arm64': 'f1fe39365b4fb950eb8af67a3241f6a1045492adb887eb8cb2297ce57f3337d9',
  'mxcli-windows-amd64.exe': '63328321714e100789c6701e8317eb2671b5fbaf16eb6c342861d009dc3a1feb',
  'mxcli-windows-arm64.exe': 'd0e5f0ecdef626f37d1c1afc882588d6789d43f250a5e7c51c613dee92a36281',
};
